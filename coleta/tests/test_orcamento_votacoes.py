import json
import unittest
from collections import Counter
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import Mock, patch

from coleta.analisar_votacoes import classificar_votacao, origem_materia, produzir_analise, situacao_projeto, tipo_fiscalizacao, voto_documentado
from coleta.atualizar import executar
from coleta.coletar_orcamento import IBGE, centavos, download, normalizar
from coleta.infra import PUBLICO, ler


def votacao(placar, votos, **alteracoes):
    return {
        "id": 1, "data": "2026-02-01", "sessao": None, "materia": 7,
        "resultado": "Aprovado", "modalidade": "Nominal", "placar": placar,
        "votos": list(enumerate(votos, start=1)), **alteracoes,
    }


def linhas_orcamento(receita=120):
    linhas = []

    def linha(anexo, codigo, coluna, valor, conta=""):
        linhas.append(dict(anexo=f"RREO-Anexo {anexo}", cod_conta=codigo, coluna=coluna, valor=valor, conta=conta,
                           exercicio=2026, periodo=5, cod_ibge=IBGE, demonstrativo="RREO"))

    for coluna, valor in (("PREVISÃO INICIAL", 130), ("PREVISÃO ATUALIZADA (a)", 150), ("Até o Bimestre (c)", receita)):
        linha("01", "ReceitasExcetoIntraOrcamentarias", coluna, valor)
    linha("01", "ReceitasIntraOrcamentariasTotal", "Até o Bimestre (c)", 20)
    linha("01", "SubtotalDasReceitas", "Até o Bimestre (c)", receita + 20)
    linha("01", "ReceitaTributaria", "Até o Bimestre (c)", 10)
    linha("01", "Impostos", "Até o Bimestre (c)", 8)
    for coluna, valor in (("DOTAÇÃO INICIAL (d)", 150), ("DOTAÇÃO ATUALIZADA (e)", 150),
                          ("DESPESAS EMPENHADAS ATÉ O BIMESTRE (f)", 130), ("DESPESAS LIQUIDADAS ATÉ O BIMESTRE (h)", 100),
                          ("DESPESAS PAGAS ATÉ O BIMESTRE (j)", 75)):
        linha("01", "DespesasExcetoIntraOrcamentarias", coluna, valor)
    for coluna, valor in (("DOTAÇÃO INICIAL", 150), ("DOTAÇÃO ATUALIZADA (a)", 150),
                          ("DESPESAS EMPENHADAS ATÉ O BIMESTRE (b)", 130), ("DESPESAS LIQUIDADAS ATÉ O BIMESTRE (d)", 100)):
        for conta in ("Educação", "Ensino Fundamental"):
            linha("02", "RREO2TotalDespesas", coluna, valor, conta)
    return linhas


class TestAnaliseVotos(unittest.TestCase):
    def test_classes(self):
        for classe, registro in (
            ("favoravel", votacao([2, 0, 0], ["Sim", "Sim"])),
            ("contraria", votacao([0, 2, 0], ["Não", "Não"], resultado="Reprovado")),
            ("divergente", votacao([1, 1, 0], ["Sim", "Não"])),
            ("abstencao", votacao([1, 0, 1], ["Sim", "Abstenção"])),
            ("insuficiente", votacao([2, 0, 0], ["Sim"])),
            ("insuficiente", votacao([None, 0, 0], ["Sim"])),
            ("insuficiente", votacao([1, 1, 0], ["Sim", "Não"], resultado="Aprovada por unanimidade")),
            ("insuficiente", votacao([0, 0, 0], [], modalidade="Simbólica")),
            ("favoravel", votacao([0, 0, 0], [], modalidade="Simbólica", resultado="Aprovada por unanimidade")),
            ("sem-votacao", votacao([0, 0, 0], [], modalidade="Leitura", resultado="Matéria não votada")),
        ):
            with self.subTest(registro=registro):
                self.assertEqual(classificar_votacao(registro)[0], classe)
        self.assertEqual(classificar_votacao(votacao([1, 0, 0], ["Sim"]), True)[0], "insuficiente")

    def test_motivos_individuais_exigem_evidencia(self):
        self.assertEqual(voto_documentado(), "Sem voto registrado")
        self.assertEqual(voto_documentado(ausencia=True), "Ausência documentada")
        self.assertEqual(voto_documentado(presidencia=True), "Presidência — sem voto regimental")
        self.assertEqual(voto_documentado(impedimento=True), "Impedido")
        self.assertEqual(voto_documentado("Não", presidencia=True), "Não")

    def test_turnos_contados_como_eventos_distintos(self):
        votos = [votacao([1, 0, 0], ["Sim"], turno=1), votacao([1, 1, 0], ["Sim", "Não"], id=2, turno=2)]
        resultado = produzir_analise([], [], votos, [])
        self.assertEqual(resultado["anos"]["2026"], Counter({"favoravel": 1, "divergente": 1}))
        self.assertEqual({v["materia"] for v in votos}, {7})

    def test_origem_status_e_fiscalizacao(self):
        autores = {1: {"nome": "Prefeitura Municipal de Paulistana - PI", "vereador": None},
                   2: {"nome": "Comissão de Finanças", "vereador": None},
                   3: {"nome": "Nome do parlamentar", "vereador": 2}}
        self.assertEqual(origem_materia({"autores": []}, autores), "Autoria não identificada")
        self.assertEqual(origem_materia({"autores": [2]}, autores), "Comissões")
        self.assertEqual(origem_materia({"autores": [1, 3]}, autores), "Coautoria entre origens")
        self.assertEqual(situacao_projeto({"status": None, "normas": []}), "Sem situação conclusiva")
        self.assertEqual(situacao_projeto({"status": "Proposição aprovada com emendas", "normas": []}), "Aprovado com alterações")
        self.assertEqual(tipo_fiscalizacao({"tipo": "Requerimento", "ementa": "Solicita à Prefeitura cópia de contratos"}), "Pedido de documentos")
        self.assertIsNone(tipo_fiscalizacao({"tipo": "Requerimento", "ementa": "Solicita ao prefeito a contratação de trabalhadores"}))


