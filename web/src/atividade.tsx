import { Link, useLocation, useParams } from 'react-router-dom'
import { CamaraPrefeitura, classesVoto, MatrizVotos, PanoramaVotos } from './analise-votos'
import { combina, dataBR, nomeProprio, ordenar, tituloMateria, tituloSessao, useDados, type Sessao, type Votacao } from './dados'
import { Estado, Filtros, Fonte, PageTitle, Resultados, Share, useFiltros } from './ui'

const valores = (varios: (string | null | undefined)[]) => [...new Set(varios.filter((v): v is string => !!v))].sort(ordenar)
const etiqueta = (v: Votacao) => v.resultado || 'Resultado não informado'
const votoClasse = (texto: string) => {
  if (texto.toLowerCase() === 'sim') return 'vote-yes'
  if (texto.toLowerCase() === 'não') return 'vote-no'
  return 'vote-neutral'
}

function Placar({ v }: { v: Votacao }) {
  return <dl className="score">
    {['Sim', 'Não', 'Abstenções'].map((nome, i) => <div className={votoClasse(nome)} key={nome}><dt>{nome}</dt><dd>{v.placar[i] ?? 'Sem informação'}</dd></div>)}
  </dl>
}

export function Votacoes() {
  const e = useDados('votacoes', 'materias', 'vereadores', 'analise', 'legislaturas')
  const { search } = useLocation()
  const f = useFiltros()
  const abas = [['panorama', 'Panorama'], ['camara', 'Câmara e Prefeitura'], ['historico', 'Histórico']] as const
  const aba = abas.some(([id]) => id === f.valor('aba')) ? f.valor('aba') : search ? 'historico' : 'panorama'
  const filtros = {
    ...f,
    limpar: () => f.limpar(f.valor('visualizacao') ? { aba, visualizacao: f.valor('visualizacao') } : { aba }),
    ativo: [...new URLSearchParams(search).keys()].some(k => k !== 'aba' && k !== 'visualizacao'),
  }
  const urlAba = (id: string) => {
    const params = new URLSearchParams({ aba: id })
    if (f.valor('ano')) params.set('ano', f.valor('ano'))
    return `/votacoes?${params}`
  }
  if (!e.dados) return <Estado {...e} />
  const { votacoes, materias, vereadores, analise, legislaturas } = e.dados
  const porMateria = new Map(materias.map(m => [m.id, m]))
  const noPeriodo = (data: string | null) => (!f.valor('desde') || !!data && data >= f.valor('desde'))
      && (!f.valor('ate') || !!data && data <= f.valor('ate'))
  const lista = votacoes.filter(v => {
    const m = v.materia == null ? undefined : porMateria.get(v.materia)
    const evento = analise.eventos[v.id]
    const classe = evento?.classe
    const consenso = classe === 'favoravel' || classe === 'contraria' ? 'Unânime'
      : classe === 'divergente' || classe === 'abstencao' ? 'Não unânime' : ''
    return (!f.valor('q') || !!m && combina(f.valor('q'), `${tituloMateria(m)} ${m.ementa}`))
      && (!f.valor('ano') || !!v.data?.startsWith(f.valor('ano')))
      && noPeriodo(v.data)
      && (!f.valor('resultado') || v.resultado === f.valor('resultado'))
      && (!f.valor('modo') || v.modalidade === f.valor('modo'))
      && (!f.valor('unanimidade') || consenso === f.valor('unanimidade'))
      && (!f.valor('classe') || classe === f.valor('classe'))
      && (!f.valor('legislatura') || String(evento?.legislatura) === f.valor('legislatura'))
      && (!f.valor('tipo') || m?.tipo === f.valor('tipo'))
      && (!f.valor('origem') || !!m && analise.origens[m.id] === f.valor('origem'))
      && (!f.valor('vereador') || v.votos.some(([id]) => id === Number(f.valor('vereador'))))
  })
  const camposComuns = [
    { chave: 'ano', label: 'Ano', opcoes: valores([...votacoes.map(v => v.data?.slice(0, 4)), ...materias.map(m => String(m.ano))]).reverse() },
    { chave: 'desde', label: 'A partir de', tipo: 'date' as const },
    { chave: 'ate', label: 'Até', tipo: 'date' as const },
  ]
  return <div className="wrap page">
    <PageTitle title={aba === 'historico' ? 'Votações' : 'Como a Câmara vota?'} description="Entenda os resultados, a origem das propostas e os instrumentos de fiscalização registrados pela Câmara Municipal de Paulistana." />
    <nav className="observatorio-nav" aria-label="Seções de votações">{abas.map(([id, nome]) => <Link key={id} to={urlAba(id)} aria-current={aba === id ? 'page' : undefined}>{nome}</Link>)}</nav>
    <Filtros filtros={filtros} campos={aba === 'historico' ? [
      ...camposComuns,
      { chave: 'q', label: 'Matéria votada', placeholder: 'Número ou palavra-chave' },
      { chave: 'legislatura', label: 'Legislatura', opcoes: legislaturas.map(l => [String(l.id), `${l.numero}ª · ${l.inicio.slice(0, 4)}`]) },
      { chave: 'resultado', label: 'Resultado oficial', opcoes: valores(votacoes.map(v => v.resultado)) },
      { chave: 'modo', label: 'Modalidade', opcoes: valores(votacoes.map(v => v.modalidade)) },
      { chave: 'unanimidade', label: 'Consenso', opcoes: ['Unânime', 'Não unânime'] },
      { chave: 'classe', label: 'Classificação', opcoes: Object.entries(classesVoto) },
      { chave: 'tipo', label: 'Tipo de matéria', opcoes: valores(materias.map(m => m.tipo)) },
      { chave: 'origem', label: 'Origem da proposta', opcoes: valores(Object.values(analise.origens)) },
      { chave: 'vereador', label: 'Voto nominal de', opcoes: vereadores.map(p => [String(p.id), nomeProprio(p.nome)]) },
    ] : camposComuns} />
    {aba === 'panorama' && <PanoramaVotos votos={lista} historico={votacoes.filter(v => noPeriodo(v.data))} analise={analise} />}
    {aba === 'camara' && <CamaraPrefeitura key={search} materias={materias.filter(m => (!f.valor('ano') || String(m.ano) === f.valor('ano')) && noPeriodo(m.data))} votos={lista} analise={analise} />}
    {aba === 'historico' && <>
      <div className="observatorio-view" aria-label="Visualização do histórico">
        <button className="quiet" type="button" aria-pressed={f.valor('visualizacao') !== 'matriz'} onClick={() => f.definir('visualizacao', 'lista')}>Lista</button>
        <button className="quiet" type="button" aria-pressed={f.valor('visualizacao') === 'matriz'} onClick={() => f.definir('visualizacao', 'matriz')}>Matriz nominal</button>
      </div>
      {f.valor('visualizacao') === 'matriz' ? <MatrizVotos key={search} votos={lista} pessoas={vereadores} materias={porMateria} analise={analise} /> : <Resultados itens={lista} rotulo="votações encontradas" render={v => {
      const m = v.materia === null ? undefined : porMateria.get(v.materia)
      const classe = analise.eventos[v.id]?.classe
      return <article className="record vote-record" key={v.id}><div><p className="record-meta">{dataBR(v.data)} · {v.modalidade || 'Modalidade não informada'}</p>
        <h3><Link to={`/votacoes/${v.id}`}>{m ? tituloMateria(m) : 'Votação sem matéria identificada'}</Link></h3><p>{etiqueta(v)}{v.turno ? ` · ${v.turno}º turno` : ''}</p>{classe && <p className="small-note">{classesVoto[classe]}</p>}</div><Placar v={v} /></article>
      }} />}
    </>}
    <div className="actions"><Link className="text-link" to="/metodologia#metodo-votacoes">Como analisamos as votações</Link></div><Share />
  </div>
}

