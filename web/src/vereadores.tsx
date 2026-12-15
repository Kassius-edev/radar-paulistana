import { Link, useParams } from 'react-router-dom'
import { estadoVoto, Instrumentos } from './analise-votos'
import { atual, combina, dataBR, hoje, nomeProprio, ordenar, partidoEm, periodoFinanceiro, reais, sessaoNoMandato, situacao, tituloSessao, useDados, useMetadata, type Materia, type Sessao, type Vereador, type Votacao } from './dados'
import { Estado, Filtros, Fonte, LinhaMateria, PageTitle, PessoaCard, Resultados, Retrato, Share, useFiltros } from './ui'

export function Vereadores() {
  const e = useDados('vereadores', 'legislaturas', 'panorama')
  const atualId = String(e.dados?.panorama.atual ?? '')
  const f = useFiltros({ legislatura: atualId })
  if (!e.dados) return <Estado {...e} />
  const { vereadores, legislaturas, panorama } = e.dados
  const leg = legislaturas.find(l => String(l.id) === f.valor('legislatura'))
  const referencia = leg && leg.id !== panorama.atual ? leg.fim : hoje()
  const versao = vereadores.filter(p => !leg || p.mandatos.some(m => m.legislatura === leg.id))
  const partidos = [...new Set(versao.map(p => partidoEm(p, referencia)).filter((s): s is string => !!s))].sort(ordenar)
  const mand = (p: Vereador) => p.mandatos.find(m => !leg || m.legislatura === leg.id)
  const filtrados = versao.filter(p => combina(f.valor('q'), `${p.nome} ${p.completo}`)
    && (!f.valor('partido') || partidoEm(p, referencia) === f.valor('partido'))
    && (!f.valor('situacao') || situacao(mand(p)) === f.valor('situacao')))
  return <div className="wrap page">
    <PageTitle title="Vereadores" description="Conheça os representantes registrados na Câmara e consulte seus mandatos, propostas, presenças e votos." />
    <Filtros filtros={f} campos={[
      { chave: 'q', label: 'Nome do vereador', placeholder: 'Comece a digitar um nome' },
      { chave: 'legislatura', label: 'Legislatura', opcoes: [...legislaturas].reverse().map(l => [String(l.id), `${l.numero}ª · ${l.id === panorama.atual ? '2025–2028' : `${l.inicio.slice(0, 4)}–${l.fim.slice(0, 4)}`}`]) },
      { chave: 'partido', label: 'Partido', opcoes: partidos },
      { chave: 'situacao', label: 'Situação do mandato', opcoes: ['Titular', 'Suplente', 'Afastamento informado', 'Sem mandato informado'] },
    ]} />
    <p className="results-count" role="status">{filtrados.length} {filtrados.length === 1 ? 'parlamentar' : 'parlamentares'} · Ordem alfabética</p>
    {filtrados.length ? <ul className="people-grid">{filtrados.map(p => <PessoaCard key={p.id} p={p} referencia={referencia} detalhe={situacao(mand(p))} />)}</ul>
      : <p className="notice">Nenhum parlamentar encontrado para estes filtros.</p>}
    <Share />
  </div>
}

type Presenca = { sessao: Sessao; texto: string; presente: boolean; divergencia: boolean }
function registroPresenca(p: Vereador, sessao: Sessao, votos: Votacao[]): Presenca {
  const abriu = sessao.abertura.includes(p.id)
  const ordem = sessao.ordem.includes(p.id)
  const votou = votos.some(v => v.sessao === sessao.id && v.votos.some(([id, valor]) => id === p.id && /^(sim|não|abstenção)$/i.test(valor.trim())))
  const presente = abriu || ordem
  const divergencia = votou && !presente
  return { sessao, presente, divergencia, texto: abriu && ordem ? 'Abertura e ordem do dia' : abriu ? 'Abertura' : ordem ? 'Ordem do dia' : 'Sem informação individual' }
}

