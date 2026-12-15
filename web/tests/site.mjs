import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import axe from 'axe-core'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let servidor
let browser
let contexto
let pagina
let origem
let orcamento
const erros = []
const reais = centavos => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(centavos / 100)
const tamanhos = [390, 1440]
const capturas = process.env.RADAR_CAPTURAS

before(async () => {
  servidor = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true } })
  origem = `http://127.0.0.1:${servidor.httpServer.address().port}`
  const meta = JSON.parse(await readFile('dist/dados/metadata.json', 'utf8'))
  orcamento = JSON.parse(await readFile(`dist/dados/${meta.orcamento.arquivos.orcamento}`, 'utf8'))
  browser = await chromium.launch({ executablePath: process.env.RADAR_CHROME || undefined })
  contexto = await browser.newContext({ locale: 'pt-BR', permissions: ['clipboard-read', 'clipboard-write'] })
  pagina = await contexto.newPage()
  pagina.on('pageerror', erro => erros.push(erro.message))
  if (capturas) await mkdir(capturas, { recursive: true })
})

after(async () => {
  await browser?.close()
  await servidor?.close()
  assert.deepEqual(erros, [])
})

async function abrir(rota, titulo) {
  const resposta = await pagina.goto(origem + rota)
  assert.equal(resposta.status(), 200)
  await pagina.getByRole('heading', { name: titulo, level: 1 }).waitFor()
}

async function verificarLayout(nome, largura) {
  await pagina.evaluate(() => document.fonts.ready)
  assert.equal(await pagina.evaluate(() => document.documentElement.scrollWidth), largura, `Rolagem da página em ${nome}`)
  await pagina.addScriptTag({ content: axe.source })
  const falhas = await pagina.evaluate(async () => (await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })).violations)
  assert.deepEqual(falhas.map(({ id, nodes }) => [id, nodes.map(n => n.target)]), [])
  if (capturas) await pagina.screenshot({ path: join(capturas, `${nome}-${largura}.png`) })
}

test('a capa alterna a arrecadação por exercício e conserva os cartões do mandato', async () => {
  for (const largura of tamanhos) {
    await pagina.setViewportSize({ width: largura, height: 1000 })
    await abrir('/', 'Radar Paulistana')
    const destaque = pagina.getByRole('region', { name: 'Quanto Paulistana arrecadou?' })
    await destaque.getByText(reais(orcamento.periodos[0].receita.realizada), { exact: true }).waitFor()
    assert.equal(await pagina.locator('.person-card').count() > 0, true)
    assert.match(await pagina.locator('.person-card').first().locator('dd').first().textContent(), /sess(ões|ão) \([\d,]+%\)/)
    await verificarLayout('inicio', largura)
    const vereadores = pagina.getByRole('region', { name: 'Vereadores', exact: true }).getByLabel('Ano')
    const anoMandato = await vereadores.inputValue()
    const anosFinanceiros = [...new Set(orcamento.periodos.map(p => p.ano))]
      .filter(ano => ano >= orcamento.periodos[0].ano - 5)
    const seletor = destaque.getByLabel('Exercício')
    assert.deepEqual(await seletor.locator('option').allTextContents(), anosFinanceiros.map(String))
    for (const ano of anosFinanceiros.slice(1)) {
      const periodo = orcamento.periodos.find(p => p.ano === ano)
      await seletor.selectOption(String(ano))
      await destaque.getByText(reais(periodo.receita.realizada), { exact: true }).waitFor()
      await destaque.getByText(periodo.bimestre === 6 ? /Exercício completo/ : /Receita acumulada no exercício/).waitFor()
      assert.match(await destaque.getByRole('link', { name: 'Ver orçamento' }).getAttribute('href'), new RegExp(`ano=${ano}`))
      assert.equal(await vereadores.inputValue(), anoMandato)
    }
    const votos = pagina.getByRole('region', { name: 'Como a Câmara vota?' })
    await votos.getByText('Não unânimes', { exact: true }).waitFor()
    assert.match(await votos.getByRole('link', { name: 'Explorar votações' }).getAttribute('href'), new RegExp(`ano=${anoMandato}`))
    if (capturas) await votos.screenshot({ path: join(capturas, `destaque-votacoes-${largura}.png`) })
  }
})

