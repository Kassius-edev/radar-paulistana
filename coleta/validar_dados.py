import re
from datetime import date

PRIVADO = re.compile(
    r"\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b"
    r"|\b(?:cpf|rg)\s*(?:n[º°o.]?\s*)?[:.]?\s*\d[\d.\-]{5,}\b"
    r"|\(?\b\d{2}\)?\s+\d{4,5}[- ]\d{4}\b",
    re.IGNORECASE,
)
CHAVES_PRIVADAS = {"cpf", "rg", "telefone", "telefone_celular", "email", "endereco", "conta_bancaria", "metadata", "biografia"}


def texto_publico(texto):
    return PRIVADO.sub("[dado pessoal suprimido]", texto or "")


def validar_privacidade(valor):
    if isinstance(valor, dict):
        if CHAVES_PRIVADAS.intersection(valor):
            raise ValueError("Campo privado encontrado")
        for item in valor.values():
            validar_privacidade(item)
    elif isinstance(valor, list):
        for item in valor:
            validar_privacidade(item)
    elif isinstance(valor, str) and PRIVADO.search(valor):
        raise ValueError("Dado pessoal em texto")


def unicos(linhas):
    ids = {linha["id"] for linha in linhas}
    if len(ids) != len(linhas) or any(type(i) is not int for i in ids):
        raise ValueError("Identificadores inválidos ou duplicados")
    return ids


def validar(bruto, secoes, anterior=None, aceitar_reducao=False):
    totais = {nome: len(linhas) for nome, linhas in bruto.items()}
    for linhas in bruto.values():
        unicos(linhas)
    for nome in ("pessoas", "mandatos", "legislaturas", "materias", "sessoes", "votacoes", "votos"):
        if not totais[nome]:
            raise ValueError(f"Coleção obrigatória vazia: {nome}")
    for nome, total in (anterior or {}).items():
        # A base local da última publicação define o limite, sem importar
        # contagens de outros municípios. Exclusões grandes exigem revisão.
        if nome in totais and total >= 10 and totais[nome] < total * .85 and not aceitar_reducao:
            raise ValueError(f"Queda superior a 15% em {nome}: {total} → {totais[nome]}")

    pessoas = unicos(secoes["vereadores"])
    legislaturas = unicos(secoes["legislaturas"])
    materias = unicos(secoes["materias"])
    sessoes = unicos(secoes["sessoes"])
    autores = unicos(secoes["autores"])
    for pessoa in secoes["vereadores"]:
        if not pessoa["nome"]:
            raise ValueError("Vereador sem nome")
        for mandato in pessoa["mandatos"]:
            inicio, fim = (date.fromisoformat(mandato[k]) if mandato[k] else None for k in ("inicio", "fim"))
            if mandato["legislatura"] not in legislaturas or (inicio and fim and inicio > fim):
                raise ValueError("Mandato inválido")
    for materia in secoes["materias"]:
        if materia["data"]:
            date.fromisoformat(materia["data"])
        if not set(materia["autores"]) <= autores or not materia["tipo"]:
            raise ValueError(f"Autoria ou tipo inválido em matéria {materia['id']}")
    for sessao in secoes["sessoes"]:
        date.fromisoformat(sessao["data"])
        if not (set(sessao["abertura"]) | set(sessao["ordem"])) <= pessoas:
            raise ValueError("Presença sem parlamentar correspondente")
    for votacao in secoes["votacoes"]:
        if (votacao["sessao"] is not None and votacao["sessao"] not in sessoes
                or votacao["materia"] is not None and votacao["materia"] not in materias
                or any(p not in pessoas for p, _ in votacao["votos"])):
            raise ValueError(f"Relacionamento de votação inválido: {votacao['id']}")
        if any(x is not None and (type(x) is not int or x < 0) for x in votacao["placar"]):
            raise ValueError("Placar inválido")
    validar_privacidade(secoes)
    return totais
