import { Link, useParams } from 'react-router-dom'
import { combina, dataBR, nomeProprio, ordenar, tituloMateria, useDados, type Materia } from './dados'
import { Estado, Filtros, Fonte, LinhaMateria, PageTitle, Resultados, SectionTitle, Share, useFiltros } from './ui'

const opcoes = (valores: (string | null)[]) => [...new Set(valores.filter((v): v is string => !!v))].sort(ordenar)

export function Propostas() {
  const e = useDados('materias', 'autores', 'vereadores', 'localidades')
  const f = useFiltros()
  if (!e.dados) return <Estado {...e} />
  const { materias, autores, vereadores, localidades } = e.dados
  const deVereador = new Set(autores.filter(a => String(a.vereador) === f.valor('vereador')).map(a => a.id))
  const filtradas = materias.filter(m =>
    (!f.valor('q') || combina(f.valor('q'), `${m.ementa} ${tituloMateria(m)} ${m.locais.join(' ')}`)) &&
    (!f.valor('ano') || String(m.ano) === f.valor('ano')) &&
    (!f.valor('tipo') || m.tipo === f.valor('tipo')) &&
    (!f.valor('tema') || m.tema === f.valor('tema')) &&
    (!f.valor('categoria') || m.categoria === f.valor('categoria')) &&
    (!f.valor('local') || m.locais.includes(f.valor('local'))) &&
    (!f.valor('status') || m.status === f.valor('status')) &&
    (!f.valor('desde') || !!m.data && m.data >= f.valor('desde')) &&
    (!f.valor('ate') || !!m.data && m.data <= f.valor('ate')) &&
    (!f.valor('autor') || m.autores.includes(+f.valor('autor'))) &&
    (!f.valor('vereador') || m.autores.some(a => deVereador.has(a))) &&
    (!f.valor('classe') || (f.valor('classe') === 'lei' ? m.tipo.startsWith('Projeto de Lei') : m.tipo.startsWith('Requerimento'))) &&
    (!f.valor('comNorma') || m.normas.length > 0))
  return <div className="wrap page">
    <PageTitle title="Propostas" description="Encontre projetos, requerimentos e outros documentos registrados na Câmara de Paulistana." />
    <Filtros filtros={f} campos={[
      { chave: 'q', label: 'Buscar por palavra ou número', placeholder: 'Ex.: estrada ou 12/2026' },
      { chave: 'ano', label: 'Ano', opcoes: opcoes(materias.map(m => String(m.ano))).reverse() },
      { chave: 'tipo', label: 'Tipo oficial', opcoes: opcoes(materias.map(m => m.tipo)) },
      { chave: 'categoria', label: 'Categoria editorial', opcoes: opcoes(materias.map(m => m.categoria)) },
      { chave: 'tema', label: 'Tema', opcoes: opcoes(materias.map(m => m.tema)) },
      { chave: 'local', label: 'Localidade', opcoes: localidades.map(l => l.nome).sort(ordenar) },
      { chave: 'status', label: 'Tramitação', opcoes: opcoes(materias.map(m => m.status)) },
      { chave: 'vereador', label: 'Vereador', opcoes: vereadores.map(p => [String(p.id), nomeProprio(p.nome)]) },
      { chave: 'autor', label: 'Autor', opcoes: autores.map(a => [String(a.id), nomeProprio(a.nome)]) },
      { chave: 'desde', label: 'A partir de', tipo: 'date' },
      { chave: 'ate', label: 'Até', tipo: 'date' },
    ]} />
    {f.valor('classe') && <p className="notice">{f.valor('classe') === 'lei' ? 'Projetos de lei e projetos de lei complementar.' : 'Requerimentos de todos os tipos.'}</p>}
    {f.valor('comNorma') && <p className="notice">Matérias com norma vinculada no SAPL. O ano do filtro se refere à matéria.</p>}
    <Resultados itens={filtradas} rotulo="matérias encontradas" render={m => <LinhaMateria key={m.id} m={m} autores={autores} />} />
    <Share />
  </div>
}

