import { useState } from 'react'
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { atual, dataBR, noExercicio, numeroBR, periodoFinanceiro, reais, useDados, useMetadata } from './dados'
import { BuscaTerritorial, Estado, Fonte, LinhaMateria, PessoaCard, Radar, Retrato, SectionTitle } from './ui'

function DestaqueFinanceiro() {
  const { dados } = useDados('financeiro')
  const [ano, setAno] = useState('')
  const prefeito = dados?.financeiro.pessoas.find(p => p.cargo === 'Prefeito' && !p.fim)
  if (!dados || !prefeito) return null
  const registros = dados.financeiro.registros.filter(r => r.pessoa === prefeito.id)
  const serie = registros.filter(r => r.categoria === 'Remuneração bruta paga' && noExercicio(r, ano))
    .sort((a,b) => (a.competencia || '').localeCompare(b.competencia || ''))
  const legal = registros.find(r => r.categoria === 'Subsídio legal' && noExercicio(r, ano))
  const anos = [...new Set(registros.flatMap(r => r.vigenciaInicio && r.vigenciaFim
    ? Array.from({length: Math.min(20, Number(r.vigenciaFim.slice(0,4)) - Number(r.vigenciaInicio.slice(0,4)) + 1)}, (_, i) => Number(r.vigenciaInicio?.slice(0,4)) + i)
    : [r.ano]))].sort().reverse()
  if (!anos.length) return null
  return <section className="finance-highlight" aria-labelledby="quanto-prefeito">
    <div className="finance-portrait"><Retrato foto={prefeito.foto} nome={prefeito.nome} /></div>
    <div className="finance-heading"><h2 id="quanto-prefeito">{serie.length ? 'Quanto o prefeito de Paulistana recebeu?' : 'Qual é o subsídio do prefeito de Paulistana?'}</h2><p>{prefeito.nome}</p>
      <label>Período<select value={ano} onChange={e => setAno(e.target.value)}><option value="">Mandato atual</option>{anos.map(a => <option key={a}>{a}</option>)}</select></label>
    </div>
    <div className="finance-figure">
      {serie.length ? <><strong>{reais(serie.reduce((total,r) => total + r.centavos,0))}</strong><p>Remuneração bruta documentada · {periodoFinanceiro(serie[0])} a {periodoFinanceiro(serie[serie.length - 1])}</p></>
        : legal ? <><strong>{reais(legal.centavos)}</strong><p>Subsídio mensal previsto · {periodoFinanceiro(legal)}</p><p className="finance-coverage">A série de pagamentos individuais ainda não foi confirmada.</p></>
        : <p className="finance-coverage">Nenhum valor individual disponível no recorte selecionado.</p>}
      <div className="finance-links"><Fonte href={(serie[serie.length - 1] || legal)?.fonte}>Ver fonte</Fonte><Link className="text-link" to="/dinheiro-publico">Consultar valores <ArrowUpRight /></Link></div>
    </div>
  </section>
}

export function Inicio() {
  const estado = useDados('panorama', 'vereadores', 'autores')
  const { dados: meta } = useMetadata()
  const [ano, setAno] = useState('')
  if (!estado.dados) return <Estado {...estado} />
  const { panorama, vereadores, autores } = estado.dados
  const exercicio = ano || panorama.principal
  const dados = panorama.anos[exercicio]
  const pessoas = vereadores.filter(p => atual(p, panorama.atual))
  const indicadores = [
    ['Sessões realizadas', dados.sessoes, '/sessoes'],
    ['Requerimentos', dados.requerimentos, '/propostas?classe=requerimento'],
    ['Projetos de lei', dados.projetos, '/propostas?classe=lei'],
    ['Votações registradas', dados.votacoes, '/votacoes'],
  ] as const
  const lista = (url: string) => `${url}${url.includes('?') ? '&' : '?'}ano=${exercicio}`
  return <div className="wrap home">
    <section className="hero">
      <div className="hero-copy">
        <div className="local"><MapPin /> Paulistana, Piauí</div>
        <h1>O poder público.<br /><em>De perto.</em></h1>
        <p>Acompanhe quem representa você, o que está sendo proposto para Paulistana e como os recursos públicos são utilizados.</p>
        <div className="hero-actions"><Link to="/vereadores" className="button">Conheça seus vereadores <ArrowRight /></Link>
          <Link to="/comunidade" className="text-link">Buscar na minha comunidade <ArrowUpRight /></Link></div>
      </div>
      <aside className="hero-data" aria-label="Matérias no período selecionado">
        <Radar className="hero-radar" />
        <span className="hero-year">Câmara Municipal <span>{exercicio}</span></span>
        <strong>{numeroBR(dados.materias)}</strong>
        <h2>Matérias registradas</h2>
        <p>Propostas, requerimentos e outros documentos acompanhados pelo Radar.</p>
        <Link to={lista('/propostas')} className="text-link">Consultar matérias <ArrowUpRight /></Link>
      </aside>
    </section>
    <div className="home-source"><span><CalendarDays /> Dados atualizados em {dataBR(meta?.legislativo?.publicado)}</span><Link to="/metodologia">Fontes e metodologia <ArrowUpRight /></Link></div>
    <section className="section panorama">
      <div className="panel-heading"><SectionTitle title="Paulistana em números">Atividade legislativa registrada no SAPL.</SectionTitle>
        <label>Exercício<select value={exercicio} onChange={e => setAno(e.target.value)}>{Object.keys(panorama.anos).sort((a, b) => +b - +a).map(a => <option key={a}>{a}</option>)}</select></label>
      </div>
      <ul className="indicators">{indicadores.map(([label, n, url]) => <li key={label}><Link to={lista(url)}><strong>{numeroBR(n)}</strong><span>{label} <ArrowUpRight /></span></Link></li>)}</ul>
      <a className="text-link panorama-nota" href="https://sapl.paulistana.pi.leg.br/norma/pesquisar">{numeroBR(dados.normas)} {dados.normas === 1 ? 'norma cadastrada' : 'normas cadastradas'} no SAPL <ArrowUpRight /></a>
    </section>
    <DestaqueFinanceiro />
    <section className="section representatives" aria-label="Quem representa você">
      <SectionTitle title="Quem representa você" link="/vereadores" label="Todos os vereadores">Titulares ativos em ordem alfabética. A contagem usa as autorias identificadas em {exercicio}.</SectionTitle>
      {pessoas.length ? <ul className="people-grid">{pessoas.map(p => <PessoaCard key={p.id} p={p} detalhe="Titular" atividade={panorama.atividade?.[exercicio]?.[p.id] ?? 0} />)}</ul> : <p className="notice">Não há titulares ativos identificados no cadastro atual.</p>}
    </section>
    <BuscaTerritorial inicial />
    <section className="section">
      <SectionTitle title="Atividade recente" link="/propostas" label="Todas as propostas">As últimas matérias por data de apresentação.</SectionTitle>
      <div className="records home-records">{panorama.recentes.map(m => <LinhaMateria key={m.id} m={m} autores={autores} />)}</div>
    </section>
  </div>
}
