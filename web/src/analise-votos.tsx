import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dataBR, nomeProprio, normalizar, numeroBR, ordenar, tituloMateria, type Analise, type ClasseVoto, type Materia, type Vereador, type Votacao } from './dados'
import { Fonte, Resultados, SectionTitle } from './ui'

export const classesVoto: Record<ClasseVoto, string> = {
  favoravel: 'Unânime favorável', contraria: 'Unânime contrária', divergente: 'Não unânime',
  abstencao: 'Com abstenção', 'sem-votacao': 'Sem votação efetiva', insuficiente: 'Dados insuficientes',
}
const pct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 })
const percentual = (n: number, total: number) => total ? pct.format(n / total) : 'Sem dados suficientes'
const quantidade = (n: number, total: number) => `${numeroBR(n)} de ${numeroBR(total)} votações analisáveis`

function resumo(c: Partial<Record<ClasseVoto, number>>) {
  const unanimes = (c.favoravel ?? 0) + (c.contraria ?? 0)
  const divergentes = (c.divergente ?? 0) + (c.abstencao ?? 0)
  return { unanimes, divergentes, analisaveis: unanimes + divergentes }
}

export function DestaqueVotos({ ano, analise }: { ano: string; analise?: Analise }) {
  const contagem = analise?.anos[ano] ?? {}
  const r = resumo(contagem)
  const total = Object.values(contagem).reduce((soma, valor) => soma + valor, 0)
  return <section className="section voto-destaque" aria-labelledby="titulo-voto-destaque">
    <div className="voto-destaque-intro">
      <h2 id="titulo-voto-destaque">Como a Câmara vota?</h2>
      <p>{ano} · {numeroBR(r.analisaveis)} de {numeroBR(total)} votações registradas puderam ser analisadas.</p>
      <Link className="button outline" to={`/votacoes?aba=panorama&ano=${ano}`}>Explorar votações <ArrowUpRight aria-hidden="true" /></Link>
    </div>
    <div className="voto-destaque-dados">
      {r.analisaveis > 0 ? <>
        <dl>
          <div><dt>Unânimes</dt><dd><strong>{percentual(r.unanimes, r.analisaveis)}</strong><span>{numeroBR(r.unanimes)} {r.unanimes === 1 ? 'votação' : 'votações'}</span></dd></div>
          <div><dt>Não unânimes</dt><dd><strong>{percentual(r.divergentes, r.analisaveis)}</strong><span>{numeroBR(r.divergentes)} {r.divergentes === 1 ? 'votação' : 'votações'}</span></dd></div>
        </dl>
        <div className="voto-destaque-barra" aria-hidden="true"><span style={{ width: `${r.unanimes / r.analisaveis * 100}%` }} /></div>
      </> : <p>Sem dados suficientes para calcular a unanimidade neste exercício.</p>}
    </div>
  </section>
}

