import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import '@fontsource/archivo/latin-400.css'
import '@fontsource/archivo/latin-600.css'
import '@fontsource/archivo/latin-700.css'
import '@fontsource/archivo-narrow/latin-600.css'
import '@fontsource/archivo-narrow/latin-700.css'
import '@fontsource/oswald/latin-500.css'
import '@fontsource/oswald/latin-600.css'
import '@fontsource/oswald/latin-700.css'
import { DetalheSessao, DetalheVotacao, Sessoes, Votacoes } from './atividade'
import { prefeitura, repositorio, sapl } from './dados'
import { Inicio } from './inicio'
import { FinanceiroPage, Metodologia, Prefeitura } from './institucional'
import { OrcamentoPage } from './orcamento'
import { Comunidade, DetalheProposta, Propostas } from './propostas'
import { Brand, Fonte, PageTitle } from './ui'
import { Perfil, Vereadores } from './vereadores'
import './styles.css'

const paginas = [
  ['/', 'Início'], ['/vereadores', 'Vereadores'], ['/propostas', 'Propostas'], ['/votacoes', 'Votações'],
  ['/sessoes', 'Sessões'], ['/comunidade', 'Minha comunidade'], ['/prefeitura', 'Prefeitura'], ['/dinheiro-publico', 'Dinheiro público'],
] as const

function Layout() {
  const [menu, setMenu] = useState(false)
  const botao = useRef<HTMLButtonElement>(null)
  const { pathname, hash } = useLocation()
  const rotaAnterior = useRef(pathname)
  useEffect(() => {
    setMenu(false)
    if (!hash) window.scrollTo(0, 0)
    if (rotaAnterior.current !== pathname) {
      rotaAnterior.current = pathname
      document.getElementById('conteudo')?.focus({ preventScroll: true })
    }
    let timer: number | undefined
    if (hash) {
      const destino = () => document.getElementById(hash.slice(1))?.scrollIntoView()
      destino()
      timer = window.setTimeout(destino, 250)
    }
    document.title = pathname === '/' ? 'Radar Paulistana — Sua cidade. Seu direito de saber.'
      : `${[...paginas.slice(1), ['/metodologia', 'Fontes e metodologia']].find(([r]) => pathname.startsWith(r))?.[1] || 'Página não encontrada'} · Radar Paulistana`
    return () => { if (timer) window.clearTimeout(timer) }
  }, [pathname, hash])
  return <>
    <a href="#conteudo" className="skip-link">Ir ao conteúdo</a>
    <header className="masthead" onKeyDown={e => { if (menu && e.key === 'Escape') { setMenu(false); botao.current?.focus() } }}>
      <div className="wrap masthead-top"><Brand /><span className="brand-caption">Sua cidade. Seu direito de saber.</span>
        <Link className="independent" to="/metodologia"><span /> Iniciativa independente</Link>
        <button className="menu-button" aria-controls="principal" aria-expanded={menu} type="button" ref={botao} onClick={() => setMenu(v => !v)}>{menu ? <X /> : <Menu />} Menu</button>
      </div>
      <nav id="principal" className={menu ? 'main-nav open' : 'main-nav'} aria-label="Navegação principal">
        <div className="wrap nav-list">{paginas.map(([url, nome]) => <NavLink key={url} to={url} end={url === '/'}>{nome}</NavLink>)}<NavLink className="nav-meta" to="/metodologia">Metodologia</NavLink></div>
      </nav>
    </header>
    <main id="conteudo" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/vereadores" element={<Vereadores />} />
        <Route path="/vereadores/:slug" element={<Perfil />} />
        <Route path="/propostas" element={<Propostas />} />
        <Route path="/propostas/:id" element={<DetalheProposta />} />
        <Route path="/votacoes" element={<Votacoes />} />
        <Route path="/camara-e-prefeitura" element={<Navigate replace to="/votacoes?aba=camara" />} />
        <Route path="/votacoes/:id" element={<DetalheVotacao />} />
        <Route path="/sessoes" element={<Sessoes />} />
        <Route path="/sessoes/:id" element={<DetalheSessao />} />
        <Route path="/comunidade" element={<Comunidade />} />
        <Route path="/prefeitura" element={<Prefeitura />} />
        <Route path="/dinheiro-publico" element={<FinanceiroPage />} />
        <Route path="/dinheiro-publico/orcamento" element={<OrcamentoPage />} />
        <Route path="/metodologia" element={<Metodologia />} />
        <Route path="*" element={<div className="wrap page"><PageTitle title="Página não encontrada" description="Use o menu para voltar aos dados de Paulistana." back={['/', 'Voltar ao início']} /></div>} />
      </Routes>
    </main>
    <footer className="footer"><div className="wrap footer-grid">
      <div><Brand /><p>O Radar Paulistana é uma iniciativa independente de transparência pública, sem vínculo com a Prefeitura, a Câmara Municipal ou partidos políticos.</p></div>
      <div><h2>Fontes oficiais</h2><Fonte href={sapl}>SAPL da Câmara</Fonte><Fonte href={prefeitura}>Prefeitura de Paulistana</Fonte></div>
      <div><h2>O projeto</h2><Link to="/metodologia">Fontes e metodologia</Link><Fonte href={repositorio}>Código aberto</Fonte><Fonte href={`${repositorio}/issues/new`}>Informar um erro</Fonte></div>
    </div></footer>
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><Layout /></BrowserRouter></StrictMode>)
