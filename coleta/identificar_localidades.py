from coleta.classificar_materias import contem, normalizar
from coleta.infra import ROOT, ler


def dicionario():
    return ler(ROOT / "coleta/config/localidades.json")


def identificar(ementa, localidades):
    texto = normalizar(ementa)
    return [
        local["nome"] for local in localidades
        if any(contem(texto, normalizar(alias)) for alias in [local["nome"], *local["variantes"]])
    ]
