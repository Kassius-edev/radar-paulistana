import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import URLError

from coleta import atualizar
from coleta.coletar_sapl import paginas
from coleta.infra import PUBLICO, ler
from coleta.identificar_localidades import identificar
from coleta.processar_financeiro import processar as processar_financeiro
from coleta.processar_legislativo import modalidade
from coleta.validar_dados import texto_publico, validar_privacidade


def resposta(pagina, ids, total=3, prox=None):
    return (json.dumps({
        "pagination": {"page": pagina, "total_entries": total, "next_page": prox, "total_pages": 2 if total else 0},
        "results": [{"id": id_} for id_ in ids],
    }).encode(), "application/json")


class Paginacao(unittest.TestCase):
    def test_coleta_todas_paginas(self):
        exibidas = iter([resposta(1, [1, 2], prox=2), resposta(2, [3])])
        self.assertEqual(paginas(lambda _: next(exibidas), "https://example.org/api/"), [{"id": 1}, {"id": 2}, {"id": 3}])

    def test_api_indisponivel(self):
        def falha(_):
            raise URLError("indisponível")
        with self.assertRaises(URLError):
            paginas(falha, "https://example.org/api/")

    def test_pagina_incompleta(self):
        exibidas = iter([resposta(1, [1, 2], prox=2), resposta(2, [])])
        with self.assertRaisesRegex(ValueError, "incompleta"):
            paginas(lambda _: next(exibidas), "https://example.org/api/")

    def test_id_repetido(self):
        exibidas = iter([resposta(1, [1, 2], prox=2), resposta(2, [2])])
        with self.assertRaisesRegex(ValueError, "duplicado"):
            paginas(lambda _: next(exibidas), "https://example.org/api/")

    def test_zero_confirmado(self):
        self.assertEqual(paginas(lambda _: resposta(1, [], total=0), "https://example.org/api/"), [])


class Publicacao(unittest.TestCase):
    def test_publicacao_sem_mudanca_preserva_data(self):
        with tempfile.TemporaryDirectory() as pasta, patch.object(atualizar, "PUBLICO", Path(pasta)):
            meta = {"schema": 1}
            self.assertTrue(atualizar.publicar(meta, "legislativo", {"sessoes": []}, {"sessoes": 0}, "2026-05-01"))
            self.assertFalse(atualizar.publicar(meta, "legislativo", {"sessoes": []}, {"sessoes": 0}, "2026-05-02"))
            self.assertEqual(meta["legislativo"]["publicado"], "2026-05-01")

    def test_falha_antes_do_indice_preserva_versao(self):
        with tempfile.TemporaryDirectory() as pasta, patch.object(atualizar, "PUBLICO", Path(pasta)):
            meta = {"schema": 1}
            atualizar.publicar(meta, "legislativo", {"sessoes": [1]}, {"sessoes": 1}, "2026-05-01")
            indice = Path(pasta) / "metadata.json"
            anterior = indice.read_bytes()
            with patch.object(atualizar, "atomico", side_effect=OSError("falha de disco")):
                with self.assertRaises(OSError):
                    atualizar.publicar(meta, "legislativo", {"sessoes": [2]}, {"sessoes": 1}, "2026-05-02")
            self.assertEqual(indice.read_bytes(), anterior)

    def test_falha_do_indice_nao_vaza_em_outra_fonte(self):
        with tempfile.TemporaryDirectory() as pasta, patch.object(atualizar, "PUBLICO", Path(pasta)):
            meta = {"schema": 1}
            atualizar.publicar(meta, "legislativo", {"sessoes": [1]}, {"sessoes": 1}, "2026-05-01")
            anterior = meta["legislativo"].copy()
            original = atualizar.atomico

            def falhar_so_no_indice(path, data):
                if path.name == "metadata.json":
                    raise OSError("índice indisponível")
                return original(path, data)

            with patch.object(atualizar, "atomico", side_effect=falhar_so_no_indice):
                with self.assertRaises(OSError):
                    atualizar.publicar(meta, "legislativo", {"sessoes": [2]}, {"sessoes": 1}, "2026-05-02")
            atualizar.publicar(meta, "financeiro", {"financeiro": []}, {"registros": 0}, "2026-05-02")
            self.assertEqual(ler(Path(pasta) / "metadata.json")["legislativo"], anterior)

    def test_snapshot_publicado_sem_dados_privados(self):
        meta = ler(PUBLICO / "metadata.json")
        for secao in ("legislativo", "financeiro"):
            for arquivo in meta[secao]["arquivos"].values():
                validar_privacidade(ler(PUBLICO / arquivo))

    def test_texto_com_identificador(self):
        self.assertEqual(texto_publico("CPF 123.456.789-00"), "[dado pessoal suprimido]")
        with self.assertRaises(ValueError):
            validar_privacidade({"cpf": None})

    def test_coautorias_integras_sem_duplicar_materia(self):
        meta = ler(PUBLICO / "metadata.json")["legislativo"]["arquivos"]
        materias = ler(PUBLICO / meta["materias"])
        autores = {a["id"] for a in ler(PUBLICO / meta["autores"])}
        ids = {m["id"] for m in materias}
        self.assertEqual(len(ids), len(materias))
        coletivas = [m for m in materias if len(m["autores"]) > 1]
        self.assertTrue(coletivas)
        for m in coletivas:
            self.assertEqual(len(set(m["autores"])), len(m["autores"]))
            self.assertTrue(set(m["autores"]) <= autores)

    def test_listas_de_presenca_vazias_permanecem_vazias(self):
        meta = ler(PUBLICO / "metadata.json")["legislativo"]["arquivos"]
        sessoes = ler(PUBLICO / meta["sessoes"])
        self.assertTrue(any(s["realizada"] and s["abertura"] and not s["ordem"] for s in sessoes))
        self.assertTrue(all(isinstance(s["abertura"], list) and isinstance(s["ordem"], list) for s in sessoes))

    def test_localidade_com_acentos_e_abreviacao(self):
        local = {"nome": "Rua Agamenon Magalhães", "variantes": ["R. Agamenon Magalhães"]}
        self.assertEqual(identificar("Pavimentação na R. AGAMENON MAGALHAES", [local]), [local["nome"]])


