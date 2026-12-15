"""Séries acumuladas do RREO municipal, com conferências documentais."""

import calendar
import json
import logging
from collections import defaultdict
from datetime import date
from decimal import Decimal
from urllib.parse import urlencode

from coleta.infra import BRUTO, ROOT, HTTP, atomico, json_bytes, ler

API = "https://apidatalake.tesouro.gov.br/ords/cdwhprd/siconfi/tt/"
IBGE = 2207801
CONFIG = ROOT / "coleta/config/orcamento.json"
FUNCOES = (
    "Legislativa", "Judiciária", "Essencial à Justiça", "Administração", "Defesa Nacional",
    "Segurança Pública", "Relações Exteriores", "Assistência Social", "Previdência Social",
    "Saúde", "Trabalho", "Educação", "Cultura", "Direitos da Cidadania", "Urbanismo",
    "Habitação", "Saneamento", "Gestão Ambiental", "Ciência e Tecnologia", "Agricultura",
    "Organização Agrária", "Indústria", "Comércio e Serviços", "Comunicações", "Energia",
    "Transporte", "Desporto e Lazer", "Encargos Especiais", "Reserva de Contingência",
)


def centavos(valor):
    numero = Decimal(str(valor)) * 100
    if not numero.is_finite() or numero != numero.to_integral_value():
        raise ValueError(f"Valor monetário inválido: {valor!r}")
    return int(numero)


def endereco(ano, bimestre, variante, anexo=None):
    params = dict(an_exercicio=ano, nr_periodo=bimestre, co_tipo_demonstrativo=variante, co_esfera="M", id_ente=IBGE)
    if anexo:
        params["no_anexo"] = f"RREO-Anexo {anexo}"
    return API + "rreo?" + urlencode(params)


def download(http, url):
    itens = []
    for _ in range(20):
        corpo, _ = http.baixar(f"{url}&offset={len(itens)}")
        pagina = json.loads(corpo)
        if not isinstance(pagina.get("items"), list) or type(pagina.get("hasMore")) is not bool:
            raise ValueError("Formato de paginação inesperado no SICONFI")
        itens.extend(pagina["items"])
        if not pagina["hasMore"]:
            return itens
        if not pagina["items"]:
            raise ValueError("Paginação vazia antes do fim")
    raise ValueError("Limite de páginas do SICONFI excedido")


def normalizar(itens, ano, bimestre, variante, documento):
    campos = defaultdict(set)
    for r in itens:
        if (int(r["exercicio"]), int(r["periodo"]), int(r["cod_ibge"]), r["demonstrativo"]) != (ano, bimestre, IBGE, variante):
            raise ValueError("Município, exercício ou período inesperado no RREO")
        if r["valor"] is not None:
            campos[r["anexo"], r["cod_conta"], r["coluna"], r["conta"] if r["anexo"] == "RREO-Anexo 02" else ""].add(centavos(r["valor"]))

    def valor(anexo, codigo, coluna, conta="", obrigatorio=True):
        valores = campos.get((f"RREO-Anexo {anexo}", codigo, coluna, conta), set())
        if len(valores) == 1:
            return next(iter(valores))
        if valores or obrigatorio:
            raise ValueError(f"Campo ausente ou ambíguo: {codigo} / {coluna} / {conta}")
        return None

    acumulado = "Até o Bimestre (c)"
    rec = "ReceitasExcetoIntraOrcamentarias"
    desp = "DespesasExcetoIntraOrcamentarias"
    receita = {chave: valor("01", rec, coluna) for chave, coluna in {
        "inicial": "PREVISÃO INICIAL", "previsao": "PREVISÃO ATUALIZADA (a)", "realizada": acumulado,
    }.items()}
    receita["intra"] = valor("01", "ReceitasIntraOrcamentariasTotal", acumulado, obrigatorio=False)
    total = valor("01", "SubtotalDasReceitas", acumulado)
    if abs(total - receita["realizada"] - (receita["intra"] or 0)) > 1:
        raise ValueError("O subtotal de receita não reconcilia com as contas intraorçamentárias")
    if documento.get("receitaConferida") not in (None, receita["realizada"]):
        logging.warning("RREO %s/%s diverge da edição conferida do TCE-PI", ano, bimestre)

    despesa = {chave: valor("01", desp, coluna) for chave, coluna in {
        "inicial": "DOTAÇÃO INICIAL (d)", "dotacao": "DOTAÇÃO ATUALIZADA (e)",
        "empenhada": "DESPESAS EMPENHADAS ATÉ O BIMESTRE (f)",
        "liquidada": "DESPESAS LIQUIDADAS ATÉ O BIMESTRE (h)", "paga": "DESPESAS PAGAS ATÉ O BIMESTRE (j)",
    }.items()}

    funcoes = []
    subfuncoes = defaultdict(list)
    funcao = None
    for r in itens:
        if (r["anexo"], r["cod_conta"], r["coluna"]) != ("RREO-Anexo 02", "RREO2TotalDespesas", "DOTAÇÃO INICIAL"):
            continue
        nome = r["conta"]
        if nome in FUNCOES or nome.isupper():
            funcao = nome if nome in FUNCOES else None
        elif funcao:
            subfuncoes[funcao].append(nome)
    colunas_funcoes = {
        "dotacao": "DOTAÇÃO ATUALIZADA (a)", "empenhada": "DESPESAS EMPENHADAS ATÉ O BIMESTRE (b)",
        "liquidada": "DESPESAS LIQUIDADAS ATÉ O BIMESTRE (d)",
    }
    for nome in FUNCOES:
        etapas = {chave: valor("02", "RREO2TotalDespesas", coluna, nome, obrigatorio=False)
                  for chave, coluna in colunas_funcoes.items()}
        if any(v is not None for v in etapas.values()):
            filhos = [{"nome": filho, **{chave: valor("02", "RREO2TotalDespesas", coluna, filho, obrigatorio=False)
                                        for chave, coluna in colunas_funcoes.items()}}
                      for filho in dict.fromkeys(subfuncoes[nome])]
            coerente = all(abs((total or 0) - sum(f[chave] or 0 for f in filhos)) <= 1
                           for chave, total in etapas.items())
            funcoes.append({"nome": nome, **etapas, "subfuncoes": filhos if coerente else []})
    for chave in ("dotacao", "empenhada", "liquidada"):
        if abs(despesa[chave] - sum(f[chave] or 0 for f in funcoes)) > 1:
            raise ValueError(f"Funções não reconciliam com Anexo 01 em {ano}/{bimestre}: {chave}")

    origens = [{"nome": nome, "valor": valor("01", codigo, acumulado, obrigatorio=False)} for codigo, nome in (
        ("ReceitaTributaria", "Impostos, taxas e contribuições de melhoria"),
        ("ReceitaDeContribuicoes", "Contribuições"), ("ReceitaPatrimonial", "Receita patrimonial"),
        ("TransferenciasCorrentes", "Transferências correntes"), ("OutrasReceitasCorrentes", "Outras receitas correntes"),
        ("ReceitasDeOperacoesDeCredito", "Operações de crédito"), ("TransferenciasDeCapital", "Transferências de capital"),
    )]
    outras = receita["realizada"] - sum(o["valor"] or 0 for o in origens)
    if outras:
        origens.append({"nome": "Saldo de outras receitas e ajustes", "valor": outras})
    mes = 2 * bimestre
    coerente = documento.get("receitaConferida") in (None, receita["realizada"])
    return {
        "ano": ano, "bimestre": bimestre, "inicio": f"{ano}-01-01",
        "fim": f"{ano}-{mes:02d}-{calendar.monthrange(ano, mes)[1]}",
        "receita": receita, "despesa": despesa, "funcoes": funcoes, "origens": origens,
        "vinculadas": documento.get("vinculadas", []) if coerente else [],
        "tributos": documento.get("tributos") if coerente else None,
        "fontes": {"balanco": endereco(ano, bimestre, variante, "01"), "funcoes": endereco(ano, bimestre, variante, "02"),
                   "documento": documento.get("balanco")},
        "demonstrativo": variante, "divergencia": not coerente,
    }


