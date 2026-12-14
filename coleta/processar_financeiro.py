from datetime import date
from urllib.parse import urlsplit

from coleta.validar_dados import validar_privacidade

CATEGORIAS = {
    "Dotação inicial", "Subsídio legal", "Remuneração bruta paga", "Remuneração líquida paga",
    "Encargos patronais", "Indenizações", "Diárias", "Empenhado", "Liquidado", "Pago",
}


def processar(dados):
    validar_privacidade(dados)
    campos_pessoa = ("id", "nome", "cargo", "inicio", "fim", "fonte", "foto", "vereador")
    campos_registro = ("id", "ano", "competencia", "categoria", "entidade", "pessoa", "centavos", "fonte",
                       "documento", "dataPagamento", "vigenciaInicio", "vigenciaFim")
    pessoas = {p["id"]: {k: p[k] for k in campos_pessoa if k in p} for p in dados["pessoas"]}
    if len(pessoas) != len(dados["pessoas"]) or not pessoas:
        raise ValueError("Cadastro de cargos vazio ou duplicado")
    for p in pessoas.values():
        inicio, fim = (date.fromisoformat(p[k]) if p[k] else None for k in ("inicio", "fim"))
        if inicio and fim and inicio > fim:
            raise ValueError(f"Período do cargo inválido: {p['id']}")
    ids = set()
    for linha in [*dados["pessoas"], *dados["registros"]]:
        uri = urlsplit(linha["fonte"])
        if uri.scheme != "https" or not uri.hostname:
            raise ValueError("Fonte oficial HTTPS obrigatória")
    for r in dados["registros"]:
        if r["id"] in ids or r["categoria"] not in CATEGORIAS or type(r["centavos"]) is not int:
            raise ValueError("Registro financeiro duplicado ou inválido")
        ids.add(r["id"])
        if r["competencia"]:
            competencia = date.fromisoformat(f"{r['competencia']}-01")
            if competencia.year != r["ano"]:
                raise ValueError(f"Competência fora do exercício: {r['id']}")
        for campo in ("dataPagamento", "vigenciaInicio", "vigenciaFim"):
            if r.get(campo):
                date.fromisoformat(r[campo])
        if r["categoria"].startswith("Remuneração"):
            if not r["competencia"] or not r["pessoa"]:
                raise ValueError("Remuneração exige pessoa e competência")
        if r["pessoa"]:
            p = pessoas.get(r["pessoa"])
            if not p:
                raise ValueError("Ocupante do cargo não identificado")
            if r["competencia"] and (
                (p["inicio"] and r["competencia"] < p["inicio"][:7])
                or (p["fim"] and r["competencia"] > p["fim"][:7])
            ):
                raise ValueError(f"Competência fora do período do cargo: {r['id']}")
    return {
        "pessoas": list(pessoas.values()),
        "registros": [{k: r[k] for k in campos_registro if k in r} for r in dados["registros"]],
        "cobertura": {
            "remuneracao": "disponivel" if any(r["categoria"].startswith("Remuneração") for r in dados["registros"]) else "nao_coletado",
            "orcamento": "disponivel" if any(r["categoria"] == "Dotação inicial" for r in dados["registros"]) else "nao_coletado",
        },
    }
