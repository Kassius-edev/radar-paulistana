"""Classificações verificáveis para o observatório legislativo."""

import re
from collections import Counter, defaultdict

from coleta.classificar_materias import normalizar

ORIGENS_EXECUTIVO = {
    "prefeitura municipal de paulistana pi",
    "prefeitura municipal de paulistana pi pmp",
}
VOTOS_VALIDOS = {"sim", "nao", "abstencao"}


def origem_materia(materia, autores):
    origens = set()
    for identificador in materia["autores"]:
        autor = autores.get(identificador)
        if not autor:
            continue
        nome = normalizar(autor["nome"])
        if autor["vereador"] is not None:
            origens.add("Vereadores")
        elif nome in ORIGENS_EXECUTIVO or nome == "poder executivo municipal":
            origens.add("Executivo")
        elif nome.startswith("mesa diretora"):
            origens.add("Mesa Diretora")
        elif re.search(r"\bcomissao\b", nome) or nome.startswith(("ccj ", "cof ")):
            origens.add("Comissões")
        elif nome in {"iniciativa popular", "autoria popular"}:
            origens.add("Iniciativa popular")
        else:
            origens.add("Outros autores")
    if len(origens) > 1:
        return "Coautoria entre origens"
    if not origens and normalizar(materia.get("tipo", "")) == "requerimento de autoria popular":
        return "Iniciativa popular"
    return next(iter(origens), "Autoria não identificada")


def classificar_votacao(votacao, conflito_nominal=False):
    resultado = normalizar(votacao["resultado"] or "")
    placar = votacao["placar"]
    modo = votacao["modalidade"]
    if resultado in {"materia nao votada", "sem votacao", "sem votacao efetiva"}:
        return ("sem-votacao", "Resultado oficial identifica ato sem votação.") if not any(placar) else (
            "insuficiente", "O placar contradiz o resultado oficial.")
    if modo == "Simbólica":
        if resultado in {"aprovada por unanimidade", "reprovada por unanimidade"}:
            favoravel = resultado.startswith("aprovada")
            if placar[2] or placar[1 if favoravel else 0]:
                return "insuficiente", "O placar contradiz a unanimidade coletiva registrada."
            return ("favoravel" if favoravel else "contraria"), "Unanimidade coletiva expressa no SAPL."
        return "insuficiente", "O resultado coletivo não informa o grau de concordância."
    if modo != "Nominal":
        return "insuficiente", "Modalidade sem votos nominais ou unanimidade coletiva verificável."
    if any(type(valor) is not int or valor < 0 for valor in placar) or sum(placar) == 0:
        return "insuficiente", "Placar incompleto ou sem votos válidos."
    contagem = Counter(voto_documentado(voto) for _, voto in votacao["votos"])
    if conflito_nominal or list(placar) != [contagem[k] for k in ("Sim", "Não", "Abstenção")]:
        return "insuficiente", "Os registros individuais não reconciliam com o placar oficial."
    sim, nao, abstencoes = placar
    if ("unanimidade" in resultado and (abstencoes or sim and nao)
            or resultado == "aprovada por unanimidade" and not sim
            or resultado == "reprovada por unanimidade" and not nao):
        return "insuficiente", "O resultado oficial contradiz a distribuição de votos."
    if abstencoes:
        return "abstencao", None
    if sim and nao:
        return "divergente", None
    return ("favoravel" if sim else "contraria"), None


def voto_documentado(voto=None, *, ausencia=False, presidencia=False, impedimento=False):
    # Os fatos contextuais só podem ser usados com evidência para o evento.
    estado = normalizar(voto or "")
    if estado in VOTOS_VALIDOS:
        return {"sim": "Sim", "nao": "Não", "abstencao": "Abstenção"}[estado]
    if impedimento:
        return "Impedido"
    if presidencia:
        return "Presidência — sem voto regimental"
    if ausencia:
        return "Ausência documentada"
    return "Não votou" if estado == "nao votou" else "Sem voto registrado"


def situacao_projeto(materia):
    situacao = normalizar(materia["status"] or "")
    if situacao in {"proposicao aprovada com emendas", "proposicao aprovada com alteracoes",
                    "aprovado com emendas", "aprovado com alteracoes"}:
        return "Aprovado com alterações"
    if materia["normas"] or situacao in {
        "proposicao aprovada", "norma promulgada", "proposicao transformada em lei",
        "proposicao transformada em lei por promulgacao", "aguardando sancao governamental",
        "aguardando promulgacao da lei", "aguardando promulgacao da norma juridica",
    }:
        return "Aprovado"
    if situacao == "proposicao rejeitada pelo plenario":
        return "Rejeitado"
    if situacao in {"proposicao retirada pelo autor", "proposicao arquivada"}:
        return "Retirado ou arquivado"
    if situacao.startswith("aguardando") or situacao in {
        "em tramitacao", "proposicao aprovada em 1 turno", "proposicao inclusa na ordem do dia",
        "proposicao distribuida as comissoes",
    }:
        return "Em tramitação"
    return "Sem situação conclusiva"