class TestOrcamento(unittest.TestCase):
    def test_valores_acumulados_com_detalhes_sem_dupla_contagem(self):
        p = normalizar(linhas_orcamento(), 2026, 5, "RREO",
                       {"receitaConferida": 12000, "vinculadas": [{"nome": "Fundeb", "valor": 500}]})
        self.assertEqual(p["fim"], "2026-10-31")
        self.assertEqual(p["receita"]["realizada"], 12000)
        self.assertEqual(p["receita"]["intra"], 2000)
        self.assertEqual(sum(r["valor"] or 0 for r in p["origens"]), 12000)
        self.assertEqual([p["despesa"][k] for k in ("empenhada", "liquidada", "paga")], [13000, 10000, 7500])
        self.assertEqual(p["funcoes"][0]["subfuncoes"][0]["nome"], "Ensino Fundamental")
        self.assertNotIn("paga", p["funcoes"][0])
        self.assertEqual(p["vinculadas"][0]["valor"], 500)

    def test_retificacao_divergencia_e_ausencias(self):
        doc = {"receitaConferida": 12000, "vinculadas": [{"nome": "Fundeb", "valor": 500}]}
        retificado = normalizar(linhas_orcamento(121), 2026, 5, "RREO", doc)
        self.assertEqual(retificado["receita"]["realizada"], 12100)
        self.assertTrue(retificado["divergencia"])
        self.assertEqual(retificado["vinculadas"], [])
        with self.assertRaises(ValueError):
            normalizar(linhas_orcamento()[1:], 2026, 5, "RREO", {})
        with self.assertRaises(ValueError):
            normalizar(linhas_orcamento(), 2025, 5, "RREO", {})
        with self.assertRaises(ValueError):
            centavos("0.011")

    def test_dca_e_comparacao_sem_somar_bimestres(self):
        meta = ler(PUBLICO / "metadata.json")
        orcamento = ler(PUBLICO / meta["orcamento"]["arquivos"]["orcamento"])
        dca = orcamento["conferenciaDca"]
        anual = next(p for p in orcamento["periodos"] if (p["ano"], p["bimestre"]) == (2025, 6))
        self.assertEqual(anual["receita"]["realizada"], dca["receitaBruta"] - dca["deducoes"])
        chaves = [(p["ano"], p["bimestre"]) for p in orcamento["periodos"]]
        self.assertEqual(chaves, sorted(set(chaves), reverse=True))
        self.assertTrue({(2025, 5), (2026, 5)} <= set(chaves))
        self.assertTrue({(ano, 6) for ano in range(2021, 2026)} <= set(chaves))
        self.assertEqual(date.fromisoformat(anual["fim"]), date(2025, 12, 31))

    def test_paginacao_ignora_link_de_outro_host(self):
        http = Mock()
        http.baixar.side_effect = [
            (json.dumps({"items": [1], "hasMore": True, "links": [{"href": "https://host-interno.invalid"}]}).encode(), ""),
            (json.dumps({"items": [2], "hasMore": False}).encode(), ""),
        ]
        self.assertEqual(download(http, "https://oficial.invalid/?a=b"), [1, 2])
        self.assertEqual(http.baixar.call_args.args[0], "https://oficial.invalid/?a=b&offset=1")

    def test_falha_preserva_snapshot_valido(self):
        with TemporaryDirectory() as diretorio:
            raiz = Path(diretorio)
            indice = raiz / "metadata.json"
            original = '{"schema":1,"orcamento":{"arquivos":{"orcamento":"orcamento-teste.json"}}}'
            indice.write_text(original, encoding="utf-8")
            (raiz / "orcamento-teste.json").write_text('{"periodos":[]}', encoding="utf-8")
            with (
                patch("coleta.atualizar.PUBLICO", raiz),
                patch("coleta.atualizar.ROOT", raiz),
                patch("coleta.atualizar.coletar_orcamento.coletar", side_effect=OSError("SICONFI indisponível")),
                self.assertLogs(level="ERROR"),
            ):
                self.assertEqual(executar(SimpleNamespace(fonte="orcamento", local=False)), 1)
            self.assertEqual(indice.read_text(encoding="utf-8"), original)
