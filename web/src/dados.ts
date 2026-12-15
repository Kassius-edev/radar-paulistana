import { useEffect, useState } from 'react'

export const repositorio = 'https://github.com/Kassius-edev/radar-paulistana'
export const sapl = 'https://sapl.paulistana.pi.leg.br/'
export const prefeitura = 'https://paulistana.pi.gov.br/'
export const financeiroOficial = `${prefeitura}sagres/pi`
export const camaraFinanceiro = 'https://gestaofiscal.org/paulistana/transparencia'

type Fonte = string | null
export type Mandato = {
  id: number; legislatura: number; titular: boolean; inicio: string | null; fim: string | null; afastamentoInformado: boolean
}
export type Vereador = {
  id: number; slug: string; nome: string; completo: string; ativo: boolean; fonte: Fonte; fotoFonte: Fonte; foto: Fonte;
  alterado: string | null; mandatos: Mandato[]; partidos: { sigla: string; inicio: string | null; fim: string | null }[];
  mesa: { cargo: string; composicao: number }[]
}
export type Legislatura = { id: number; numero: number; inicio: string; fim: string; fonte: Fonte }
export type Autor = { id: number; nome: string; vereador: number | null }
export type Materia = {
  id: number; numero: number; ano: number; tipo: string; data: string | null; ementa: string;
  autores: number[]; status: string | null; fonte: Fonte; documento: Fonte; normas: number[];
  categoria: string; tema: string; servico: string; locais: string[]; revisado: boolean;
  tramitacao: { id: number; data: string | null; status: string | null; texto: string }[]
}
export type Votacao = {
  id: number; materia: number | null; sessao: number | null; data: string | null; resultado: string | null;
  modalidade: string | null; placar: [number | null, number | null, number | null]; votos: [number, string][]; fonte: Fonte
  turno?: number | null
}
export type Sessao = {
  id: number; numero: number; data: string; tipo: string; legislatura: number; realizada: boolean; finalizada: boolean;
  fonte: Fonte; video: Fonte; audio: Fonte; ata: Fonte; pauta: Fonte; abertura: number[]; ordem: number[];
  presidencia?: number[]
  itens: { id: number; numero: number; materia: number; parte: string; modalidade: string | null }[]
}
export type Local = { nome: string; tipo: string; variantes: string[]; fonte: string }
export type Recorrente = { local: string; servico: string; materias: number[] }
export type Ocupante = { id: string; nome: string; cargo: string; inicio: Fonte; fim: Fonte; fonte: string; foto: Fonte }
export type RegistroFinanceiro = {
  id: string; ano: number; competencia: string | null; categoria: string; entidade: string;
  pessoa: string | null; centavos: number; fonte: string; documento: string
  dataPagamento?: string; vigenciaInicio?: string; vigenciaFim?: string
}
export type Financeiro = {
  pessoas: Ocupante[]; registros: RegistroFinanceiro[]; cobertura: { remuneracao: string; orcamento: string }
}
export type Indicador = Record<'materias' | 'sessoes' | 'votacoes' | 'requerimentos' | 'projetos' | 'normas', number>
export type Panorama = { atual: number; principal: string; anos: Record<string, Indicador>; recentes: Materia[]; atividade: Record<string, Record<string, number>> }
export type Norma = { id: number; numero: number; ano: number; data: string; ementa: string; fonte: Fonte; documento: Fonte }
export type Comissao = { id: number; nome: string; ativa: boolean; fonte: Fonte }
export type Grupo = {
  arquivos: Record<string, string>; contagens: Record<string, number>; coleta: string; publicado: string; fonte: string;
  status: string; periodo?: Record<string, [string, string] | null>
}
export type ClasseVoto = 'favoravel' | 'contraria' | 'divergente' | 'abstencao' | 'sem-votacao' | 'insuficiente'
export type Analise = {
  eventos: Record<string, { classe: ClasseVoto; motivo: Fonte; legislatura: number | null }>
  origens: Record<string, string>; projetosExecutivo: Record<string, string>; instrumentos: Record<string, string>
  anos: Record<string, Partial<Record<ClasseVoto, number>>>
}
type EtapasFuncao = { nome: string; dotacao: number | null; empenhada: number | null; liquidada: number | null }
export type PeriodoOrcamento = {
  ano: number; bimestre: number; inicio: string; fim: string; demonstrativo: string; divergencia: boolean
  receita: { inicial: number; previsao: number; realizada: number; intra: number | null }
  despesa: { inicial: number; dotacao: number; empenhada: number; liquidada: number; paga: number }
  funcoes: (EtapasFuncao & { subfuncoes: EtapasFuncao[] })[]
  origens: { nome: string; valor: number | null }[]
  tributos?: { fonte: string; valores: { nome: string; valor: number }[] }
  vinculadas: { nome: string; area: string; valor: number; fonte: string; parteDe?: string }[]
  fontes: { balanco: string; funcoes: string; documento: Fonte }
}
export type Orcamento = {
  periodos: PeriodoOrcamento[]
  conferenciaDca?: { ano: number; receitaBruta: number; deducoes: number; receitaLiquida: number; fonte: string }
}
export type Metadata = { schema: number; legislativo?: Grupo; financeiro?: Grupo; orcamento?: Grupo }
type Dados = {
  panorama: Panorama; vereadores: Vereador[]; legislaturas: Legislatura[]; autores: Autor[];
  materias: Materia[]; sessoes: Sessao[]; votacoes: Votacao[]; normas: Norma[];
  localidades: Local[]; recorrentes: Recorrente[]; comissoes: Comissao[]; financeiro: Financeiro
  analise: Analise; orcamento: Orcamento
}
export type Chave = keyof Dados
const requisicoes = new Map<string, Promise<unknown>>()

