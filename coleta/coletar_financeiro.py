import argparse
import json
import logging

from coleta.infra import BRUTO, ROOT, HTTP, atomico, json_bytes, ler
from coleta.processar_financeiro import processar


def coletar(importacao=None):
    """Importa transcrições documentais revisadas. Opcionalmente, valida a acessibilidade da fonte."""
    dados = ler(importacao or ROOT / "coleta/config/financeiro.json")
    pronto = processar(dados)
    atomico(BRUTO / "financeiro.json", json_bytes(dados))
    return pronto


def conferir(dados):
    http = HTTP()
    links = {registro["fonte"].split("#")[0] for registro in [*dados["registros"], *dados["pessoas"]]}
    for url in sorted(links):
        conteudo, tipo = http.baixar(url, accept="*/*")
        if tipo == "application/octet-stream" and conteudo.startswith(b"%PDF-"):
            tipo = "application/pdf"
        if not conteudo or tipo not in {"application/pdf", "text/html", "application/json", "text/csv"}:
            raise ValueError(f"Resposta inesperada na fonte financeira: {url} ({tipo})")
        logging.info("%s: %s, %d bytes", url, tipo, len(conteudo))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--conferir", action="store_true")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO)
    dados = coletar()
    if args.conferir:
        conferir(dados)
    print(json.dumps(dados["cobertura"], ensure_ascii=False))