class Financeiro(unittest.TestCase):
    fonte = "https://paulistana.pi.gov.br/documento"

    def pessoa(self, id_, inicio, fim):
        return {"id": id_, "inicio": inicio, "fim": fim, "fonte": self.fonte}

    def registro(self, id_, pessoa, competencia, categoria, centavos):
        return {"id": id_, "pessoa": pessoa, "competencia": competencia, "ano": 2026, "categoria": categoria,
                "centavos": centavos, "fonte": self.fonte}

    def test_remuneracao_ausente_e_zero_diferem(self):
        pessoa = self.pessoa("p", "2026-01-01", None)
        campos = {"pessoas": [pessoa], "registros": []}
        self.assertEqual(processar_financeiro(campos)["cobertura"]["remuneracao"], "nao_coletado")
        campos["registros"] = [self.registro("a", "p", "2026-01", "Remuneração bruta paga", 0)]
        self.assertEqual(processar_financeiro(campos)["cobertura"]["remuneracao"], "disponivel")

    def test_mudanca_de_subsidio_preserva_valores_por_competencia(self):
        campos = {"pessoas": [self.pessoa("p", "2026-01-01", None)], "registros": [
            self.registro("a", "p", "2026-01", "Subsídio legal", 100_000),
            self.registro("b", "p", "2026-02", "Subsídio legal", 140_000),
        ]}
        self.assertEqual([r["centavos"] for r in processar_financeiro(campos)["registros"]], [100_000, 140_000])

    def test_mudanca_de_ocupante_exige_competencia_compativel(self):
        campos = {"pessoas": [self.pessoa("a", "2026-01-01", "2026-02-28"), self.pessoa("b", "2026-03-01", None)],
                  "registros": [self.registro("a-marco", "a", "2026-03", "Remuneração bruta paga", 100_000)]}
        with self.assertRaisesRegex(ValueError, "fora do período"):
            processar_financeiro(campos)

    def test_modalidade_simbolica_e_distinta_da_nominal(self):
        self.assertEqual(modalidade(1), "Simbólica")
        self.assertEqual(modalidade(2), "Nominal")
        self.assertIsNone(modalidade(None))
