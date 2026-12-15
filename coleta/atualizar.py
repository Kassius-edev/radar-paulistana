import argparse
import hashlib
import logging
from datetime import datetime, timezone

from coleta import coletar_financeiro, coletar_orcamento, coletar_sapl
from coleta.infra import BRUTO, PUBLICO, ROOT, atomico, json_bytes, ler
from coleta.processar_legislativo import processar
from coleta.validar_dados import validar


def publicar(indice, grupo, secoes, contagens, agora, extras=None):
    caminhos = {}
    for chave, dados in secoes.items():
        conteudo = json_bytes(dados)
        sha = hashlib.sha256(conteudo).hexdigest()[:12]
        nome = f"{chave}-{sha}.json"
        destino = PUBLICO / nome
        if not destino.is_file():
            atomico(destino, conteudo)
        caminhos[chave] = nome
    manifesto = {"arquivos": caminhos, "contagens": contagens, **(extras or {})}
    atual = indice.get(grupo, {})
    if all(atual.get(k) == v for k, v in manifesto.items()):
        return False
    versao = {**manifesto, "coleta": agora, "publicado": agora, "status": "validado"}
    atomico(PUBLICO / "metadata.json", json_bytes({**indice, grupo: versao}))
    indice[grupo] = versao
    return True


def executar(opcoes):
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    caminho = PUBLICO / "metadata.json"
    indice = ler(caminho) if caminho.exists() else {"schema": 1}
    agora = datetime.now(timezone.utc).isoformat(timespec="seconds")
    execucao = {"tentativa": agora}
    grupos = ["legislativo", "financeiro", "orcamento"] if opcoes.fonte == "todas" else [opcoes.fonte]
    for grupo in grupos:
        try:
            if grupo == "legislativo":
                origem = ler(BRUTO / "sapl.json") if opcoes.local else coletar_sapl.coletar()
                secoes = processar(origem)
                contagens = validar(origem, secoes, indice.get(grupo, {}).get("contagens"), opcoes.aceitar_reducao)
                if not opcoes.sem_fotos:
                    from coleta.fotos import atualizar_fotos
                    fotos = atualizar_fotos(secoes["vereadores"])
                else:
                    catalogo = ROOT / "dados/metadados/fotos.json"
                    fotos = ler(catalogo) if catalogo.exists() else {}
                for p in secoes["vereadores"]:
                    if str(p["id"]) in fotos:
                        p["foto"] = f"/fotos/{fotos[str(p['id'])]['arquivo']}"
                periodo = {}
                for chave in ("materias", "sessoes", "votacoes", "normas"):
                    datas = [r["data"] for r in secoes[chave] if r["data"]]
                    periodo[chave] = [min(datas), max(datas)] if datas else None
                extras = {"periodo": periodo, "fonte": "https://sapl.paulistana.pi.leg.br/api/"}
            elif grupo == "financeiro":
                financeiro = coletar_financeiro.coletar(opcoes.importacao_financeira)
                if opcoes.conferir_financeiro:
                    coletar_financeiro.conferir(financeiro)
                secoes = {"financeiro": financeiro}
                contagens = {"registros": len(financeiro["registros"]), "pessoas": len(financeiro["pessoas"])}
                extras = {"fonte": "https://paulistana.pi.gov.br/sagres/pi"}
            else:
                arquivo = indice.get(grupo, {}).get("arquivos", {}).get("orcamento")
                anterior = ler(PUBLICO / arquivo) if arquivo else {}
                orcamento = coletar_orcamento.coletar(anterior, local=opcoes.local)
                secoes = {"orcamento": orcamento}
                contagens = {"periodos": len(orcamento["periodos"])}
                extras = {"fonte": coletar_orcamento.API}
            mudou = publicar(indice, grupo, secoes, contagens, agora, extras)
            execucao[grupo] = {"status": "publicado" if mudou else "sem_alteracoes", "ultimaColetaBemSucedida": agora}
            logging.info("%s: %s", grupo, execucao[grupo]["status"])
        except Exception:
            logging.exception("Falha no %s. Índice anterior preservado.", grupo)
            execucao[grupo] = {"status": "falha", "ultimoPublicado": indice.get(grupo, {}).get("publicado")}
    atomico(ROOT / "dados/validacao/ultima-execucao.json", json_bytes(execucao))
    return 1 if any(isinstance(v, dict) and v["status"] == "falha" for v in execucao.values()) else 0


if __name__ == "__main__":
    from pathlib import Path

    parser = argparse.ArgumentParser()
    parser.add_argument("--fonte", choices=["todas", "legislativo", "financeiro", "orcamento"], default="todas")
    parser.add_argument("--local", action="store_true", help="Ler o SAPL já coletado em dados/bruto/sapl.json")
    parser.add_argument("--sem-fotos", action="store_true", help="Reutilizar fotos locais sem chamadas à origem")
    parser.add_argument("--aceitar-reducao", action="store_true", help="Usar após conferir uma redução oficial")
    parser.add_argument("--importacao-financeira", type=Path)
    parser.add_argument("--conferir-financeiro", action="store_true")
    raise SystemExit(executar(parser.parse_args()))