def coletar(anterior, local=False, hoje=None):
    hoje = hoje or date.today()
    config = ler(CONFIG)
    diretorio = BRUTO / "orcamento"
    http = HTTP(intervalo_minimo=1.05)
    periodos = {f"{p['ano']}-{p['bimestre']}": p for p in anterior.get("periodos", [])}
    variantes = ("RREO", "RREO Simplificado")
    tarefas = {tuple(map(int, k.split("-"))) for k in config["periodos"]}
    if not local:
        tarefas = {(hoje.year, b) for b in range(1, 7) if b * 2 - 1 < hoje.month}
        if hoje.month < 4 or hoje.day == 1:
            tarefas.update((hoje.year - 1, b) for b in range(1, 7))
        tarefas.update(tuple(map(int, k.split("-"))) for k in config["periodos"] if k not in periodos)
    falhas = 0
    for ano, bimestre in sorted(tarefas, reverse=True):
        k = f"{ano}-{bimestre}"
        documento = config["periodos"].get(k, {})
        if k in periodos and periodos[k]["demonstrativo"] == variantes[1]:
            tentativas = variantes[::-1]
        else:
            tentativas = variantes
        for variante in tentativas:
            sufixo = "sim" if variante == variantes[1] else "pad"
            cache = diretorio / f"full-{k}-{sufixo}.json"
            try:
                if local:
                    if cache.is_file():
                        dados = ler(cache)
                        itens = dados["items"] if isinstance(dados, dict) else dados
                    elif k == "2025-6" and sufixo == "pad":
                        itens = [r for a in (1, 2) for r in ler(diretorio / f"rreo2025-6-{a}.json")["items"]]
                    else:
                        continue
                else:
                    itens = download(http, endereco(ano, bimestre, variante))
                if not itens:
                    continue
                proposta = normalizar(itens, ano, bimestre, variante, documento)
                periodos[k] = proposta
                if not local:
                    atomico(cache, json_bytes(itens))
                break
            except (ValueError, KeyError, OSError) as erro:
                falhas += 1
                logging.warning("RREO %s / %s: %s", k, variante, erro)
    if not periodos or falhas:
        raise ValueError("Coleta de orçamento incompleta. Snapshot anterior preservado.")
    return {"periodos": sorted(periodos.values(), key=lambda p: (p["ano"], p["bimestre"]), reverse=True),
            "conferenciaDca": config.get("conferenciaDca")}
