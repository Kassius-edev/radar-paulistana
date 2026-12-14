import hashlib
import io
import logging
from urllib.error import URLError

from PIL import Image, ImageOps

from coleta.infra import HTTP, PUBLICO, ROOT, atomico, json_bytes, ler

PASTA = PUBLICO.parent / "fotos"
CATALOGO = ROOT / "dados/metadados/fotos.json"


def atualizar_fotos(pessoas):
    cliente = HTTP()
    anteriores = ler(CATALOGO) if CATALOGO.exists() else {}
    fotos = {}
    for pessoa in pessoas:
        id_ = str(pessoa["id"])
        url = pessoa["fotoFonte"]
        anterior = anteriores.get(id_)
        if not url:
            continue
        if anterior and anterior["fonte"] == url and (PASTA / anterior["arquivo"]).is_file():
            fotos[id_] = anterior
            continue
        try:
            data, mime = cliente.baixar(url, accept="image/*", limite=5_000_000)
            if mime not in {"image/jpeg", "image/png", "image/webp"}:
                raise ValueError(f"Formato não aceito: {mime}")
            with Image.open(io.BytesIO(data)) as imagem:
                foto = ImageOps.exif_transpose(imagem).convert("RGB")
                foto.thumbnail((540, 680))
                saida = io.BytesIO()
                foto.save(saida, "WEBP", quality=84, method=6)
            conteudo = saida.getvalue()
            hash_ = hashlib.sha256(conteudo).hexdigest()[:12]
            arquivo = f"vereador-{id_}-{hash_}.webp"
            atomico(PASTA / arquivo, conteudo)
            fotos[id_] = {"fonte": url, "arquivo": arquivo}
        except (URLError, ValueError, OSError) as erro:
            logging.warning("Foto oficial %s indisponível: %s", id_, erro)
            if anterior and (PASTA / anterior["arquivo"]).is_file():
                fotos[id_] = anterior
    atomico(CATALOGO, json_bytes(fotos))
    return fotos
