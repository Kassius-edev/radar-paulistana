import email.utils
import json
import logging
import os
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
BRUTO = ROOT / "dados/bruto"
PUBLICO = ROOT / "web/public/dados"


def ler(path):
    return json.loads(path.read_text(encoding="utf-8"))


def atomico(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as arquivo:
        temporario = Path(arquivo.name)
        try:
            arquivo.write(data)
            arquivo.flush()
            os.fsync(arquivo.fileno())
        except BaseException:
            arquivo.close()
            temporario.unlink()
            raise
    try:
        temporario.replace(path)
    finally:
        temporario.unlink(missing_ok=True)


def json_bytes(data):
    return (json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


class HTTP:
    def __init__(self, intervalo_minimo=0.15):
        self.intervalo = max(intervalo_minimo, float(os.environ.get("RADAR_INTERVALO", "0.3")))
        self.ultimo = 0

    def baixar(self, url, accept="application/json", limite=15_000_000):
        for tentativa in range(4):
            time.sleep(max(0, self.intervalo - (time.monotonic() - self.ultimo)))
            self.ultimo = time.monotonic()
            try:
                req = Request(url, headers={
                    "User-Agent": "Radar Paulistana (+https://github.com/Kassius-edev/radar-paulistana)",
                    "Accept": accept,
                })
                with urlopen(req, timeout=25) as resposta:
                    conteudo = resposta.read(limite + 1)
                    if len(conteudo) > limite:
                        raise ValueError(f"Resposta excedeu {limite} bytes: {url}")
                    return conteudo, resposta.headers.get_content_type()
            except HTTPError as erro:
                if erro.code not in {408, 429, 500, 502, 503, 504} or tentativa == 3:
                    raise
                retry = erro.headers.get("Retry-After", "")
                atraso = 2 ** tentativa
                if retry.isdecimal():
                    atraso = max(atraso, int(retry))
                elif retry:
                    try:
                        atraso = max(atraso, email.utils.parsedate_to_datetime(retry).timestamp() - time.time())
                    except (ValueError, TypeError, OverflowError):
                        logging.getLogger(__name__).warning("Retry-After inválido em %s", url)
                if atraso > 120:
                    raise
                time.sleep(atraso)
            except (URLError, TimeoutError):
                if tentativa == 3:
                    raise
                time.sleep(2 ** tentativa)