test('o orçamento muda de etapa, detalha funções e mantém fontes e compartilhamento', async () => {
  for (const largura of tamanhos) {
    await pagina.setViewportSize({ width: largura, height: 1000 })
    await abrir('/dinheiro-publico/orcamento?ano=2026&bimestre=5', 'Orçamento municipal')
    const area = pagina.locator('#despesas')
    await area.getByText('Educação', { exact: true }).waitFor()
    await area.getByLabel('Etapa da despesa').selectOption('empenhada')
    await area.getByText('Detalhar Educação', { exact: true }).click()
    await area.getByText('Ensino Fundamental', { exact: true }).waitFor()
    assert.match(await area.getByRole('link', { name: 'SICONFI · Anexo 02' }).getAttribute('href'), /tesouro\.gov\.br/)
    await pagina.getByText('Variação da receita', { exact: true }).waitFor()
    await pagina.getByRole('button', { name: 'Copiar link' }).click()
    await pagina.getByText('Link copiado', { exact: true }).waitFor()
    assert.match(await pagina.evaluate(() => navigator.clipboard.readText()), /etapa=empenhada/)
    await verificarLayout('orcamento', largura)
  }
  await abrir('/dinheiro-publico', 'Dinheiro público')
  const foto = pagina.locator('.finance-portrait img')
  await foto.waitFor()
  assert.equal(await foto.evaluate(img => getComputedStyle(img).filter), 'grayscale(1)')
})

test('votações mantém links antigos, filtros, matriz e os instrumentos documentados', async () => {
  for (const largura of tamanhos) {
    await pagina.setViewportSize({ width: largura, height: 1000 })
    await abrir('/votacoes?ano=2026', 'Votações')
    await pagina.getByRole('link', { name: 'Panorama', exact: true }).click()
    await pagina.getByText('Unanimidade registrada', { exact: true }).waitFor()
    await verificarLayout('panorama', largura)
    await pagina.getByRole('link', { name: 'Histórico', exact: true }).click()
    await pagina.getByRole('button', { name: 'Matriz nominal' }).click()
    const matriz = pagina.getByRole('region', { name: 'Tabela rolável de votações nominais' })
    await matriz.getByRole('button').first().click()
    await pagina.locator('.voto-selecionado').getByRole('link', { name: 'Ver registro oficial' }).waitFor()
    const pessoas = (await pagina.getByLabel('Primeiro vereador').locator('option').all()).slice(1)
    await pagina.getByLabel('Primeiro vereador').selectOption(await pessoas[0].getAttribute('value'))
    await pagina.getByLabel('Segundo vereador').selectOption(await pessoas[1].getAttribute('value'))
    await pagina.getByText('Votos iguais', { exact: true }).waitFor()
    await verificarLayout('matriz', largura)
    await pagina.locator('.voto-selecionado').getByRole('link', { name: 'Detalhes da votação' }).click()
    await pagina.getByRole('heading', { name: 'Resultado geral' }).waitFor()
    await pagina.getByRole('link', { name: 'Todas as votações' }).first().click()
    await pagina.getByLabel('Matéria votada').fill('termoimpossiveldetestes')
    await pagina.getByText('Nenhum resultado para esta seleção.', { exact: false }).waitFor()
  }
  await abrir('/camara-e-prefeitura', 'Como a Câmara vota?')
  await pagina.getByRole('heading', { name: 'Projetos enviados pelo Executivo' }).waitFor()
  await pagina.getByRole('heading', { name: 'Como a Câmara fiscaliza o Executivo?' }).waitFor()
})

test('o orçamento mostra carregamento, erro e recorte vazio', async () => {
  await pagina.route('**/dados/orcamento-*.json', async rota => {
    await new Promise(resolve => setTimeout(resolve, 450))
    await rota.fulfill({ status: 503 })
  })
  await abrir('/dinheiro-publico/orcamento', 'Orçamento municipal')
  await pagina.getByText('Carregando orçamento…', { exact: true }).waitFor()
  await pagina.getByText('Orçamento temporariamente indisponível.', { exact: false }).waitFor()
  await pagina.unroute('**/dados/orcamento-*.json')
  await pagina.getByRole('button', { name: 'Tentar novamente' }).click()
  await pagina.getByText('Visão geral', { exact: true }).waitFor()
  await abrir('/dinheiro-publico/orcamento?ano=1900', 'Orçamento municipal')
  await pagina.getByText('Sem dados validados neste exercício.', { exact: true }).waitFor()
})

test('as rotas anteriores e os perfis continuam acessíveis', async () => {
  await pagina.setViewportSize({ width: 390, height: 844 })
  await abrir('/', 'Radar Paulistana')
  const perfil = await pagina.locator('.person-card a').first().getAttribute('href')
  assert.equal((await pagina.goto(origem + perfil)).status(), 200)
  await pagina.getByRole('heading', { name: 'Como votou', exact: true }).waitFor()
  await pagina.getByRole('heading', { name: 'Atividade de fiscalização' }).waitFor()
  for (const [rota, titulo] of [
    ['/vereadores', 'Vereadores'], ['/propostas', 'Propostas'], ['/sessoes', 'Sessões'],
    ['/prefeitura', 'Prefeitura'], ['/comunidade', 'Minha comunidade'], ['/metodologia', 'Fontes e metodologia'],
  ]) await abrir(rota, titulo)
})