def tipo_fiscalizacao(materia, executivo_referenciado=False):
    tipo = normalizar(materia["tipo"])
    texto = normalizar(materia["ementa"] or "")
    executivo = r"\b(prefeit[oa]|prefeitura|executivo|secretari[ao]s? municipa[il]s?|secretari[ao] de)\b"
    pedido = re.search(r"\b(solicit\w*|requer\w*|pedid[oa]|encaminh\w*|fornec\w*)\b", texto)
    if tipo.startswith("requerimento") and re.search(executivo, texto):
        if re.search(r"\bconvoca\w*\b", texto) and "secretari" in texto:
            return "Convocação de secretário"
        if pedido and re.search(r"\b(copia|copias|documentos?|planilhas?|extratos?|contratos?)\b", texto):
            # Um eventual pedido de contratação não é um pedido de documentos.
            if re.search(r"\b(copia|copias|documentos?|planilhas?|extratos?)\b", texto):
                return "Pedido de documentos"
        if pedido and re.search(r"\b(informacoes|informacao|esclarecimentos?)\b", texto):
            return "Pedido de informação"
    if tipo.startswith("requerimento") and re.search(r"\b(pedido de vista|requer\w* vista)\b", texto):
        return "Pedido de vista"
    if tipo.startswith(("requerimento", "ata", "convite")) and re.search(
        r"\baudiencia publica\b.*\b(prestacao de contas|metas fiscais|orcamento|saude|educacao)\b", texto
    ):
        return "Audiência pública"
    if tipo.startswith(("decreto", "projeto de decreto", "parecer")) and re.search(
        r"\b(julgamento|aprova|rejeita|aprovacao|rejeicao)\b.*\bcontas\b", texto
    ):
        return "Julgamento de contas"
    if tipo.startswith(("requerimento", "resolucao", "projeto de resolucao")) and re.search(
        r"\b(cria|instala|institui|requer\w*|solicit\w*)\b.*\bcomissao parlamentar de inquerito\b", texto
    ):
        return "Comissão parlamentar de inquérito"
    if tipo.startswith(("parecer", "projeto de decreto", "decreto")) and re.search(
        r"\b(manutencao|rejeicao|apreciacao)\b.*\bveto\b", texto
    ):
        return "Apreciação de veto"
    if tipo.startswith("emenda") and executivo_referenciado:
        return "Emenda a projeto do Executivo"
    if tipo.startswith("parecer") and executivo_referenciado:
        return "Parecer sobre projeto do Executivo"
    return None


def produzir_analise(materias, autores, votacoes, sessoes):
    autores = {a["id"]: a for a in autores}
    sessoes = {s["id"]: s for s in sessoes}
    classificadas = {}
    instrumentos = {}
    projetos = {}
    leis_referenciadas = defaultdict(list)
    for materia in materias:
        id_ = str(materia["id"])
        origem = origem_materia(materia, autores)
        classificadas[id_] = origem
        tipo = normalizar(materia["tipo"])
        if tipo in {"projeto de lei", "projeto de lei complementar"}:
            leis_referenciadas[tipo, materia["numero"], materia["ano"]].append(origem)
        if origem == "Executivo" and normalizar(materia["tipo"]).startswith("projeto "):
            projetos[id_] = situacao_projeto(materia)

    for materia in materias:
        ementa = normalizar(materia["ementa"])
        referencia = re.search(r"\b(projeto de lei(?: complementar)?)\s+(?:n\s+|n[oa]\s+|n[oa]\s+n[oa]\s+)?0*(\d+)\s+(\d{4})\b", ementa)
        executivo_referenciado = bool(referencia and leis_referenciadas[
            referencia[1], int(referencia[2]), int(referencia[3])
        ] == ["Executivo"])
        instrumento = tipo_fiscalizacao(materia, executivo_referenciado)
        if instrumento:
            instrumentos[str(materia["id"])] = instrumento

    anos = defaultdict(Counter)
    eventos = {}
    for votacao in votacoes:
        classe, motivo = classificar_votacao(votacao, votacao.pop("conflitoNominal", False))
        sessao = sessoes.get(votacao["sessao"], {})
        eventos[str(votacao["id"])] = {
            "classe": classe, "motivo": motivo, "legislatura": sessao.get("legislatura"),
        }
        if votacao["data"]:
            anos[votacao["data"][:4]][classe] += 1
    return {
        "eventos": eventos, "origens": classificadas, "projetosExecutivo": projetos,
        "instrumentos": instrumentos, "anos": dict(anos),
    }
