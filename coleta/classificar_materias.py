import re
import unicodedata


def normalizar(texto):
    sem_acento = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return " ".join(re.findall(r"[a-z0-9]+", sem_acento.lower()))


TEMAS = {
    "Abastecimento de água": r"abastecimento|poco|cisterna|agua|adutora",
    "Iluminação pública": r"iluminacao|luminaria|poste|lampada",
    "Saúde": r"saude|hospital|ambulancia|ubs|medico",
    "Educação": r"escola|educacao|creche|ensino",
    "Transporte": r"transporte|transito|onibus",
    "Infraestrutura": r"estrada|pavimentacao|asfalto|calcamento|ponte|drenagem|bueiro",
    "Agricultura": r"agricultura|agricultor|tratores?",
    "Assistência social": r"assistencia social|beneficio|cras",
    "Segurança": r"seguranca|policia|vigilancia",
    "Esporte e lazer": r"esporte|lazer|quadra|estadio",
    "Meio ambiente": r"meio ambiente|ambiental|residuos?|reciclagem|limpeza",
}

SERVICOS = {
    "Abastecimento de água": TEMAS["Abastecimento de água"],
    "Recuperação de estradas": r"estradas?|patrolamento|pi[cç]arramento|estrada vicinal",
    "Pavimentação": r"pavimentacao|asfalto|calcamento|paralelepipedos?",
    "Iluminação pública": TEMAS["Iluminação pública"],
    "Limpeza": r"limpeza|capina|coleta de lixo|poda",
    "Transporte escolar": r"transporte escolar|onibus escolar",
}


def contem(texto, padrao):
    return bool(re.search(rf"\b(?:{padrao})\b", texto))


def classificar(tipo, ementa):
    texto = normalizar(ementa)
    oficial = normalizar(tipo)
    tema = next((k for k, v in TEMAS.items() if contem(texto, v)), "Outros")
    servico = next((k for k, v in SERVICOS.items() if contem(texto, v)), tema)
    if contem(texto, r"titulo (?:de )?cidada[on]?(?:o)?|aplausos|pesar|honra ao merito|homenagem|medalha") or oficial == "mocao":
        categoria = "Homenagens"
    elif "projeto de" in oficial or oficial.startswith("emenda"):
        categoria = "Projetos legislativos"
    elif oficial.startswith(("requerimento", "indicacao")):
        if contem(texto, r"informacoes?|prestacao de contas|esclarecimentos?|fiscalizacao|copia (?:do|da|dos|das)"):
            categoria = "Pedidos de informação e fiscalização"
        else:
            categoria = "Pedidos de melhorias"
    else:
        categoria = "Outros"
    return categoria, tema, servico