function ler<T>(arquivo: string): Promise<T> {
  if (!requisicoes.has(arquivo)) {
    const request = fetch(`/dados/${arquivo}`).then(async r => {
      if (!r.ok) throw Error(`HTTP ${r.status}`)
      return r.json()
    }).catch(e => {
      requisicoes.delete(arquivo)
      throw e
    })
    requisicoes.set(arquivo, request)
  }
  return requisicoes.get(arquivo) as Promise<T>
}

function useRequisicao<T>(carregar: () => Promise<T>, chave: string) {
  const [estado, setEstado] = useState<{ dados?: T; erro?: boolean }>({})
  const [tentativa, setTentativa] = useState(0)
  useEffect(() => {
    let ativa = true
    carregar().then(dados => { if (ativa) setEstado({ dados }) }, () => { if (ativa) setEstado({ erro: true }) })
    return () => { ativa = false }
    // A identidade da consulta é dada pelas chaves dos arquivos.
  }, [chave, tentativa])
  return { ...estado, tentar: () => { setEstado({}); setTentativa(i => i + 1) } }
}

export function useMetadata() {
  return useRequisicao(() => ler<Metadata>('metadata.json'), 'metadata')
}

type Execucao = { run_started_at: string; updated_at: string; conclusion: string | null }
export function useUltimaVerificacao() {
  return useRequisicao(async () => {
    const r = await fetch('https://api.github.com/repos/Kassius-edev/radar-paulistana/actions/workflows/atualizar-dados.yml/runs?per_page=1&status=completed', { signal: AbortSignal.timeout(5000) })
    if (!r.ok) throw Error(`HTTP ${r.status}`)
    const corpo: { workflow_runs: Execucao[] } = await r.json()
    return corpo.workflow_runs[0] ?? null
  }, 'ultima-verificacao')
}
export function useHistoricoAtualizacao() {
  return useRequisicao(async () => {
    const endereco = 'https://api.github.com/repos/Kassius-edev/radar-paulistana/actions/workflows/atualizar-dados.yml/runs?per_page=1'
    async function consultar(consulta: string): Promise<Execucao | null> {
      const r = await fetch(consulta, { signal: AbortSignal.timeout(5000) })
      if (r.status === 404) return null
      if (!r.ok) throw Error(`HTTP ${r.status}`)
      const corpo: { workflow_runs: Execucao[] } = await r.json()
      return corpo.workflow_runs[0] || null
    }
    const [tentativa, sucesso] = await Promise.all([consultar(endereco), consultar(`${endereco}&status=success`)])
    return { tentativa, sucesso }
  }, 'historico-actions')
}

