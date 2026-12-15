import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { dataBR, reais, useDados, useMetadata, type PeriodoOrcamento } from './dados'
import { Fonte, PageTitle, SectionTitle, Share, useFiltros } from './ui'

const rota = '/dinheiro-publico/orcamento'
const meses = ['fevereiro', 'abril', 'junho', 'agosto', 'outubro', 'dezembro']
const pct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const compacto = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const recorte = (p: PeriodoOrcamento) => `Janeiro a ${meses[p.bimestre - 1]} de ${p.ano}`

function Funcoes({ p, etapa, destaque = false }: { p: PeriodoOrcamento; etapa: 'liquidada' | 'empenhada' | 'dotacao'; destaque?: boolean }) {
  const total = p.despesa[etapa]
  const etapas = p.funcoes.filter(f => f[etapa] !== null).sort((a, b) => (b[etapa] ?? 0) - (a[etapa] ?? 0))
  const linhas = destaque ? etapas.slice(0, 4) : etapas
  return <ul className="orc-bars">{linhas.map(f => {
    const valor = f[etapa] ?? 0
    const proporcao = total > 0 ? valor / total : 0
    return <li key={f.nome}>
      <div><span>{f.nome}</span><strong>{destaque ? `R$ ${compacto.format(valor / 100_000_000)} mi` : reais(valor)} <small>· {total > 0 ? pct.format(proporcao) : 'sem base'}</small></strong></div>
      <span className="orc-track" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, proporcao * 100))}%` }} /></span>
      {!destaque && f.subfuncoes?.length > 0 && <details className="orc-subfuncoes"><summary>Detalhar {f.nome}</summary><dl>{f.subfuncoes.map(s => <div key={s.nome}><dt>{s.nome}</dt><dd>{s[etapa] === null ? 'Sem valor informado' : reais(s[etapa])}</dd></div>)}</dl></details>}
    </li>
  })}</ul>
}

export function DestaqueOrcamento() {
  const e = useDados('orcamento')
  const { dados: meta } = useMetadata()
  const [ano, setAno] = useState('')
  const periodos = e.dados?.orcamento.periodos ?? []
  const maisRecente = periodos[0]
  const anos = maisRecente ? [...new Set(periodos.map(p => p.ano))].filter(a => a >= maisRecente.ano - 5) : []
  const p = anos.includes(Number(ano)) ? periodos.find(p => String(p.ano) === ano) : maisRecente
  const detalhe = p ? `${rota}?ano=${p.ano}` : rota
  return <section className="orc-destaque" aria-labelledby="orc-destaque">
    <div className="orc-hero">
      <div className="orc-hero-top"><h2 id="orc-destaque">Quanto Paulistana arrecadou?</h2>
        {p && <label>Exercício<select value={p.ano} onChange={ev => setAno(ev.target.value)}>{anos.map(a => <option key={a}>{a}</option>)}</select></label>}
      </div>
      {p ? <>
        <strong className="orc-amount">{reais(p.receita.realizada)}</strong>
        <p>{recorte(p)} · {p.bimestre === 6 ? 'Exercício completo' : 'Receita acumulada no exercício'}</p>
        <div className="orc-hero-rule"><strong>{p.receita.previsao > 0 ? pct.format(p.receita.realizada / p.receita.previsao) : 'Sem previsão'}</strong><span> da previsão atualizada de {reais(p.receita.previsao)}</span></div>
        {p.receita.previsao > 0 && <span className="orc-track orc-progresso" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, p.receita.realizada / p.receita.previsao * 100))}%` }} /></span>}
        <p className="orc-pagas">Despesas pagas no período <strong>{reais(p.despesa.paga)}</strong></p>
        <div className="orc-links"><Fonte href={p.fontes.documento || p.fontes.balanco}>Fonte oficial</Fonte><Link className="text-link" to={detalhe}>Ver orçamento <ArrowUpRight /></Link><Link className="text-link" to="/metodologia#metodo-financeiro">Metodologia</Link></div>
        <p className="orc-atualizacao">Atualizado em {dataBR(meta?.orcamento?.publicado)}</p>
      </> : <p role="status">{e.erro ? 'Orçamento temporariamente indisponível.' : e.dados ? 'Sem orçamento validado.' : 'Carregando orçamento…'}</p>}
    </div>
    {p && <div className="orc-resumo"><h3>Onde o dinheiro público é utilizado?</h3><p>Maiores despesas liquidadas por função</p><Funcoes p={p} etapa="liquidada" destaque /><Link className="text-link" to={`${detalhe}#despesas`}>Todas as funções <ArrowUpRight /></Link></div>}
  </section>
}

