import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { loadEnv } from 'vite'

const env = loadEnv('production', process.cwd())
const configurada = env.VITE_SITE_URL || ''
const url = configurada ? new URL(configurada) : null
if (url && (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' || url.search || url.hash)) {
  throw Error('VITE_SITE_URL deve conter apenas a origem pública do site.')
}
const base = url?.origin || ''
const raiz = 'dist'
const template = await readFile(`${raiz}/index.html`, 'utf8')
const indice = JSON.parse(await readFile(`${raiz}/dados/metadata.json`, 'utf8'))
const dados = async chave => JSON.parse(await readFile(`${raiz}/dados/${indice.legislativo.arquivos[chave]}`, 'utf8'))
const [pessoas, materias, sessoes, votacoes] = await Promise.all(['vereadores','materias','sessoes','votacoes'].map(dados))
const escapar = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]))
const perfil = nome => nome === nome.toUpperCase()
  ? nome.toLowerCase().replace(/\p{L}+/gu,(p,i) => i && ['de','da','do','dos','das','e'].includes(p) ? p : p[0].toUpperCase() + p.slice(1))
  : nome

const fixas = [
  ['/', 'Radar Paulistana', 'Acompanhe vereadores, propostas, votações e recursos públicos de Paulistana, no Piauí, com dados oficiais.'],
  ['/vereadores', 'Vereadores', 'Encontre os representantes da Câmara Municipal de Paulistana e consulte seus registros.'],
  ['/propostas', 'Propostas', 'Consulte requerimentos, projetos de lei e outras matérias da Câmara de Paulistana.'],
  ['/votacoes', 'Votações', 'Confira resultados e votos nominais registrados no SAPL de Paulistana.'],
  ['/camara-e-prefeitura', 'Câmara e Prefeitura', 'Consulte a origem das propostas, a tramitação e os instrumentos de fiscalização registrados no SAPL.'],
  ['/sessoes', 'Sessões', 'Consulte a pauta, a ata e os registros de presença da Câmara de Paulistana.'],
  ['/comunidade', 'Minha comunidade', 'Encontre pedidos legislativos por rua, bairro e povoado de Paulistana.'],
  ['/prefeitura', 'Prefeitura', 'Conheça o prefeito, o vice-prefeito e os responsáveis pelas secretarias.'],
  ['/dinheiro-publico', 'Dinheiro público', 'Confira dotações orçamentárias e consulte as fontes oficiais de Paulistana.'],
  ['/dinheiro-publico/orcamento', 'Orçamento municipal', 'Acompanhe a arrecadação e as despesas por função de Paulistana, com dados do SICONFI e do TCE-PI.'],
  ['/metodologia', 'Fontes e metodologia', 'Saiba de onde vêm os dados do Radar Paulistana, a cobertura e como solicitar correções.'],
]
const tituloMateria = m => `${m.tipo} nº ${m.numero}/${m.ano}`
const materiasPorId = new Map(materias.map(m => [m.id, m]))
const paginas = [
  ...fixas,
  ...pessoas.map(p => [`/vereadores/${p.slug}`, perfil(p.nome),
    `Perfil parlamentar de ${perfil(p.nome)}. Mandatos, matérias, presenças e votações registradas em Paulistana.`, p.fonte, p]),
  ...materias.map(m => [`/propostas/${m.id}`, tituloMateria(m),
    m.ementa ? m.ementa.replace(/\s+/g, ' ').slice(0, 178) : 'Matéria legislativa registrada no SAPL de Paulistana.', m.fonte]),
  ...sessoes.map(s => [`/sessoes/${s.id}`, `${s.numero}ª ${s.tipo}`, `Sessão da Câmara de Paulistana em ${s.data}. Confira pauta, documentos e presenças.`, s.fonte]),
  ...votacoes.map(v => {
    const m = materiasPorId.get(v.materia)
    return [`/votacoes/${v.id}`, m ? `Votação de ${tituloMateria(m)}` : 'Votação legislativa',
      [v.data, v.modalidade, v.resultado].filter(Boolean).join(' · ') || 'Registro de votação da Câmara de Paulistana.', v.fonte]
  }),
]
const navegacao = fixas.map(([rota, nome]) => `<li><a href="${rota}">${escapar(nome)}</a></li>`).join('')
for (const [rota, nome, descricao, fonte, pessoa] of paginas) {
  const titulo = rota === '/' ? 'Radar Paulistana — Sua cidade. Seu direito de saber.' : `${nome} · Radar Paulistana`
  const meta = [
    `<meta property="og:image" content="${escapar(base + '/og-image.png')}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    ...(base ? [`<link rel="canonical" href="${escapar(base + rota)}" />`, `<meta property="og:url" content="${escapar(base + rota)}" />`] : []),
  ].join('\n    ')
  const estrutura = JSON.stringify({
    '@context': 'https://schema.org', '@type': pessoa ? 'ProfilePage' : rota === '/' ? 'WebSite' : 'WebPage',
    name: titulo, description: descricao, inLanguage: 'pt-BR', ...(base ? {url: base + rota} : {}),
    ...(pessoa ? {mainEntity: {'@type':'Person', name: perfil(pessoa.nome), sameAs: pessoa.fonte}} : {}),
  }).replace(/</g,'\\u003c')
  const conteudo = template.replace(/<title>.*?<\/title>/, () => `<title>${escapar(titulo)}</title>`)
    .replace(/(<meta name="description" content=")[^"]+/, (_, tag) => tag + escapar(descricao))
    .replace(/(<meta property="og:title" content=")[^"]+/, (_, tag) => tag + escapar(titulo))
    .replace(/(<meta property="og:description" content=")[^"]+/, (_, tag) => tag + escapar(descricao))
    .replace('</head>', () => `    ${meta}\n    <script type="application/ld+json">${estrutura}</script>\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root"><main class="wrap page"><h1>${escapar(nome)}</h1><p>${escapar(descricao)}</p>${fonte ? `<p><a href="${escapar(fonte)}">Registro oficial no SAPL</a></p>` : ''}<nav aria-label="Páginas do Radar"><ul>${navegacao}</ul></nav></main></div>`)
  const destino = rota === '/' ? `${raiz}/index.html` : `${raiz}${rota}.html`
  await mkdir(dirname(destino), {recursive: true})
  await writeFile(destino, conteudo)
}
await writeFile(`${raiz}/robots.txt`, `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`)
if (base) {
  await writeFile(`${raiz}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paginas.map(([rota]) => `\n<url><loc>${escapar(base + rota)}</loc></url>`).join('')}\n</urlset>\n`)
}