export function DetalheVotacao() {
  const { id } = useParams()
  const e = useDados('votacoes', 'materias', 'sessoes', 'vereadores', 'analise')
  if (!e.dados) return <Estado {...e} />
  const { votacoes, materias, sessoes, vereadores, analise } = e.dados
  const v = votacoes.find(v => String(v.id) === id)
  if (!v) return <div className="wrap page"><PageTitle title="Votação não encontrada" back={['/votacoes', 'Todas as votações']} /></div>
  const m = materias.find(m => m.id === v.materia)
  const s = sessoes.find(s => s.id === v.sessao)
  const votos = v.votos.map(([id, valor]) => ({ id, valor, p: vereadores.find(p => p.id === id) })).sort((a,b) => ordenar(a.p?.nome || '', b.p?.nome || ''))
  const evento = analise.eventos[v.id]
  const presidencia = s?.presidencia?.map(id => vereadores.find(p => p.id === id)).filter(p => !!p) ?? []
  return <div className="wrap page detail">
    <PageTitle title={m ? tituloMateria(m) : 'Votação'} description={`${dataBR(v.data)} · ${v.modalidade || 'Modalidade não informada'}${v.turno ? ` · ${v.turno}º turno` : ''}`} back={['/votacoes?aba=historico', 'Todas as votações']}>
      <div className="actions">{m && <Link className="text-link" to={`/propostas/${m.id}`}>Consultar matéria</Link>}{s && <Link className="text-link" to={`/sessoes/${s.id}`}>Consultar sessão</Link>}<Fonte href={v.fonte} /></div>
      {presidencia.length === 1 && <p className="small-note">Presidência cadastrada para a sessão: {nomeProprio(presidencia[0].nome)}.</p>}
    </PageTitle>
    <section className="detail-section"><h2>Resultado geral</h2><p>{etiqueta(v)}</p><Placar v={v} />
      {evento && <p><strong>{classesVoto[evento.classe]}</strong>{evento.motivo && ` · ${evento.motivo}`}</p>}
      {evento && v.modalidade === 'Nominal' && (evento.classe === 'favoravel' || evento.classe === 'contraria')
        && <p className="small-note">Unanimidade entre os {evento.classe === 'favoravel' ? v.placar[0] : v.placar[1]} votantes registrados.</p>}
    </section>
    <section className="detail-section"><h2>Votos individuais</h2>
      {votos.length ? <ul className="plain-list">{votos.map(({ id, valor, p }) => <li key={id}>
        {p ? <Link to={`/vereadores/${p.slug}`}>{nomeProprio(p.nome)}</Link> : <span>Parlamentar sem identificação</span>}
        <span className={votoClasse(valor)}>{valor}</span>
      </li>)}</ul> : <p>{v.modalidade === 'Simbólica' ? 'Votação simbólica. A modalidade não identifica votos individuais.' : 'Sem votos individuais disponíveis para este registro.'}</p>}
    </section><Share />
  </div>
}

