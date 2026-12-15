from collections import Counter, defaultdict
from urllib.parse import urljoin, urlsplit, urlunsplit

import re

from coleta.analisar_votacoes import produzir_analise
from coleta.classificar_materias import classificar, normalizar
from coleta.fontes import SAPL
from coleta.identificar_localidades import dicionario, identificar
from coleta.infra import ROOT, ler
from coleta.validar_dados import texto_publico


def indice(registros):
    return {r["id"]: r for r in registros}


def por(registros, campo):
    grupos = defaultdict(list)
    for r in registros:
        grupos[r[campo]].append(r)
    return grupos


def link(url, externo=False):
    if not url:
        return None
    parsed = urlsplit(urljoin(SAPL, str(url).strip()))
    if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username:
        return None
    if not externo and parsed.hostname != urlsplit(SAPL).hostname:
        return None
    return urlunsplit(("https", parsed.netloc, parsed.path, parsed.query, ""))


def modalidade(codigo):
    # Valores das modalidades do SAPL, conferidos na ficha pública de sessão.
    return {1: "Simbólica", 2: "Nominal", 3: "Secreta", 4: "Leitura"}.get(codigo)


def processar(dados):
    def lookup(secao, coluna):
        return {r["id"]: r[coluna] for r in dados[secao]}

    tipos = lookup("tipos_materia", "descricao")
    tipos_sessao = lookup("tipos_sessao", "nome")
    resultados = lookup("resultados", "nome")
    siglas = lookup("partidos", "sigla")
    cargos = lookup("cargos", "descricao")
    status = lookup("status", "descricao")
    legislaturas = [{
        "id": r["id"], "numero": r["numero"], "inicio": r["data_inicio"],
        "fim": r["data_fim"], "fonte": link(r["link_detail_backend"]),
    } for r in dados["legislaturas"]]
    atual = max(legislaturas, key=lambda r: r["inicio"])
    pessoas = indice(dados["pessoas"])
    mandatos = por(dados["mandatos"], "parlamentar")
    filiacoes = por(dados["filiacoes"], "parlamentar")
    mesas = por(dados["mesa"], "parlamentar")
    vereadores = []
    for id_, r in pessoas.items():
        nome = r["nome_parlamentar"].strip()
        mand = sorted(mandatos[id_], key=lambda m: (m["data_inicio_mandato"] or "", m["id"]), reverse=True)
        vereadores.append({
            "id": id_, "slug": f"{id_}-" + normalizar(nome).replace(" ", "-"),
            "nome": nome, "completo": r["nome_completo"].strip(),
            "ativo": r["ativo"], "fonte": link(r["link_detail_backend"]),
            "fotoFonte": link(r["fotografia"]), "foto": None,
            "alterado": r.get("data_ultima_atualizacao"),
            "mandatos": [{
                "id": m["id"], "legislatura": m["legislatura"], "titular": m["titular"],
                "inicio": m["data_inicio_mandato"], "fim": m["data_fim_mandato"],
                "afastamentoInformado": bool(m["tipo_afastamento"]),
            } for m in mand],
            "partidos": [{"sigla": siglas[f["partido"]], "inicio": f["data"], "fim": f["data_desfiliacao"]}
                         for f in sorted(filiacoes[id_], key=lambda f: f["data"] or "", reverse=True)],
            "mesa": [{"cargo": cargos[m["cargo"]], "composicao": m["mesa_diretora"]} for m in mesas[id_]],
        })
    vereadores.sort(key=lambda p: normalizar(p["nome"]))
    autores = []
    for r in dados["autores"]:
        pessoa = pessoas.get(r["object_id"])
        # Confere o tipo do autor por nome institucional e pelo objeto
        # relacionado, jamais apenas pela coincidência de identificador.
        nome = r["nome"] or (r["autor_related"] or {}).get("text") or "Autoria sem nome"
        if pessoa and normalizar(nome) in {normalizar(pessoa[k]) for k in ("nome_completo", "nome_parlamentar")}:
            parlamentar = pessoa["id"]
        else:
            parlamentar = None
        autores.append({"id": r["id"], "nome": texto_publico(nome), "vereador": parlamentar})

    locais = dicionario()
    correcoes = ler(ROOT / "coleta/config/correcoes.json")
    autorias = por(dados.get("autorias", []), "materia")
    tramitacoes = por(dados["tramitacoes"], "materia")
    normas = [{
        "id": n["id"], "numero": n["numero"], "ano": n["ano"], "data": n["data"],
        "ementa": texto_publico(n["ementa"]), "materia": n["materia"],
        "fonte": link(n["link_detail_backend"]), "documento": link(n["texto_integral"]),
    } for n in dados["normas"]]
    normas_por_materia = por(normas, "materia")
    materias = []
    recorrentes = defaultdict(set)
    for m in dados["materias"]:
        id_ = m["id"]
        ementa = texto_publico(m["ementa"])
        tipo = tipos[m["tipo"]]
        categoria, tema, servico = classificar(tipo, ementa)
        editorial = {"categoria": categoria, "tema": tema, "servico": servico, "locais": identificar(ementa, locais)}
        ajuste = correcoes.get(str(id_), {})
        editorial.update({k: ajuste[k] for k in editorial.keys() & ajuste.keys()})
        tramitacao = [{
            "id": t["id"], "data": t["data_tramitacao"], "status": status.get(t["status"]),
            "texto": texto_publico(t["texto"]),
        } for t in sorted(tramitacoes[id_], key=lambda t: (t["data_tramitacao"] or "", t["id"]), reverse=True)]
        fontes_autores = sorted(autorias[id_], key=lambda x: (not x["primeiro_autor"], x["id"]))
        ids_autores = list(dict.fromkeys([a["autor"] for a in fontes_autores] + (m["autores"] or [])))
        materias.append({
            "id": id_, "numero": m["numero"], "ano": m["ano"], "tipo": tipo,
            "data": m["data_apresentacao"], "ementa": ementa, "autores": ids_autores,
            "status": tramitacao[0]["status"] if tramitacao else ("Em tramitação" if m["em_tramitacao"] else None),
            "tramitacao": tramitacao, "normas": [n["id"] for n in normas_por_materia[id_]],
            "fonte": link(m["link_detail_backend"]), "documento": link(m["texto_original"]),
            **editorial, "revisado": bool(ajuste),
        })
        if editorial["categoria"] == "Pedidos de melhorias":
            for local in editorial["locais"]:
                recorrentes[(local, editorial["servico"])].add(id_)
    materias.sort(key=lambda m: (m["data"] or "", m["id"]), reverse=True)
    ids_materias = {m["id"] for m in materias}

    pauta = defaultdict(list)
    for origem, nome in (("ordem", "Ordem do dia"), ("expediente", "Expediente")):
        for item in dados[origem]:
            pauta[item["sessao_plenaria"]].append({
                "id": item["id"], "numero": item["numero_ordem"], "materia": item["materia"],
                "parte": nome, "modalidade": modalidade(item["tipo_votacao"]),
            })
    presencas = por(dados["presencas"], "sessao_plenaria")
    ordem = por(dados["presencas_ordem"], "sessao_plenaria")
    presidencias = defaultdict(set)
    for integrante in dados.get("mesa_sessao", []):
        if normalizar(cargos.get(integrante["cargo"], "")) == "presidente" and integrante["parlamentar"] in pessoas:
            presidencias[integrante["sessao_plenaria"]].add(integrante["parlamentar"])
    sessoes = [{
        "id": s["id"], "numero": s["numero"], "data": s["data_inicio"], "tipo": tipos_sessao[s["tipo"]],
        "legislatura": s["legislatura"], "realizada": bool(s["iniciada"] or s["finalizada"]),
        "finalizada": s["finalizada"], "fonte": link(s["link_detail_backend"]),
        "video": link(s["url_video"], externo=True), "audio": link(s["url_audio"], externo=True),
        "ata": link(s["upload_ata"]), "pauta": link(s["upload_pauta"]) if s["publicar_pauta"] else None,
        "itens": sorted([x for x in pauta[s["id"]] if x["materia"] in ids_materias], key=lambda x: (x["parte"], x["numero"] or 0)),
        "abertura": sorted({x["parlamentar"] for x in presencas[s["id"]]}),
        "ordem": sorted({x["parlamentar"] for x in ordem[s["id"]]}),
        "presidencia": sorted(presidencias[s["id"]]),
    } for s in dados["sessoes"]]
    sessoes.sort(key=lambda s: (s["data"], s["id"]), reverse=True)
    por_sessao = indice(sessoes)
    item_ordem, item_expediente = (indice(dados[n]) for n in ("ordem", "expediente"))
    votos = por(dados["votos"], "votacao")
    votacoes = []
    for v in dados["votacoes"]:
        item = item_ordem.get(v["ordem"]) or item_expediente.get(v["expediente"]) or {}
        sessao = por_sessao.get(item.get("sessao_plenaria"))
        modo = modalidade(item.get("tipo_votacao"))
        nominais = {}
        conflito_nominal = False
        if modo == "Nominal":
            for voto in sorted(votos[v["id"]], key=lambda x: (x["data_hora"] or "", x["id"])):
                if voto["parlamentar"] is not None:
                    parlamentar = voto["parlamentar"]
                    valor = voto["voto"] or "Sem informação"
                    if parlamentar in nominais and normalizar(nominais[parlamentar]) != normalizar(valor):
                        conflito_nominal = True
                    nominais[parlamentar] = valor
        observacao = " ".join((item.get("observacao") or "", v.get("observacao") or ""))
        turno = re.search(r"\b([12])\s*[ªºaºo]?\s*(?:vota[cç][aã]o|turno)\b", observacao, re.IGNORECASE)
        placar = [v[k] for k in ("numero_votos_sim", "numero_votos_nao", "numero_abstencoes")]
        votacoes.append({
            "id": v["id"], "materia": v["materia"], "sessao": sessao["id"] if sessao else None,
            "data": sessao["data"] if sessao else ((v["data_hora"] or "")[:10] or None),
            "resultado": resultados.get(v["tipo_resultado_votacao"]), "modalidade": modo,
            "placar": placar, "votos": sorted(nominais.items()),
            "turno": int(turno[1]) if turno else None, "conflitoNominal": conflito_nominal,
            "fonte": f"{sessao['fonte']}/resumo" if sessao and sessao["fonte"] else f"{SAPL}/api/sessao/registrovotacao/{v['id']}/",
        })
    votacoes.sort(key=lambda v: (v["data"] or "", v["id"]), reverse=True)
    entidades = (materias, sessoes, votacoes, normas)
    anos = sorted({int(r["data"][:4]) for grupo in entidades for r in grupo if r["data"]} | {m["ano"] for m in materias}, reverse=True)
    if anos:
        mais_recente = str(anos[0])
        principal = next((str(a) for a in anos if any(m["ano"] == a for m in materias)), mais_recente)
    else:
        principal = atual["inicio"][:4]
    panorama = {}
    pessoas_por_autor = {a["id"]: a["vereador"] for a in autores if a["vereador"] is not None}
    atividade = {}
    for ano in anos:
        registros = [m for m in materias if m["ano"] == ano]
        contagem = Counter(normalizar(m["tipo"]) for m in registros)
        atividade[str(ano)] = dict(Counter(
            p for m in registros for p in {pessoas_por_autor[a] for a in m["autores"] if a in pessoas_por_autor}
        ))
        panorama[str(ano)] = {
            "materias": len(registros), "sessoes": sum(s["realizada"] and s["data"][:4] == str(ano) for s in sessoes),
            "votacoes": sum((v["data"] or "")[:4] == str(ano) for v in votacoes),
            "requerimentos": sum(n for tipo, n in contagem.items() if tipo.startswith("requerimento")),
            "projetos": sum(n for tipo, n in contagem.items() if tipo.startswith("projeto de lei")),
            "normas": sum(n["ano"] == ano for n in normas),
        }
    analise = produzir_analise(materias, autores, votacoes, sessoes)
    return {
        "panorama": {"principal": principal, "atual": atual["id"], "anos": panorama, "recentes": materias[:4], "atividade": atividade},
        "vereadores": vereadores, "legislaturas": legislaturas, "autores": autores, "materias": materias,
        "sessoes": sessoes, "votacoes": votacoes, "analise": analise, "normas": normas, "localidades": locais,
        "recorrentes": sorted([{"local": x, "servico": s, "materias": sorted(ids)} for (x, s), ids in recorrentes.items()
                                if len(ids) > 1], key=lambda r: (-len(r["materias"]), r["local"], r["servico"])),
        "comissoes": [{"id": c["id"], "nome": c["nome"], "ativa": c["ativa"],
                       "fonte": link(c["link_detail_backend"])} for c in dados["comissoes"]],
    }
