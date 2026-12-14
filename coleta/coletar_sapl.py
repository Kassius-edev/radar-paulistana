import argparse
import json
import logging
from urllib.parse import urlencode

from coleta.fontes import ENDPOINTS, SAPL
from coleta.infra import BRUTO, HTTP, atomico, json_bytes, ler


def paginas(baixar, url, tamanho=100):
    resultados = {}
    pagina = 1
    total = None
    while True:
        query = urlencode({"page": pagina, "page_size": tamanho, "o": "id"})
        payload = json.loads(baixar(f"{url}?{query}")[0])
        meta = payload["pagination"]
        linhas = payload["results"]
        if total is None:
            total = meta["total_entries"]
        if meta["page"] != pagina or meta["total_entries"] != total or not isinstance(linhas, list):
            raise ValueError(f"Paginação mudou durante a coleta: {url}")
        for linha in linhas:
            identificador = linha["id"]
            if identificador in resultados:
                raise ValueError(f"ID duplicado na origem: {url} #{identificador}")
            resultados[identificador] = linha
        proxima = meta["next_page"]
        if not proxima:
            if len(resultados) != total or pagina != max(1, meta["total_pages"]):
                raise ValueError(f"Paginação incompleta: {url} ({len(resultados)}/{total})")
            return list(resultados.values())
        if not linhas or proxima != pagina + 1 or proxima > meta["total_pages"]:
            raise ValueError(f"Próxima página inválida: {url}")
        pagina = proxima


def coletar(saida=BRUTO / "sapl.json", retomar=False):
    cliente = HTTP()
    parcial = saida.with_suffix(".parcial")
    dados = ler(parcial) if retomar and parcial.exists() else {}
    for nome, caminho in ENDPOINTS.items():
        if nome == "afastamentos" or nome in dados:
            continue
        dados[nome] = paginas(cliente.baixar, f"{SAPL}/api/{caminho}/")
        logging.info("%s: %d registros", nome, len(dados[nome]))
        atomico(parcial, json_bytes(dados))
    atomico(saida, json_bytes(dados))
    parcial.unlink(missing_ok=True)
    return dados


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--retomar", action="store_true", help="Reaproveitar endpoints concluídos na coleta local")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    coletar(retomar=args.retomar)