export function OrcamentoPage() {
  const e = useDados('orcamento')
  const { dados: meta } = useMetadata()
  const f = useFiltros()
  const series = e.dados?.orcamento.periodos ?? []
  const anos = [...new Set(series.map(p => p.ano))]
  const ano = Number(f.valor('ano')) || anos[0]
  const exercicio = series.filter(p => p.ano === ano)
  const p = exercicio.find(p => String(p.bimestre) === f.valor('bimestre')) ?? exercicio[0]
  const comparavel = p && series.find(a => a.ano === p.ano - 1 && a.bimestre === p.bimestre)
  const diferenca = p && comparavel && comparavel.receita.realizada > 0 ? p.receita.realizada / comparavel.receita.realizada - 1 : null
  const filtroEtapa = f.valor('etapa')
  const etapa = filtroEtapa === 'dotacao' || filtroEtapa === 'empenhada' ? filtroEtapa : 'liquidada'
  const dca = e.dados?.orcamento.conferenciaDca
  return <div className="wrap page">
    <PageTitle title="Orçamento municipal" description="Acompanhe o que Paulistana arrecadou e como executou o orçamento." back={['/dinheiro-publico', 'Dinheiro público']} />
    {!e.dados ? <p className="notice" role="status">{e.erro ? <>Orçamento temporariamente indisponível. <button className="quiet" onClick={e.tentar}>Tentar novamente</button></> : 'Carregando orçamento…'}</p> : <>
      <div className="filters orc-filters">
        <label>Exercício<select value={ano ?? ''} onChange={ev => f.definir('ano', ev.target.value)}>{anos.map(a => <option key={a}>{a}</option>)}</select></label>
        {p && <label>Período acumulado<select value={p.bimestre} onChange={ev => f.definir('bimestre', ev.target.value)}>{exercicio.map(a => <option key={a.bimestre} value={a.bimestre}>Janeiro a {meses[a.bimestre - 1]}</option>)}</select></label>}
      </div>
      {!p ? <p className="notice" role="status">Sem dados validados neste exercício.</p> : <>
        <section className="detail-section"><SectionTitle title="Visão geral">{recorte(p)} · {p.bimestre === 6 ? 'Exercício encerrado' : 'Exercício parcial'} · SICONFI</SectionTitle>
          <dl className="facts orc-facts">{([
            ['Previsão inicial da receita', p.receita.inicial], ['Previsão atualizada da receita', p.receita.previsao],
            ['Receita realizada', p.receita.realizada], ['Dotação inicial', p.despesa.inicial], ['Dotação atualizada', p.despesa.dotacao],
            ['Despesa empenhada', p.despesa.empenhada], ['Despesa liquidada', p.despesa.liquidada],
            ['Despesa paga', p.despesa.paga],
          ] as const).map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>{reais(valor)}</dd></div>)}</dl>
          <p>Receitas e despesas consolidadas, excluídas as operações entre órgãos do próprio município. Valores do relatório publicado, com as deduções aplicadas na origem.</p>
          <div className="actions"><Fonte href={p.fontes.balanco}>SICONFI · Anexo 01</Fonte><Fonte href={p.fontes.documento}>TCE-PI · Balanço Orçamentário</Fonte></div>
          {p.divergencia && <p className="notice">O saldo publicado no SICONFI difere da edição do balanço conferida no TCE-PI. Os valores desta visão geral seguem o SICONFI.</p>}
          <p className="small-note">Versão publicada no Radar em {dataBR(meta?.orcamento?.publicado)}.</p>
        </section>
        <section className="detail-section"><SectionTitle title="De onde vem o dinheiro?">Principais grupos de receita realizada no período.</SectionTitle>
          <dl className="facts orc-facts">{p.origens.map(o => <div key={o.nome}><dt>{o.nome}</dt><dd>{o.valor === null ? 'Sem valor informado' : reais(o.valor)}</dd></div>)}</dl>
          {p.receita.intra !== null && <p>Receitas intraorçamentárias excluídas do total em destaque: {reais(p.receita.intra)}.</p>}
          {p.tributos && <details className="orc-subfuncoes"><summary>Ver impostos e transferências constitucionais</summary>
            <p>Valores realizados do Anexo 08, antes das deduções para o Fundeb. Este quadro já detalha itens dos grupos acima.</p>
            <dl>{p.tributos.valores.map(o => <div key={o.nome}><dt>{o.nome}</dt><dd>{reais(o.valor)}</dd></div>)}</dl>
            <Fonte href={p.tributos.fonte}>TCE-PI · Anexo 08</Fonte>
          </details>}
        </section>
        <section className="detail-section"><SectionTitle title="Recursos recebidos com destinação específica">Valores dos demonstrativos de educação e saúde. Os itens identificados como parte de um total já estão incluídos nele.</SectionTitle>
          {p.vinculadas.length > 0 && <ul className="plain-list">{p.vinculadas.map(v => <li key={v.nome}><span><strong>{v.nome}</strong><br />{v.area}{v.parteDe && ` · Parte do ${v.parteDe}`}</span><div><strong>{reais(v.valor)}</strong><br /><Fonte href={v.fonte}>Demonstrativo oficial</Fonte></div></li>)}</ul>}
          <p className="notice">{p.vinculadas.length ? 'Assistência social e outras áreas ainda sem série de receitas vinculadas validada neste período.' : 'Sem demonstrativos de receitas vinculadas validados para este período.'}</p>
        </section>
        <section className="detail-section" id="despesas"><SectionTitle title="Para onde vai o dinheiro público?">As barras mostram a participação de cada função no total da etapa selecionada. O Anexo 02 informa dotação, empenho e liquidação por função.</SectionTitle>
          <div className="filters orc-filters"><label>Etapa da despesa<select value={etapa} onChange={ev => f.definir('etapa', ev.target.value)}><option value="liquidada">Liquidada</option><option value="empenhada">Empenhada</option><option value="dotacao">Dotação atualizada</option></select></label></div>
          <Funcoes p={p} etapa={etapa} /><Fonte href={p.fontes.funcoes}>SICONFI · Anexo 02</Fonte>
          <p className="small-note">Empenhar é reservar recursos. Liquidar é conferir a entrega ou o direito do credor. Pagar é transferir o dinheiro.</p>
        </section>
        <section className="detail-section"><SectionTitle title="Evolução histórica">O comparativo anual usa o mesmo mês de encerramento do período, em valores nominais.</SectionTitle>
          {comparavel ? <dl className="facts orc-facts"><div><dt>{recorte(comparavel)}</dt><dd>{reais(comparavel.receita.realizada)}</dd></div><div><dt>{recorte(p)}</dt><dd>{reais(p.receita.realizada)}</dd></div><div><dt>Variação da receita</dt><dd>{diferenca === null ? 'Sem base' : pct.format(diferenca)}</dd></div></dl> : <p className="notice">Sem período equivalente validado no exercício anterior.</p>}
          <ul className="orc-bars" aria-label="Receitas acumuladas por bimestre">{[...exercicio].reverse().map(a => {
            const maximo = Math.max(1, ...exercicio.map(p => p.receita.realizada))
            return <li key={a.bimestre}><div><span>{recorte(a)}</span><strong>{reais(a.receita.realizada)}</strong></div>
              <span className="orc-track" aria-hidden="true"><span style={{ width: `${Math.max(0, a.receita.realizada / maximo * 100)}%` }} /></span></li>
          })}</ul>
          {dca && p.ano === dca.ano && p.bimestre === 6 && <p>Conferência anual na DCA: {reais(dca.receitaBruta)} de receita bruta, {reais(dca.deducoes)} de deduções e {reais(dca.receitaLiquida)} de receita líquida. <Fonte href={dca.fonte}>DCA · Anexo I-C</Fonte></p>}
        </section>
      </>}
    </>}
    <div className="actions"><Link className="text-link" to="/metodologia#metodo-financeiro">Fontes e metodologia</Link></div>
    <Share />
  </div>
}
