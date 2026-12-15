import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, MapPin, Search, UserRound } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { type Autor, type Materia, type Vereador, dataBR, nomeProprio, numeroBR, partidoEm, tituloMateria, hoje } from './dados'

export function Radar({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="24" cy="24" r="21" /><circle cx="24" cy="24" r="14" /><circle cx="24" cy="24" r="7" /></g>
    <path d="M24 24 45 8" stroke="var(--color-accent)" strokeWidth="2.6" strokeLinecap="round"/><circle cx="24" cy="24" r="2.2" fill="currentColor"/>
  </svg>
}

export function Brand() {
  return <Link className="brand" to="/" aria-label="Radar Paulistana, início"><Radar /><span>RADAR{' '}<span>PAULISTANA</span></span></Link>
}

export function SectionTitle({ title, link, label, children }: { title: string; link?: string; label?: string; children?: ReactNode }) {
  return <div className="section-title"><div><h2>{title}</h2>{children && <p>{children}</p>}</div>
    {link && <Link className="text-link" to={link}>{label}<ArrowRight /></Link>}
  </div>
}

export function PageTitle({ title, description, back, children }: { title: string; description?: string; back?: [string, string]; children?: ReactNode }) {
  useEffect(() => { document.title = `${title} · Radar Paulistana` }, [title])
  return <header className="page-title">{back && <Link className="text-link back" to={back[0]}><ArrowLeft /> {back[1]}</Link>}
    <h1>{title}</h1>{description && <p>{description}</p>}{children}
  </header>
}

export function Fonte({ href, children = 'Ver registro oficial' }: { href?: string | null; children?: ReactNode }) {
  return href ? <a className="text-link" href={href}>{children}<ArrowUpRight /></a> : null
}

export function Share() {
  const route = useLocation()
  const [copiado, setCopiado] = useState('')
  const [url, setUrl] = useState('')
  useEffect(() => { setUrl(window.location.href); setCopiado('') }, [route.pathname, route.search])
  async function copiar() {
    try { await navigator.clipboard.writeText(url); setCopiado('Link copiado') }
    catch { setCopiado('Copie o endereço no campo abaixo') }
  }
  return <div className="share">
    <button type="button" className="quiet" onClick={copiar}>{copiado === 'Link copiado' ? <Check /> : <Copy />} Copiar link</button>
    <a className="text-link" href={`https://wa.me/?text=${encodeURIComponent(url)}`}>WhatsApp <ArrowUpRight /></a>
    <span className="share-feedback" role="status">{copiado}</span>
    {copiado.startsWith('Copie') && <input aria-label="Endereço para compartilhar" readOnly value={url} onFocus={e => e.target.select()} />}
  </div>
}

export function Estado({ erro, tentar }: { erro?: boolean; tentar?: () => void }) {
  return <div className="wrap page status-panel" role="status">
    <h1>{erro ? 'Dados temporariamente indisponíveis' : 'Carregando dados'}</h1>
    <p>{erro ? 'Tente carregar novamente ou consulte a fonte oficial.' : 'Buscando a última versão publicada.'}</p>
    {erro && <div className="actions"><button type="button" className="button" onClick={tentar}>Tentar novamente</button><Fonte href="https://sapl.paulistana.pi.leg.br/">Abrir SAPL</Fonte></div>}
  </div>
}

export function Retrato({ foto, nome }: { foto?: string | null; nome: string }) {
  const [falhou, setFalhou] = useState(false)
  return foto && !falhou ? <img className="portrait" loading="lazy" src={foto} alt={`Retrato oficial de ${nome}`} onError={() => setFalhou(true)} />
    : <div className="portrait placeholder"><UserRound aria-hidden="true" /><span>Foto oficial indisponível</span></div>
}

export function PessoaCard({ p, referencia, detalhe, indicadores }: {
  p: Vereador; referencia?: string; detalhe?: string; indicadores?: { label: string; valor: number | string }[]
}) {
  const nome = nomeProprio(p.nome)
  return <li className="person-card">
    <Link to={`/vereadores/${p.slug}`}>
      <Retrato foto={p.foto} nome={nome} />
      <div className="person-info"><span className="subtle">{[partidoEm(p, referencia || hoje()), detalhe].filter(Boolean).join(' · ') || 'Partido sem informação'}</span>
        <h3>{nome}</h3>
        {indicadores && <dl className="person-stats">{indicadores.map(({ label, valor }) => <div key={label}>
          <dt>{label}</dt><dd>{typeof valor === 'number' ? numeroBR(valor) : valor}</dd>
        </div>)}</dl>}
        <div className="person-end"><span>Ver perfil</span><ArrowUpRight /></div>
      </div>
    </Link>
  </li>
}

export function nomesAutores(m: Materia, autores: Autor[]) {
  return m.autores.map(id => autores.find(a => a.id === id)).filter((a): a is Autor => !!a).map(a => nomeProprio(a.nome))
}

export function LinhaMateria({ m, autores, territorial = false }: { m: Materia; autores: Autor[]; territorial?: boolean }) {
  const nomes = nomesAutores(m, autores)
  return <article className="record">
    <div className="record-meta"><span>{tituloMateria(m)}</span><time dateTime={m.data || undefined}>{dataBR(m.data)}</time></div>
    <h3><Link to={`/propostas/${m.id}`}>{m.ementa || tituloMateria(m)}<ArrowUpRight /></Link></h3>
    <p>{nomes.length ? nomes.join(', ') : 'Autoria não informada'}</p>
    {territorial && <p>Tipo de serviço: {m.servico}</p>}
    <div className="tags">{m.tema !== 'Outros' && <span>{m.tema}</span>}{m.status && <span>{m.status}</span>}{m.locais.map(l => <Link key={l} to={`/comunidade?q=${encodeURIComponent(l)}`}>{l}</Link>)}</div>
    {territorial && <Fonte href={m.documento || m.fonte}>Documento oficial</Fonte>}
  </article>
}

export function BuscaTerritorial({ inicial = false }: { inicial?: boolean }) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  function buscar(e: FormEvent) {
    e.preventDefault()
    navigate(query.trim() ? `/comunidade?q=${encodeURIComponent(query.trim())}` : '/comunidade')
  }
  return <section className={`community-band ${inicial ? 'community-home' : ''}`}>
    <div className="community-copy"><MapPin aria-hidden="true" /><h2>O que foi solicitado para onde você mora?</h2><p>Consulte pedidos por rua, bairro, povoado ou comunidade.</p></div>
    <form className="search-box" role="search" onSubmit={buscar}>
      <label htmlFor="busca-territorial">Sua rua, bairro ou comunidade</label>
      <div><input id="busca-territorial" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Ex.: Alto Vistoso ou Serra Vermelha" />
        <button className="button" type="submit"><Search /> Buscar</button></div>
    </form>
  </section>
}