export function useDados<K extends Chave>(...chaves: K[]) {
  return useRequisicao(async () => {
    const indice = await ler<Metadata>('metadata.json')
    if (indice.schema !== 1) throw Error('Formato de dados incompatível')
    const entradas = await Promise.all(chaves.map(async chave => {
      const grupo = chave === 'financeiro' ? indice.financeiro : chave === 'orcamento' ? indice.orcamento : indice.legislativo
      const arquivo = grupo?.arquivos[chave]
      if (!arquivo) throw Error('Conjunto de dados indisponível')
      return [chave, await ler(arquivo)] as const
    }))
    return Object.fromEntries(entradas) as Pick<Dados, K>
  }, chaves.join(','))
}

const dataFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: 'America/Fortaleza' })
const numeroFormat = new Intl.NumberFormat('pt-BR')
const moedaFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const dataBR = (data?: string | null) => data ? dataFormat.format(new Date(data.length > 10 ? data : `${data}T12:00:00Z`)) : 'Data não informada'
export const numeroBR = (numero: number) => numeroFormat.format(numero)
export const reais = (centavos: number) => moedaFormat.format(centavos / 100)
export const periodoFinanceiro = (r: RegistroFinanceiro) => r.vigenciaInicio && r.vigenciaFim
  ? `${r.vigenciaInicio.slice(0,4)}–${r.vigenciaFim.slice(0,4)}` : r.competencia?.split('-').reverse().join('/') || String(r.ano)
export const noExercicio = (r: RegistroFinanceiro, ano: string) => !ano || (r.vigenciaInicio && r.vigenciaFim
  ? r.vigenciaInicio.slice(0, 4) <= ano && r.vigenciaFim.slice(0, 4) >= ano : String(r.ano) === ano)
export const ordenar = (a: string, b: string) => a.localeCompare(b, 'pt-BR')
export const nomeProprio = (nome: string) => nome === nome.toLocaleUpperCase('pt-BR')
  ? nome.toLocaleLowerCase('pt-BR').replace(/\p{L}+/gu, (p, i) => i && ['de','da','do','dos','das','e'].includes(p) ? p : p[0].toLocaleUpperCase('pt-BR') + p.slice(1))
  : nome
export const normalizar = (valor: string) => valor.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/[^a-z0-9]+/g, ' ').trim().replace(/\bav\b/g, 'avenida').replace(/\br\b/g, 'rua').replace(/\bpov\b/g, 'povoado')
export const combina = (busca: string, alvo: string) => normalizar(busca).split(' ').every(p => normalizar(alvo).includes(p))
export const tituloMateria = (m: Materia) => `${m.tipo} nº ${m.numero}/${m.ano}`
export const tituloSessao = (s: Sessao) => `${s.numero}ª ${s.tipo}`
export const partidoEm = (p: Vereador, dia: string) => p.partidos.find(f => (!f.inicio || f.inicio <= dia) && (!f.fim || f.fim >= dia))?.sigla
export const hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' })
export const atual = (p: Vereador, legislatura: number) => p.ativo && p.mandatos.some(m => m.legislatura === legislatura && m.titular && !m.afastamentoInformado && (!m.inicio || m.inicio <= hoje()) && (!m.fim || m.fim >= hoje()))
export const situacao = (m?: Mandato) => m ? m.afastamentoInformado ? 'Afastamento informado' : m.titular ? 'Titular' : 'Suplente' : 'Sem mandato informado'
export const sessaoNoMandato = (s: Sessao, p: Vereador) => s.realizada && p.mandatos.some(m =>
  m.legislatura === s.legislatura && m.titular && !m.afastamentoInformado && !!m.inicio && s.data >= m.inicio && (!m.fim || s.data <= m.fim))
export const temPresenca = (s: Sessao, p: Vereador) => s.abertura.includes(p.id) || s.ordem.includes(p.id)
