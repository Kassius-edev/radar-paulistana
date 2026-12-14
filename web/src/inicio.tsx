import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  atual, dataBR, hoje, noExercicio, normalizar, numeroBR, periodoFinanceiro, reais,
  sessaoNoMandato, temPresenca, useDados, useMetadata,
} from './dados'
import { BuscaTerritorial, Estado, Fonte, LinhaMateria, PessoaCard, Retrato, SectionTitle } from './ui'

const percentualPresenca = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })

function DestaqueFinanceiro() {
  const { dados, erro, tentar } = useDados('financeiro')
  const prefeito = dados?.financeiro.pessoas.find(p => p.cargo === 'Prefeito' && !p.fim)
  const hojeLocal = hoje()
  const salario = prefeito && dados?.financeiro.registros.find(r =>
    r.pessoa === prefeito.id && r.categoria === 'Subsídio legal' && noExercicio(r, hojeLocal.slice(0, 4))
    && (!r.vigenciaInicio || r.vigenciaInicio <= hojeLocal)
    && (!r.vigenciaFim || r.vigenciaFim >= hojeLocal))
  return <section className="finance-highlight" aria-labelledby="salario-prefeito">
    <div className="finance-heading">
      {prefeito && <div className="finance-portrait"><Retrato foto={prefeito.foto} nome={prefeito.nome} /></div>}
      <div>
        <h2 id="salario-prefeito">Salário mensal previsto do prefeito</h2>
        {prefeito && <p>{prefeito.nome}</p>}
      </div>
    </div>
    <div className="finance-figure">
      {salario ? <>
        <strong>{reais(salario.centavos)}</strong>
        <p>Subsídio do cargo para {periodoFinanceiro(salario)}</p>
        <p className="finance-coverage">Os pagamentos individuais ainda não foram confirmados.</p>
      </> : <p role="status" className="finance-coverage">
        {erro ? <>Dados financeiros indisponíveis. <button type="button" className="finance-retry" onClick={tentar}>Tentar novamente</button></>
          : dados ? 'Salário previsto sem registro no período atual.' : 'Carregando valor do salário…'}
      </p>}
      <div className="finance-links">
        <Fonte href={salario?.fonte}>Fonte oficial</Fonte>
        <Link className="text-link" to="/dinheiro-publico">Dinheiro público <ArrowUpRight /></Link>
      </div>
    </div>
  </section>
}