export type Opcao = string | [string, string]
type Campo = { chave: string; label: string; opcoes?: Opcao[]; tipo?: 'search' | 'date'; placeholder?: string }
export function useFiltros(defaults: Record<string, string> = {}) {
  const [params, setParams] = useSearchParams()
  const valor = (chave: string) => params.get(chave) ?? defaults[chave] ?? ''
  function definir(chave: string, proximo: string) {
    setParams(anterior => {
      const novo = new URLSearchParams(anterior)
      if (proximo || defaults[chave]) novo.set(chave, proximo)
      else novo.delete(chave)
      novo.delete('pagina')
      return novo
    }, { replace: true, preventScrollReset: true })
  }
  return { valor, definir, limpar: (preservar: Record<string, string> = {}) => setParams(preservar, { replace: true, preventScrollReset: true }), ativo: params.size > 0 }
}

export function Filtros({ campos, filtros }: { campos: Campo[]; filtros: ReturnType<typeof useFiltros> }) {
  return <form className="filters" role="search" aria-label="Filtros" onSubmit={e => e.preventDefault()}>
    {campos.map(c => <label key={c.chave}>{c.label}
      {c.opcoes ? <select value={filtros.valor(c.chave)} onChange={e => filtros.definir(c.chave, e.target.value)}>
        <option value="">Todos</option>{c.opcoes.map(o => {
          const [chave, rotulo] = typeof o === 'string' ? [o, o] : o
          return <option key={chave} value={chave}>{rotulo}</option>
        })}
      </select> : <input type={c.tipo || 'search'} placeholder={c.placeholder} value={filtros.valor(c.chave)} onChange={e => filtros.definir(c.chave, e.target.value)} />}
    </label>)}
    <button type="button" className="quiet" onClick={() => filtros.limpar()} disabled={!filtros.ativo}>Limpar filtros</button>
  </form>
}

export function Resultados<T>({ itens, render, rotulo = 'registros', pagina = 16 }: { itens: T[]; render: (item: T) => ReactNode; rotulo?: string; pagina?: number }) {
  const { search } = useLocation()
  const [estado, setEstado] = useState({ search, limite: pagina })
  const limite = search === estado.search ? estado.limite : pagina
  if (!itens.length) return <p className="notice" role="status">Nenhum resultado para esta seleção. Ajuste ou limpe os filtros.</p>
  return <div><p className="results-count" aria-live="polite">{numeroBR(itens.length)} {itens.length === 1 ? 'resultado' : rotulo}</p>
    <div className="records">{itens.slice(0, limite).map(render)}</div>
    {itens.length > limite && <button type="button" className="button outline more" onClick={() => setEstado({ search, limite: limite + pagina })}>Ver mais <ArrowDownRight /></button>}
  </div>
}