export function DetalheProposta() {
  const { id } = useParams()
  const e = useDados('materias', 'autores', 'vereadores', 'votacoes', 'normas')
  if (!e.dados) return <Estado {...e} />
  const { materias, autores, vereadores, votacoes, normas } = e.dados
  const m = materias.find(m => String(m.id) === id)
  if (!m) return <div className="wrap page"><PageTitle title="Matéria não encontrada" back={['/propostas', 'Todas as propostas']} /></div>
  const autoria = m.autores.map(id => autores.find(a => a.id === id)).filter(a => a !== undefined)
  return <div className="wrap page detail">
    <PageTitle title={tituloMateria(m)} description={dataBR(m.data)} back={['/propostas', 'Todas as propostas']}>
      <div className="actions"><Fonte href={m.fonte} /><Fonte href={m.documento}>Abrir documento</Fonte></div>
    </PageTitle>
    <section className="detail-section"><h2>Ementa oficial</h2><p className="ementa">{m.ementa || 'Ementa não informada.'}</p>
      <dl className="facts"><div><dt>Autoria{autoria.length > 1 ? ' coletiva' : ''}</dt><dd>{autoria.length ? autoria.map((a, i) => {
        const p = vereadores.find(v => v.id === a.vereador)
        const nome = nomeProprio(a.nome)
        return <span key={a.id}>{i > 0 && ', '}{p ? <Link to={`/vereadores/${p.slug}`}>{nome}</Link> : nome}</span>
      }) : 'Não informada'}</dd></div><div><dt>Tramitação</dt><dd>{m.status || 'Sem situação informada'}</dd></div>
        <div><dt>Tema e categoria {m.revisado ? 'revisados' : 'automáticos'}</dt><dd>{m.tema} · {m.categoria}</dd></div></dl>
      {m.locais.length > 0 && <div className="tags">{m.locais.map(l => <Link key={l} to={`/comunidade?q=${encodeURIComponent(l)}`}>{l}</Link>)}</div>}
    </section>
    <section className="detail-section"><h2>Andamento no SAPL</h2>
      {m.tramitacao.length ? <ol className="timeline">{m.tramitacao.map(t => <li key={t.id}><time>{dataBR(t.data)}</time><strong>{t.status || 'Situação não informada'}</strong>{t.texto && <p>{t.texto}</p>}</li>)}</ol> : <p>Sem etapas cadastradas para esta matéria.</p>}
    </section>
    <section className="detail-section"><h2>Votações e normas vinculadas</h2>
      {votacoes.filter(v => v.materia === m.id).map(v => <p key={v.id}><Link to={`/votacoes/${v.id}`}>{v.resultado || 'Votação registrada'} · {dataBR(v.data)}</Link></p>)}
      {normas.filter(n => m.normas.includes(n.id)).map(n => <p key={n.id}><Fonte href={n.fonte || n.documento}>Norma nº {n.numero}/{n.ano}</Fonte></p>)}
      {!m.normas.length && <p>Sem norma vinculada no SAPL.</p>}
    </section><Share />
  </div>
}

export function Comunidade() {
  const estado = useDados('materias', 'autores', 'localidades', 'recorrentes')
  const f = useFiltros()
  if (!estado.dados) return <Estado {...estado} />
  const { materias, autores, localidades, recorrentes } = estado.dados
  const q = f.valor('q')
  const relacionados = localidades.filter(l => combina(q, [l.nome, ...l.variantes].join(' ')))
  const nomes = new Set(relacionados.map(l => l.nome))
  const pedidos = (m: Materia) => m.categoria === 'Pedidos de melhorias' || m.categoria === 'Pedidos de informação e fiscalização'
  const encontrados = materias.filter(m => pedidos(m) && (q
    ? m.locais.some(l => nomes.has(l)) || combina(q, m.ementa)
    : m.locais.length > 0) && (!f.valor('servico') || m.servico === f.valor('servico')))
  const desteRecorte = recorrentes.filter(r => nomes.has(r.local) && (!f.valor('servico') || r.servico === f.valor('servico')))
  return <div className="wrap page">
    <PageTitle title="Minha comunidade" description="Descubra o que foi solicitado para seu bairro, rua, povoado ou comunidade rural." />
    <Filtros filtros={f} campos={[{ chave: 'q', label: 'Onde você mora?', placeholder: 'Ex.: Barro Vermelho' },
      { chave: 'servico', label: 'Tipo de serviço', opcoes: opcoes(materias.filter(pedidos).map(m => m.servico)) }]} />
    {(!q || relacionados.length > 0) && <div className="tags place-tags" aria-label="Localidades no dicionário">
      {relacionados.map(l => <Link key={l.nome} to={`?q=${encodeURIComponent(l.nome)}`}>{l.nome}</Link>)}
    </div>}
    <p className="small-note">A busca combina nomes verificados de localidades e menções nas ementas. A cobertura depende do que foi escrito no registro oficial.</p>
    <Resultados itens={encontrados} rotulo="pedidos encontrados" render={m => <LinhaMateria key={m.id} m={m} autores={autores} territorial />} />
    {desteRecorte.length > 0 && <section className="section"><SectionTitle title="Pedidos recorrentes">Pedidos sobre o mesmo serviço podem corresponder a trechos, etapas ou circunstâncias diferentes.</SectionTitle>
      <ul className="plain-list">{desteRecorte.slice(0, 15).map(r => <li key={`${r.local}-${r.servico}`}><Link to={`?q=${encodeURIComponent(r.local)}&servico=${encodeURIComponent(r.servico)}`}>{r.local} · {r.servico}</Link><span>{r.materias.length} pedidos</span></li>)}</ul>
    </section>}<Share />
  </div>
}