const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
function Calendario({ sessoes, mes, ano }: { sessoes: Sessao[]; mes: string; ano: string }) {
  const datas = new Map<string, Sessao[]>()
  sessoes.forEach(s => datas.set(s.data, [...(datas.get(s.data) || []), s]))
  const primeiro = new Date(Date.UTC(+ano, +mes - 1, 1)).getUTCDay()
  const ultimo = new Date(Date.UTC(+ano, +mes, 0)).getUTCDate()
  return <section className="session-calendar"><h2>{meses[+mes - 1]} de {ano}</h2>
    <div className="calendar-grid">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d => <span className="weekday" key={d}>{d}</span>)}
      {Array.from({ length: primeiro }, (_, i) => <span aria-hidden="true" key={`espaco-${i}`} />)}
      {Array.from({ length: ultimo }, (_, i) => {
        const data = `${ano}-${mes}-${String(i + 1).padStart(2, '0')}`
        const marcadas = datas.get(data)
        return marcadas ? <a className="calendar-day marked" key={data} href={`#data-${data}`} aria-label={`${dataBR(data)}, ${marcadas.length} sessões`}>{i + 1}</a> : <span className="calendar-day" key={data}>{i + 1}</span>
      })}
    </div>
  </section>
}

export function Sessoes() {
  const e = useDados('sessoes')
  const f = useFiltros()
  if (!e.dados) return <Estado {...e} />
  const { sessoes } = e.dados
  const ano = f.valor('ano')
  const mes = f.valor('mes')
  const lista = sessoes.filter(s => (!ano || s.data.slice(0,4) === ano)
    && (!mes || s.data.slice(5,7) === mes) && (!f.valor('tipo') || s.tipo === f.valor('tipo')))
  return <div className="wrap page">
    <PageTitle title="Sessões" description="Veja quando a Câmara se reuniu e consulte pautas, atas e registros de presença." />
    <Filtros filtros={f} campos={[
      { chave: 'ano', label: 'Ano', opcoes: valores(sessoes.map(s => s.data.slice(0, 4))).reverse() },
      { chave: 'mes', label: 'Mês', opcoes: meses.map((m, i) => [String(i + 1).padStart(2,'0'), m]) },
      { chave: 'tipo', label: 'Tipo de sessão', opcoes: valores(sessoes.map(s => s.tipo)) },
    ]} />
    {ano && mes && <Calendario sessoes={lista} mes={mes} ano={ano} />}
    <Resultados itens={lista} rotulo="sessões encontradas" pagina={ano && mes ? 40 : 16} render={s => <article className="record compact" key={s.id}>
      <p className="record-meta" id={lista.find(x => x.data === s.data)?.id === s.id ? `data-${s.data}` : undefined}>{dataBR(s.data)} · {s.realizada ? s.finalizada ? 'Finalizada no SAPL' : 'Início registrado' : 'Realização sem confirmação'}</p>
      <h3><Link to={`/sessoes/${s.id}`}>{tituloSessao(s)}</Link></h3><p>{s.itens.length ? `${s.itens.length} itens cadastrados na pauta` : 'Sem itens de pauta disponíveis'}</p>
    </article>} /><Share />
  </div>
}