export function Inicio() {
  const estado = useDados('panorama', 'vereadores', 'legislaturas', 'autores', 'materias', 'sessoes')
  const { dados: meta } = useMetadata()
  const [ano, setAno] = useState('')
  if (!estado.dados) return <Estado {...estado} />
  const { panorama, vereadores, legislaturas, autores, materias, sessoes } = estado.dados
  const legislatura = legislaturas.find(l => l.id === panorama.atual)
  const inicioMandato = legislatura ? Number(legislatura.inicio.slice(0, 4)) : 0
  // O SAPL pode informar um fim além dos quatro exercícios do mandato municipal.
  const fimMandato = legislatura ? Math.min(Number(legislatura.fim.slice(0, 4)), inicioMandato + 3) : 0
  const anosDoMandato = Object.keys(panorama.anos)
    .filter(a => Number(a) >= inicioMandato && Number(a) <= fimMandato)
    .sort((a, b) => Number(b) - Number(a))
  const exercicio = anosDoMandato.includes(ano) ? ano : anosDoMandato[0]
  const dados = exercicio ? panorama.anos[exercicio] : null
  const pessoas = vereadores.filter(p => atual(p, panorama.atual))
  const materiasDoAno = materias.filter(m => String(m.ano) === exercicio)
  const sessoesDoAno = sessoes.filter(s => s.legislatura === panorama.atual && s.data.slice(0, 4) === exercicio)
  const indicadores = dados ? [
    ['Sessões realizadas', dados.sessoes, '/sessoes'],
    ['Requerimentos', dados.requerimentos, '/propostas?classe=requerimento'],
    ['Projetos de lei', dados.projetos, '/propostas?classe=lei'],
    ['Votações registradas', dados.votacoes, '/votacoes'],
  ] as const : []
  const lista = (url: string) => `${url}${url.includes('?') ? '&' : '?'}ano=${exercicio}`
  return <div className="wrap home">
    <header className="home-title"><h1>Radar Paulistana</h1></header>
    <DestaqueFinanceiro />
    <section className="section representatives" aria-label="Vereadores">
      <div className="panel-heading">
        <SectionTitle title="Vereadores" link="/vereadores" label="Todos os vereadores">
          Anos com dados do mandato vigente. A porcentagem compara as presenças registradas no SAPL com o total de sessões elegíveis.
        </SectionTitle>
        {exercicio && <label>Ano<select value={exercicio} onChange={e => setAno(e.target.value)}>
          {anosDoMandato.map(a => <option key={a}>{a}</option>)}
        </select></label>}
      </div>
      {!exercicio ? <p className="notice">Ainda não há dados para os anos do mandato vigente.</p>
        : pessoas.length ? <ul className="people-grid people-grid-summary">{pessoas.map(p => {
        const idsAutor = new Set(autores.filter(a => a.vereador === p.id).map(a => a.id))
        const propostas = materiasDoAno.filter(m => m.autores.some(id => idsAutor.has(id)))
        const sessoesElegiveis = sessoesDoAno.filter(s => sessaoNoMandato(s, p))
        const presencas = sessoesElegiveis.filter(s => temPresenca(s, p)).length
        const totalSessoes = sessoesElegiveis.length
        const temListas = sessoesElegiveis.some(s => s.abertura.length || s.ordem.length)
        const resumoPresencas = temListas
          ? `${numeroBR(presencas)} de ${numeroBR(totalSessoes)} ${totalSessoes === 1 ? 'sessão' : 'sessões'} (${percentualPresenca.format(presencas / totalSessoes)})`
          : totalSessoes ? `Sem registros em ${numeroBR(totalSessoes)} ${totalSessoes === 1 ? 'sessão' : 'sessões'}` : 'Sem sessões elegíveis'
        return <PessoaCard key={p.id} p={p} detalhe="Titular" indicadores={[
          { label: 'Presenças', valor: resumoPresencas },
          { label: 'Projetos', valor: propostas.filter(m => m.categoria === 'Projetos legislativos' && normalizar(m.tipo).startsWith('projeto ')).length },
          { label: 'Homenagens', valor: propostas.filter(m => m.categoria === 'Homenagens').length },
          { label: 'Pedidos de melhoria', valor: propostas.filter(m => m.categoria === 'Pedidos de melhorias').length },
        ]} />
      })}</ul> : <p className="notice">Não há titulares ativos identificados no cadastro atual.</p>}
      <div className="home-source"><span>Dados atualizados em {dataBR(meta?.legislativo?.publicado)}</span><Link to="/metodologia">Fontes e metodologia <ArrowUpRight /></Link></div>
    </section>
    {dados && <section className="section panorama">
      <SectionTitle title="Paulistana em números">Atividade legislativa registrada no SAPL em {exercicio}.</SectionTitle>
      <ul className="indicators">{indicadores.map(([label, n, url]) => <li key={label}><Link to={lista(url)}><strong>{numeroBR(n)}</strong><span>{label} <ArrowUpRight /></span></Link></li>)}</ul>
      <a className="text-link panorama-nota" href="https://sapl.paulistana.pi.leg.br/norma/pesquisar">{numeroBR(dados.normas)} {dados.normas === 1 ? 'norma cadastrada' : 'normas cadastradas'} no SAPL <ArrowUpRight /></a>
    </section>}
    <BuscaTerritorial inicial />
    <section className="section">
      <SectionTitle title="Atividade recente" link="/propostas" label="Todas as propostas">As últimas matérias por data de apresentação.</SectionTitle>
      <div className="records home-records">{panorama.recentes.map(m => <LinhaMateria key={m.id} m={m} autores={autores} />)}</div>
    </section>
  </div>
}