export function PanoramaVotos({ votos, historico, analise }: { votos: Votacao[]; historico: Votacao[]; analise: Analise }) {
  const contagem = (lista: Votacao[]) => lista.reduce<Partial<Record<ClasseVoto, number>>>((acc, v) => {
    const classe = analise.eventos[v.id]?.classe ?? 'insuficiente'
    acc[classe] = (acc[classe] ?? 0) + 1
    return acc
  }, {})
  const c = contagem(votos)
  const r = resumo(c)
  const anos = [...new Set(historico.flatMap(v => v.data ? [v.data.slice(0, 4)] : []))].sort().reverse()
  const primeiroAno = Object.keys(analise.anos).sort()[0]
  const ultimoAnoSemDados = Number(primeiroAno) - 1
  return <>
    <section className="observatorio-resumo" aria-labelledby="resumo-votacoes">
      <div className="observatorio-taxa"><h2 id="resumo-votacoes">Unanimidade registrada</h2><strong>{percentual(r.unanimes, r.analisaveis)}</strong><p>{quantidade(r.unanimes, r.analisaveis)}</p>
        {r.analisaveis > 0 && <span className="orc-track" aria-hidden="true"><span style={{ width: `${r.unanimes / r.analisaveis * 100}%` }} /></span>}
      </div>
      <dl className="facts voto-facts">
        {([
          ['Não unânimes', r.analisaveis ? `${percentual(r.divergentes, r.analisaveis)} · ${r.divergentes} de ${r.analisaveis}` : 'Sem dados suficientes'],
          ['Votações registradas', votos.length], ['Votações analisáveis', r.analisaveis],
          ['Com abstenção', c.abstencao ?? 0],
          ['Dados insuficientes', c.insuficiente ?? 0], ['Sem votação efetiva', c['sem-votacao'] ?? 0],
          ['Nominais', votos.filter(v => v.modalidade === 'Nominal').length],
          ['Simbólicas', votos.filter(v => v.modalidade === 'Simbólica').length],
        ] as const).map(([label, n]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}
      </dl>
    </section>
    <p className="small-note">Unanimidade nominal considera os votos registrados e reconciliados com o placar. Na votação simbólica, vale o resultado coletivo expresso no SAPL. As votações com abstenção entram no grupo não unânime.</p>
    <section className="detail-section"><SectionTitle title="Unanimidade ao longo do tempo">Cada linha compara as votações classificáveis do ano, incluindo dados parciais no ano corrente.</SectionTitle>
      {anos.length ? <div className="table-wrap"><table><caption>Classificação anual · SAPL</caption><thead><tr><th scope="col">Ano</th><th scope="col">Registradas</th><th scope="col">Unânimes</th><th scope="col">Não unânimes</th><th scope="col">Analisáveis</th><th scope="col">Fora do cálculo</th><th scope="col">% unânimes</th></tr></thead>
        <tbody>{anos.map(ano => {
          const eventos = historico.filter(v => v.data?.startsWith(ano))
          const anual = resumo(contagem(eventos))
          return <tr key={ano}><th scope="row"><Link to={`?aba=panorama&ano=${ano}`}>{ano}</Link></th><td>{eventos.length}</td><td>{anual.unanimes}</td><td>{anual.divergentes}</td><td>{anual.analisaveis}</td><td>{eventos.length - anual.analisaveis}</td><td>{percentual(anual.unanimes, anual.analisaveis)}</td></tr>
        })}</tbody>
        {ultimoAnoSemDados >= 1997 && <tfoot><tr><th scope="row">{ultimoAnoSemDados === 1997 ? '1997' : `1997–${ultimoAnoSemDados}`}</th><td colSpan={6}>Sem registros de votação disponíveis no acervo consultado.</td></tr></tfoot>}
      </table></div> : <p className="notice">Sem dados para este recorte.</p>}
    </section>
  </>
}

export function Instrumentos({ instrumentos, analise }: { instrumentos: Materia[]; analise: Analise }) {
  return <Resultados itens={instrumentos} pagina={6} rotulo="instrumentos identificados" render={m => <article className="record compact" key={m.id}>
    <p className="record-meta">{analise.instrumentos[m.id]} · {dataBR(m.data)}</p>
    <h3><Link to={`/propostas/${m.id}`}>{tituloMateria(m)}</Link></h3><p>{m.ementa}</p><Fonte href={m.documento || m.fonte}>Documento oficial</Fonte>
  </article>} />
}

export function CamaraPrefeitura({ materias, votos, analise }: { materias: Materia[]; votos: Votacao[]; analise: Analise }) {
  const [situacao, setSituacao] = useState('')
  const [origem, setOrigem] = useState('')
  const [instrumento, setInstrumento] = useState('')
  const origens = ['Executivo', 'Vereadores', 'Mesa Diretora', 'Comissões', 'Iniciativa popular', 'Coautoria entre origens', 'Outros autores', 'Autoria não identificada']
  const projetos = materias.filter(m => analise.projetosExecutivo[m.id])
  const estados = ['Aprovado', 'Aprovado com alterações', 'Rejeitado', 'Retirado ou arquivado', 'Em tramitação', 'Sem situação conclusiva']
  const fiscalizacao = materias.filter(m => analise.instrumentos[m.id])
  const tiposFiscalizacao = [...new Set(fiscalizacao.map(m => analise.instrumentos[m.id]))].sort(ordenar)
  const votosExecutivo = votos.filter(v => v.materia !== null && analise.origens[v.materia] === 'Executivo')
  const classesExecutivo = votosExecutivo.reduce<Partial<Record<ClasseVoto, number>>>((acc, v) => {
    const classe = analise.eventos[v.id]?.classe ?? 'insuficiente'
    acc[classe] = (acc[classe] ?? 0) + 1
    return acc
  }, {})
  const totais = resumo(classesExecutivo)
  return <>
    <section className="detail-section"><SectionTitle title="Quem apresenta as matérias?">Cada matéria conta uma vez. A origem vem da autoria cadastrada no SAPL.</SectionTitle>
      <ul className="orc-bars">{origens.map(nome => {
        const n = materias.filter(m => analise.origens[m.id] === nome).length
        return <li key={nome}><div><button className="origem-link" type="button" aria-pressed={origem === nome} onClick={() => setOrigem(origem === nome ? '' : nome)}>{nome}</button><strong>{n}</strong></div>
          <span className="orc-track" aria-hidden="true"><span style={{ width: `${materias.length ? n / materias.length * 100 : 0}%` }} /></span></li>
      })}</ul>
      {origem && <Resultados itens={materias.filter(m => analise.origens[m.id] === origem)} pagina={5} render={m => <article className="record compact" key={m.id}>
        <h3><Link to={`/propostas/${m.id}`}>{tituloMateria(m)}</Link></h3><p>{m.ementa}</p>{m.autores.length > 1 && <p className="small-note">Coautoria registrada</p>}
      </article>} />}
      <p className="small-note">Projetos propõem normas. Requerimentos e indicações formalizam pedidos e sugestões. Moções registram manifestações da Câmara.</p>
    </section>
    <section className="detail-section"><SectionTitle title="Como são votadas as propostas da Prefeitura?">Os projetos são agrupados pela data de apresentação. O quadro de votações usa a data de cada evento, incluindo turnos distintos.</SectionTitle>
      <h3>Projetos enviados pelo Executivo</h3><p>{projetos.length} projetos encontrados. A situação vem da tramitação e das normas vinculadas.</p>
      <dl className="facts voto-facts">{estados.map(estado => <div key={estado}><dt>{estado}</dt><dd>{projetos.filter(m => analise.projetosExecutivo[m.id] === estado).length}</dd></div>)}</dl>
      <div className="filters"><label>Situação do projeto<select value={situacao} onChange={e => setSituacao(e.target.value)}><option value="">Todas</option>{estados.map(estado => <option key={estado}>{estado}</option>)}</select></label></div>
      <Resultados itens={projetos.filter(m => !situacao || analise.projetosExecutivo[m.id] === situacao)} pagina={5} render={m => <article className="record compact" key={m.id}>
        <p className="record-meta">{analise.projetosExecutivo[m.id]} · {dataBR(m.data)}</p><h3><Link to={`/propostas/${m.id}`}>{tituloMateria(m)}</Link></h3><p>{m.ementa}</p><Fonte href={m.documento || m.fonte} />
      </article>} />
      <h3 className="section">Votações de matérias do Executivo</h3>
      <dl className="facts voto-facts">{([
        ['Eventos registrados', votosExecutivo.length], ['Unânimes', totais.unanimes], ['Não unânimes', totais.divergentes],
        ['Com abstenção, dentro das não unânimes', classesExecutivo.abstencao ?? 0], ['Dados insuficientes', classesExecutivo.insuficiente ?? 0],
      ] as const).map(([label, n]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
    </section>
    <section className="detail-section"><SectionTitle title="Como a Câmara fiscaliza o Executivo?">Instrumentos de fiscalização identificados pela espécie da matéria e pela ementa oficial. A lista depende da cobertura do SAPL.</SectionTitle>
      {tiposFiscalizacao.length > 0 ? <><div className="filters"><label>Instrumento de fiscalização<select value={instrumento} onChange={e => setInstrumento(e.target.value)}><option value="">Todos</option>{tiposFiscalizacao.map(tipo => <option key={tipo} value={tipo}>{tipo} · {fiscalizacao.filter(m => analise.instrumentos[m.id] === tipo).length}</option>)}</select></label></div>
        <Instrumentos instrumentos={fiscalizacao.filter(m => !instrumento || analise.instrumentos[m.id] === instrumento)} analise={analise} /></> : <p className="notice">Nenhum instrumento localizado nas matérias deste recorte.</p>}
    </section>
  </>
}

export function estadoVoto(v: Votacao, id: number) {
  if (v.modalidade !== 'Nominal') return 'Votação não nominal'
  const voto = normalizar(v.votos.find(([p]) => p === id)?.[1] ?? '')
  return ({ sim: 'Sim', nao: 'Não', abstencao: 'Abstenção', 'nao votou': 'Não participou', ausente: 'Ausência documentada', impedido: 'Impedido' } as Record<string, string>)[voto] ?? 'Sem voto registrado'
}

const marcas: Record<string, [string, string]> = {
  Sim: ['S', 'sim'], Não: ['N', 'nao'], Abstenção: ['A', 'abstencao'], 'Sem voto registrado': ['—', 'sem'],
  'Não participou': ['NP', 'sem'], 'Ausência documentada': ['AU', 'sem'], Impedido: ['I', 'sem'],
}

export function MatrizVotos({ votos, pessoas, materias, analise }: { votos: Votacao[]; pessoas: Vereador[]; materias: Map<number, Materia>; analise: Analise }) {
  const [celula, setCelula] = useState<{ id: number; pessoa: number }>()
  const [limite, setLimite] = useState(20)
  const [primeiro, setPrimeiro] = useState('')
  const [segundo, setSegundo] = useState('')
  const nominais = votos.filter(v => v.modalidade === 'Nominal')
  const ids = new Set(nominais.flatMap(v => v.votos.map(([id]) => id)))
  const vereadores = pessoas.filter(p => ids.has(p.id) || p.mandatos.some(m => nominais.some(v => {
    return m.legislatura === analise.eventos[v.id]?.legislatura && !!v.data
      && (!m.inicio || m.inicio <= v.data) && (!m.fim || m.fim >= v.data)
  }))).sort((a, b) => ordenar(nomeProprio(a.nome), nomeProprio(b.nome)))
  const v = nominais.find(v => v.id === celula?.id)
  const p = vereadores.find(p => p.id === celula?.pessoa)
  const materia = (v: Votacao) => v.materia === null ? undefined : materias.get(v.materia)
  const rotulo = (v: Votacao) => {
    const m = materia(v)
    return m ? tituloMateria(m) : 'Votação sem matéria identificada'
  }
  const a = vereadores.find(p => String(p.id) === primeiro)
  const b = vereadores.find(p => String(p.id) === segundo)
  const validos = ['Sim', 'Não', 'Abstenção']
  let iguais = 0
  let diferentes = 0
  if (a && b && a !== b) for (const v of nominais) {
    if (analise.eventos[v.id]?.classe === 'insuficiente') continue
    const um = estadoVoto(v, a.id)
    const outro = estadoVoto(v, b.id)
    if (validos.includes(um) && validos.includes(outro)) {
      if (um === outro) iguais += 1
      else diferentes += 1
    }
  }
  const datas = nominais.flatMap(v => v.data ? [v.data] : []).sort()
  if (!nominais.length) return <p className="notice" role="status">Nenhuma votação nominal para esta seleção.</p>
  return <section className="matriz" aria-labelledby="titulo-matriz">
    <h2 id="titulo-matriz">Matriz de votações nominais</h2>
    <p>{nominais.length} votações no recorte. Deslize a tabela para ver mais vereadores e selecione uma célula para consultar o registro.</p>
    <ul className="voto-legenda" aria-label="Legenda">{Object.entries(marcas).map(([estado, [sigla, classe]]) => <li key={estado}><span className={`marca-voto marca-${classe}`}>{sigla}</span> {estado}</li>)}</ul>
    {v && p && <div className="voto-selecionado" role="status"><strong>{nomeProprio(p.nome)} · {estadoVoto(v, p.id)}</strong><p>{rotulo(v)} · {dataBR(v.data)} · {v.resultado || 'Sem resultado informado'}</p><Fonte href={v.fonte} /><Link className="text-link" to={`/votacoes/${v.id}`}>Detalhes da votação</Link></div>}
    <div className="table-wrap matriz-scroll" tabIndex={0} role="region" aria-label="Tabela rolável de votações nominais"><table>
      <caption>Votos por evento e vereador</caption><thead><tr><th scope="col">Matéria e data</th>{vereadores.map(p => <th scope="col" key={p.id}>{nomeProprio(p.nome)}</th>)}</tr></thead>
      <tbody>{nominais.slice(0, limite).map(v => <tr key={v.id}><th scope="row"><Link to={`/votacoes/${v.id}`}>{rotulo(v)}</Link><small>{dataBR(v.data)}{v.turno ? ` · ${v.turno}º turno` : ''}</small></th>{vereadores.map(p => {
        const estado = estadoVoto(v, p.id)
        const [sigla, classe] = marcas[estado] ?? marcas['Sem voto registrado']
        return <td key={p.id}><button type="button" className={`marca-voto marca-${classe}`} aria-label={`${nomeProprio(p.nome)} · ${estado} · ${rotulo(v)}`} aria-pressed={celula?.id === v.id && celula.pessoa === p.id} onClick={() => setCelula({ id: v.id, pessoa: p.id })}>{sigla}</button></td>
      })}</tr>)}</tbody>
    </table></div>
    {nominais.length > limite && <button type="button" className="quiet more" onClick={() => setLimite(n => n + 20)}>Ver mais votações nominais</button>}
    <section className="detail-section"><SectionTitle title="Concordância entre vereadores">Compare votos nominais válidos no mesmo evento. Abstenções iguais contam como concordância.</SectionTitle>
      <div className="filters">{([[primeiro, setPrimeiro, 'Primeiro vereador'], [segundo, setSegundo, 'Segundo vereador']] as const).map(([valor, definir, nome]) => <label key={nome}>{nome}<select value={valor} onChange={e => definir(e.target.value)}><option value="">Selecione</option>{vereadores.map(p => <option key={p.id} value={p.id}>{nomeProprio(p.nome)}</option>)}</select></label>)}</div>
      {a && b && a !== b && <><p className="small-note">{datas.length ? `${dataBR(datas[0])} a ${dataBR(datas[datas.length - 1])}` : 'Período sem data informada'}</p><dl className="facts voto-facts">
        <div><dt>Votações comparáveis</dt><dd>{iguais + diferentes}</dd></div><div><dt>Votos iguais</dt><dd>{iguais}</dd></div><div><dt>Votos diferentes</dt><dd>{diferentes}</dd></div><div><dt>Concordância</dt><dd>{iguais + diferentes >= 5 ? percentual(iguais, iguais + diferentes) : 'Amostra inferior a 5 votações'}</dd></div>
      </dl></>}
    </section>
  </section>
}