export function DetalheSessao() {
  const { id } = useParams()
  const e = useDados('sessoes','materias','votacoes','vereadores')
  if (!e.dados) return <Estado {...e} />
  const { sessoes, materias, votacoes, vereadores } = e.dados
  const s = sessoes.find(s => String(s.id) === id)
  if (!s) return <div className="wrap page"><PageTitle title="Sessão não encontrada" back={['/sessoes', 'Todas as sessões']} /></div>
  const v = votacoes.filter(v => v.sessao === s.id)
  const presentes = vereadores.filter(p => s.abertura.includes(p.id) || s.ordem.includes(p.id))
  return <div className="wrap page detail">
    <PageTitle title={tituloSessao(s)} description={`${dataBR(s.data)} · ${s.finalizada ? 'Finalizada no SAPL' : s.realizada ? 'Início registrado' : 'Realização sem confirmação'}`} back={['/sessoes', 'Todas as sessões']}>
      <div className="actions"><Fonte href={s.fonte} /><Fonte href={s.ata}>Ata</Fonte><Fonte href={s.pauta}>Pauta em documento</Fonte><Fonte href={s.video}>Vídeo oficial</Fonte><Fonte href={s.audio}>Áudio oficial</Fonte></div>
    </PageTitle>
    <section className="detail-section"><h2>Pauta registrada</h2>
      {s.itens.length ? <ul className="plain-list">{s.itens.map(i => {
        const m = materias.find(m => m.id === i.materia)
        return <li key={`${i.parte}-${i.id}`}><Link to={`/propostas/${i.materia}`}>{m ? tituloMateria(m) : 'Matéria'}</Link><span>{i.parte}{i.modalidade && ` · ${i.modalidade}`}</span></li>
      })}</ul> : <p>Sem itens de pauta cadastrados.</p>}
    </section>
    <section className="detail-section"><h2>Presenças registradas</h2>
      {presentes.length ? <ul className="plain-list">{presentes.map(p => <li key={p.id}><Link to={`/vereadores/${p.slug}`}>{nomeProprio(p.nome)}</Link><span>{[s.abertura.includes(p.id) && 'Abertura', s.ordem.includes(p.id) && 'Ordem do dia'].filter(Boolean).join(' e ')}</span></li>)}</ul> : <p>As listas disponíveis não trazem registros de presença para esta sessão.</p>}
    </section>
    <section className="detail-section"><h2>Resultados de votações</h2>
      {v.length ? <ul className="plain-list">{v.map(x => {
        const m = materias.find(m => m.id === x.materia)
        return <li key={x.id}><Link to={`/votacoes/${x.id}`}>{m ? tituloMateria(m) : 'Votação'}</Link><span>{etiqueta(x)}</span></li>
      })}</ul> : <p>Não há resultados de votação associados ao registro desta sessão.</p>}
    </section><Share />
  </div>
}