export function Perfil() {
  const { slug } = useParams()
  const e = useDados('vereadores', 'materias', 'autores', 'panorama', 'sessoes', 'votacoes', 'legislaturas', 'analise')
  const { dados: fin } = useDados('financeiro')
  const { dados: meta } = useMetadata()
  const f = useFiltros()
  if (!e.dados) return <Estado {...e} />
  const { vereadores, materias, autores, panorama, sessoes, votacoes, legislaturas, analise } = e.dados
  const p = vereadores.find(v => String(v.id) === slug?.split('-')[0])
  if (!p) return <div className="wrap page"><PageTitle title="Vereador não encontrado" back={['/vereadores', 'Todos os vereadores']} /></div>
  const idsAutor = new Set(autores.filter(a => a.vereador === p.id).map(a => a.id))
  const ano = f.valor('ano')
  const propostas = materias.filter(m => (!ano || String(m.ano) === ano) && m.autores.some(a => idsAutor.has(a)))
  const votos = votacoes.filter(v => (!ano || v.data?.startsWith(ano)) && v.votos.some(([id]) => id === p.id))
  const validos = votos.filter(v => ['Sim', 'Não', 'Abstenção'].includes(estadoVoto(v, p.id)))
  const contagemVotos = [
    ['Votos favoráveis', validos.filter(v => estadoVoto(v, p.id) === 'Sim').length],
    ['Votos contrários', validos.filter(v => estadoVoto(v, p.id) === 'Não').length],
    ['Abstenções', validos.filter(v => estadoVoto(v, p.id) === 'Abstenção').length],
    ['Em matérias do Executivo', validos.filter(v => v.materia !== null && analise.origens[v.materia] === 'Executivo').length],
    ['Em matérias de vereadores', validos.filter(v => v.materia !== null && analise.origens[v.materia] === 'Vereadores').length],
    ['Em votações não unânimes', validos.filter(v => ['divergente', 'abstencao'].includes(analise.eventos[v.id]?.classe)).length],
  ] as const
  const elegiveis = sessoes.filter(s => (!ano || s.data.startsWith(ano)) && sessaoNoMandato(s, p))
  const presencas = elegiveis.map(s => registroPresenca(p, s, votos))
  const titulos = new Map<string, number>()
  for (const m of propostas) titulos.set(m.tipo, (titulos.get(m.tipo) || 0) + 1)
  const nome = nomeProprio(p.nome)
  const nomeCompleto = nomeProprio(p.completo)
  const subsidio = p.mandatos.some(m => m.legislatura === panorama.atual && m.titular) && fin?.financeiro.registros.find(r => r.entidade === 'Vereador' && r.categoria === 'Subsídio legal')
  return <div className="wrap page">
    <div className="profile-head"><Retrato foto={p.foto} nome={nome}/><div>
      <PageTitle title={nome} description={nome !== nomeCompleto ? nomeCompleto : undefined} back={['/vereadores', 'Todos os vereadores']} />
      <div className="tags"><span>{partidoEm(p, hoje()) || 'Partido sem informação'}</span><span>{atual(p, panorama.atual) ? 'Titular ativo no SAPL' : 'Histórico parlamentar'}</span></div>
      <div className="actions"><Fonte href={p.fonte}>Abrir ficha oficial</Fonte>{p.foto && <Fonte href={p.fotoFonte}>Fonte do retrato</Fonte>}</div>
      <p className="small-note">Dados publicados em {dataBR(meta?.legislativo?.publicado)}.</p>
    </div></div>
    <nav className="anchor-nav" aria-label="Seções do perfil"><a href="#visao">Visão geral</a><a href="#propostas">Propostas</a><a href="#presencas">Presenças</a><a href="#votacoes">Como votou</a><a href="#fiscalizacao">Fiscalização</a><a href="#remuneracao">Remuneração</a></nav>
    <Filtros filtros={f} campos={[{ chave: 'ano', label: 'Exercício para propostas, sessões e votos', opcoes: Object.keys(panorama.anos).reverse() }]} />
    <section className="detail-section" id="visao"><h2>Visão geral</h2>
      <dl className="facts"><div><dt>Matérias com autoria registrada</dt><dd>{propostas.length}</dd></div><div><dt>Votos nominais registrados</dt><dd>{votos.length}</dd></div><div><dt>Presenças registradas</dt><dd>{presencas.filter(x => x.presente).length} em {presencas.length} sessões elegíveis pelo mandato</dd></div></dl>
      <h3>Mandatos cadastrados</h3>
      <ul className="plain-list">{p.mandatos.map(m => <li key={m.id}><span>{legislaturas.find(l => l.id === m.legislatura)?.numero}ª legislatura · {situacao(m)}</span><span>{dataBR(m.inicio)} a {m.fim ? dataBR(m.fim) : 'data não informada'}</span></li>)}</ul>
      {p.mesa.length > 0 && <p>Cargos cadastrados na Mesa Diretora, em diferentes composições: {[...new Set(p.mesa.map(m => m.cargo))].join(', ')}.</p>}
    </section>
    <section className="detail-section" id="propostas"><h2>O que apresentou</h2>
      {titulos.size > 0 && <ul className="bars">{[...titulos.entries()].sort(([a], [b]) => ordenar(a, b)).map(([tipo, total]) =>
        <li key={tipo}><Link to={`/propostas?vereador=${p.id}&tipo=${encodeURIComponent(tipo)}${ano ? `&ano=${ano}` : ''}`}>{tipo}</Link><meter value={total} max={propostas.length} aria-label={tipo} /><strong>{total}</strong></li>)}</ul>}
      <Resultados<Materia> itens={propostas} pagina={6} render={m => <div key={m.id}><LinhaMateria m={m} autores={autores} />{m.autores.length > 1 && <p className="small-note">Coautoria</p>}</div>} />
    </section>
    <section className="detail-section" id="presencas"><h2>Presenças</h2>
      <p>A grade usa o período cadastrado como titular. Marca abertura e ordem do dia separadamente. Não há cobertura suficiente de licenças e faltas para publicar taxa de presença.</p>
      <dl className="facts"><div><dt>Sem informação individual</dt><dd>{presencas.filter(x => !x.presente).length}</dd></div><div><dt>Voto sem presença nas duas listas</dt><dd>{presencas.filter(x => x.divergencia).length}</dd></div><div><dt>Ausências e justificativas</dt><dd>Sem cobertura verificável</dd></div></dl>
      <Resultados itens={presencas} pagina={10} render={x => <div className="record compact" key={x.sessao.id}><Link to={`/sessoes/${x.sessao.id}`}>{dataBR(x.sessao.data)} · {tituloSessao(x.sessao)}</Link><p>{x.texto}{x.divergencia && ' · Voto nominal registrado sem correspondência nas listas'}</p></div>} />
    </section>
    <section className="detail-section" id="votacoes"><h2>Como votou</h2>
      <dl className="facts voto-facts">{contagemVotos.map(([label, n]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
      <Resultados itens={votos} pagina={8} render={v => <div className="record compact" key={v.id}><Link to={`/votacoes/${v.id}`}>{materias.find(m => m.id === v.materia)?.tipo || 'Votação'} · {dataBR(v.data)}</Link><p>{v.votos.find(([id]) => id === p.id)?.[1]}</p></div>} />
    </section>
    <section className="detail-section" id="fiscalizacao"><h2>Atividade de fiscalização</h2><p>Instrumentos identificados nas matérias que registram a autoria do vereador.</p><Instrumentos instrumentos={propostas.filter(m => analise.instrumentos[m.id])} analise={analise} /></section>
    <section className="detail-section" id="remuneracao"><h2>Remuneração</h2>
      {subsidio && <p>O TCE-PI registrou <strong>{reais(subsidio.centavos)} mensais</strong> como subsídio para o cargo de vereador no ciclo {periodoFinanceiro(subsidio)}. <Fonte href={subsidio.fonte}>Consultar o levantamento</Fonte></p>}
      <p>O Radar ainda não possui uma série validada de pagamentos individuais para este perfil.</p><Link className="text-link" to="/dinheiro-publico">Consultar dados financeiros</Link></section>
    <Share />
  </div>
}
