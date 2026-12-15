import { Link } from 'react-router-dom'
import { camaraFinanceiro, dataBR, financeiroOficial, hoje, noExercicio, nomeProprio, ordenar, periodoFinanceiro, prefeitura, reais, repositorio, sapl, useDados, useHistoricoAtualizacao, useMetadata } from './dados'
import { Estado, Filtros, Fonte, PageTitle, Retrato, SectionTitle, Share, useFiltros } from './ui'

const regimento = 'https://www.paulistana.pi.leg.br/institucional/regimento-interno/regimento-interno-da-camara-municipal-de-paulistana-piaui/at_download/file#page=47'
const leiOrganica = 'https://www.paulistana.pi.leg.br/leis/lei-organica-municipal/lei-organica-municipal-2008/at_download/file'

export function Prefeitura() {
  const e = useDados('financeiro')
  if (!e.dados) return <Estado {...e} />
  const { pessoas, registros } = e.dados.financeiro
  const chefia = pessoas.filter(p => p.cargo === 'Prefeito' || p.cargo === 'Vice-prefeito')
  const secretarias = pessoas.filter(p => !chefia.includes(p)).sort((a,b) => ordenar(a.cargo,b.cargo))
  return <div className="wrap page">
    <PageTitle title="Prefeitura" description="Conheça os responsáveis pelo Executivo municipal a partir das fichas e páginas oficiais." />
    <div className="executive-grid">{chefia.map(p => <article className="executive" key={p.id}>
      <Retrato foto={p.foto} nome={p.nome} /><div><span className="subtle">{p.cargo}</span><h2>{p.nome}</h2>
        <p>{p.inicio ? `Início em ${dataBR(p.inicio)}.` : 'Data de início sem confirmação na ficha.'}</p>
        {registros.filter(r => r.pessoa === p.id && r.categoria === 'Subsídio legal').map(r =>
          <p key={r.id}><strong>{reais(r.centavos)}</strong> de subsídio mensal informado pelo TCE-PI ({periodoFinanceiro(r)}). <Fonte href={r.fonte}>Fonte</Fonte></p>)}
        <Fonte href={p.fonte}>Consultar perfil oficial</Fonte>
        {p.foto && <p className="small-note">Retrato do cadastro histórico da Câmara.</p>}</div>
    </article>)}</div>
    <section className="section"><SectionTitle title="Secretarias municipais">Responsáveis apresentados no portal da Prefeitura. As datas de nomeação e exoneração dependem dos atos oficiais.</SectionTitle>
      {secretarias.length > 0 && <ul className="plain-list">{secretarias.map(p => <li key={p.id}><span><strong>{p.cargo}</strong><br />{nomeProprio(p.nome)}</span><Fonte href={p.fonte}>Fonte institucional</Fonte></li>)}</ul>}
      <Fonte href={`${prefeitura}secretarias`}>Consultar o diretório de secretarias</Fonte>
    </section>
    <section className="section"><SectionTitle title="Remuneração e despesas" link="/dinheiro-publico" label="Dinheiro público">Consulte as categorias com dados verificados e os links para o SAGRES.</SectionTitle>
      {registros.some(r => r.categoria.startsWith('Remuneração')) ? <Link to="/dinheiro-publico?categoria=Remunera%C3%A7%C3%A3o+bruta+paga">Ver pagamentos documentados</Link> : <p className="notice">Série de remuneração individual ainda sem validação.</p>}
    </section><Share />
  </div>
}

export function FinanceiroPage() {
  const e = useDados('financeiro')
  const f = useFiltros()
  if (!e.dados) return <Estado {...e} />
  const { registros, pessoas, cobertura } = e.dados.financeiro
  const prefeito = pessoas.find(p => p.cargo === 'Prefeito' && !p.fim)
  const data = hoje()
  const salario = prefeito && registros.find(r => r.pessoa === prefeito.id && r.categoria === 'Subsídio legal'
    && noExercicio(r, data.slice(0, 4)) && (!r.vigenciaInicio || r.vigenciaInicio <= data)
    && (!r.vigenciaFim || r.vigenciaFim >= data))
  const lista = registros.filter(r => noExercicio(r, f.valor('ano'))
    && (!f.valor('categoria') || r.categoria === f.valor('categoria'))
    && (!f.valor('entidade') || r.entidade === f.valor('entidade')))
  const categorias = [...new Set(registros.map(r => r.categoria))].sort(ordenar)
  const comparaveis = lista.every(r => r.categoria === lista[0]?.categoria && r.ano === lista[0]?.ano && r.competencia === lista[0]?.competencia)
  const max = Math.max(0, ...lista.map(r => r.centavos))
  return <div className="wrap page">
    <PageTitle title="Dinheiro público" description="Consulte valores documentados, o período de referência e o significado de cada categoria." />
    <section className="finance-intro"><div><h2>Orçamento municipal</h2><p>Arrecadação, execução e despesas por função.</p></div><Link className="button" to="/dinheiro-publico/orcamento">Consultar orçamento</Link></section>
    {prefeito && salario && <section className="finance-highlight" aria-labelledby="salario-prefeito">
      <div className="finance-heading"><div className="finance-portrait"><Retrato foto={prefeito.foto} nome={prefeito.nome} /></div><div><h2 id="salario-prefeito">Salário mensal previsto do prefeito</h2><p>{prefeito.nome}</p></div></div>
      <div className="finance-figure"><strong>{reais(salario.centavos)}</strong><p>Subsídio do cargo para {periodoFinanceiro(salario)}</p><p className="finance-coverage">Os pagamentos individuais ainda não foram confirmados.</p><div className="finance-links"><Fonte href={salario.fonte}>Fonte oficial</Fonte></div></div>
    </section>}
    <section className="finance-intro"><div><h2>{cobertura.remuneracao === 'disponivel' ? 'Pagamentos individuais documentados' : 'Subsídios previstos para 2025–2028'}</h2>
      {cobertura.remuneracao === 'disponivel' ? <p>Consulte as competências disponíveis no filtro abaixo.</p> : <p>O TCE-PI registra os subsídios mensais previstos para prefeito, vice e vereador. A série de pagamentos individuais ainda não foi confirmada.</p>}
      <Fonte href={financeiroOficial}>Consultar a fonte municipal</Fonte></div><Link to="/metodologia#metodo-financeiro" className="text-link">Como os valores são tratados</Link></section>
    <section className="section"><SectionTitle title="Valores documentados">Dotação inicial é o valor autorizado no orçamento. Empenhos, liquidações e pagamentos medem etapas distintas da execução.</SectionTitle>
      <Filtros filtros={f} campos={[
        { chave: 'ano', label: 'Exercício', opcoes: [...new Set(registros.map(r => String(r.ano)))].sort().reverse() },
        { chave: 'categoria', label: 'Categoria', opcoes: categorias },
        { chave: 'entidade', label: 'Órgão ou unidade', opcoes: [...new Set(registros.map(r => r.entidade))].sort(ordenar) },
      ]} />
      {comparaveis && max > 0 && lista.length > 1 && <ul className="bars finance-bars" aria-label="Comparação de valores na mesma categoria e exercício">{lista.map(r => <li key={r.id}><span>{r.entidade}</span><meter value={Math.max(0,r.centavos)} max={max} aria-label={r.entidade} /><strong>{reais(r.centavos)}</strong></li>)}</ul>}
      {lista.length > 0 ? <div className="table-wrap"><table><caption>Valores oficiais do recorte selecionado</caption><thead><tr><th scope="col">Órgão ou pessoa</th><th scope="col">Categoria</th><th scope="col">Período</th><th scope="col">Valor</th><th scope="col">Documento</th></tr></thead>
        <tbody>{lista.map(r => <tr key={r.id}><th scope="row">{pessoas.find(p => p.id === r.pessoa)?.nome || r.entidade}</th><td>{r.categoria}</td><td>{periodoFinanceiro(r)}</td><td className="amount">{reais(r.centavos)}{r.categoria === 'Subsídio legal' && ' / mês'}</td><td><Fonte href={r.fonte}>{r.documento}</Fonte></td></tr>)}</tbody>
      </table></div> : <p className="notice" role="status">Nenhum registro financeiro validado para esse recorte.</p>}
    </section>
    <section className="detail-section"><h2>Portais oficiais</h2><div className="actions"><Fonte href={financeiroOficial}>SAGRES da Prefeitura</Fonte><Fonte href={camaraFinanceiro}>Transparência da Câmara</Fonte><Fonte href="https://www.tcepi.tc.br/portaldacidadania/">Portal da Cidadania do TCE-PI</Fonte></div></section>
    <Share />
  </div>
}

export function Metodologia() {
  const e = useMetadata()
  const historico = useHistoricoAtualizacao()
  const legislativo = e.dados?.legislativo
  const financeiro = e.dados?.financeiro
  return <div className="wrap page detail">
    <PageTitle title="Fontes e metodologia" description="Como os registros são coletados e o que é possível saber com a cobertura atual." />
    <nav className="anchor-nav" aria-label="Seções da metodologia"><a href="#cobertura">Cobertura</a><a href="#camara">Câmara</a><a href="#metodo-votacoes">Votações</a><a href="#o-que-um-vereador-faz">O que um vereador faz?</a><a href="#metodo-financeiro">Finanças</a><a href="#correcoes">Correções</a></nav>
    <section className="detail-section" id="cobertura"><h2>Qualidade e atualização dos dados</h2>
      <p>A rotina foi configurada para consultar o SAPL uma vez ao dia, a partir das 05h de Brasília. O histórico de execução mostra a última tentativa e o resultado das rotinas. A data ao lado de cada fonte se refere à versão publicada.</p>
      <div className="actions"><Fonte href={`${repositorio}/actions/workflows/atualizar-dados.yml`}>Ver tentativas e resultados</Fonte><Fonte href="/dados/metadata.json">Índice de dados em JSON</Fonte></div>
      <dl className="facts">
        <div><dt>Última tentativa no Actions</dt><dd>{historico.dados?.tentativa ? dataBR(historico.dados.tentativa.run_started_at) : historico.erro ? 'Histórico indisponível' : historico.dados ? 'Sem execução publicada' : 'Consultando…'}</dd></div>
        <div><dt>Última rotina concluída com sucesso</dt><dd>{historico.dados?.sucesso ? dataBR(historico.dados.sucesso.updated_at) : historico.erro ? 'Histórico indisponível' : historico.dados ? 'Sem execução bem-sucedida publicada' : 'Consultando…'}</dd></div>
      </dl>
      {e.erro && <p role="status">O índice de dados não carregou. <button type="button" className="quiet" onClick={e.tentar}>Tentar novamente</button></p>}
      {!legislativo && !e.erro && <p role="status">Consultando o índice de dados…</p>}
      {legislativo && <dl className="facts">
        <div><dt>Última publicação legislativa validada</dt><dd>{dataBR(legislativo.publicado)}</dd></div>
        <div><dt>Coleta da versão publicada</dt><dd>{dataBR(legislativo.coleta)}</dd></div>
        <div><dt>Última publicação financeira validada</dt><dd>{dataBR(financeiro?.publicado)}</dd></div>
        <div><dt>Última publicação orçamentária validada</dt><dd>{dataBR(e.dados?.orcamento?.publicado)}</dd></div>
        <div><dt>Matérias legislativas</dt><dd>{legislativo.contagens.materias} · {intervalo(legislativo.periodo?.materias)}</dd></div>
        <div><dt>Sessões registradas</dt><dd>{legislativo.contagens.sessoes} · {intervalo(legislativo.periodo?.sessoes)}</dd></div>
        <div><dt>Votações registradas</dt><dd>{legislativo.contagens.votacoes} · {intervalo(legislativo.periodo?.votacoes)}</dd></div>
      </dl>}
      <ul className="definition-list"><li><strong>Zero confirmado</strong> a fonte consultada retornou uma lista vazia.</li><li><strong>Sem informação</strong> faltam campos ou registros no recorte.</li><li><strong>Fonte indisponível</strong> a consulta falhou e o Radar mantém a última versão validada.</li><li><strong>Não coletado</strong> a categoria ainda não tem uma leitura automatizada ou revisada.</li><li><strong>Não se aplica</strong> o dado não corresponde à modalidade, como votos individuais em votação simbólica.</li></ul>
    </section>
    <section className="detail-section" id="camara"><h2>Câmara Municipal</h2>
      <p>O SAPL fornece os registros de parlamentares, matérias, tramitações, sessões e votações. Cada matéria conta uma vez nos totais da Câmara. A mesma matéria aparece nos perfis de todos os coautores identificados.</p>
      <p>O cadastro do SAPL informa 2029 como fim da 20ª legislatura, enquanto fichas institucionais descrevem o ciclo 2025–2028. A lista usa a legislatura registrada e o perfil preserva as datas de origem para conferência.</p>
      <p>Na busca por comunidade, o Radar aplica regras às ementas, usa um dicionário local e identifica menções. Um pedido registrado pode tratar de um trecho ou etapa diferente de outros da mesma localidade.</p>
      <p>Consideramos sessões com início ou fim registrado. Para cada titular, a cobertura usa a legislatura e as datas do mandato. As listas de presença da abertura e da ordem do dia são exibidas separadamente. Sem registro individual, a situação fica em aberto. A rota de afastamentos verificada não existe, e a de justificativas retornou zero registros.</p>
      <p>O placar vem do cadastro da votação. O Radar mostra nomes apenas para votações registradas como nominais e sinaliza, no perfil, votos identificados sem presença nas duas listas da sessão.</p>
      <div className="actions"><Fonte href={sapl}>Abrir SAPL</Fonte><Fonte href={`${repositorio}/blob/main/docs/auditoria-fontes.md`}>Ler a auditoria técnica</Fonte></div>
    </section>
    <section className="detail-section" id="metodo-votacoes"><h2>Como analisamos as votações</h2>
      <p>A unidade de análise é o evento cadastrado no SAPL. Dois turnos da mesma matéria podem produzir dois eventos. Na votação nominal, reconciliamos votos individuais distintos com o placar. Na simbólica, a unanimidade só entra no cálculo quando o próprio resultado a declara.</p>
      <p>O denominador soma as votações unânimes, divergentes e com abstenções. Registros inconclusivos e atos sem votação efetiva ficam fora da taxa. A concordância entre dois vereadores usa somente eventos nominais validados com Sim, Não ou Abstenção de ambos e exibe percentual a partir de cinco eventos comparáveis.</p>
      <p>O art. 146 do Regimento prevê voto de quem preside em caso de empate no plenário, eleição da Mesa e votações secretas. O art. 18 prevê a substituição pelo vice em faltas e impedimentos. O art. 60 da Lei Orgânica trata do impedimento por interesse pessoal ou familiar.</p>
      <p>O SAPL registra a presidência em parte das sessões. O motivo da falta de voto individual fica em aberto quando o registro não documenta o que ocorreu naquele evento.</p>
      <div className="actions"><Fonte href={leiOrganica}>Lei Orgânica Municipal</Fonte><Fonte href={regimento}>Regimento Interno</Fonte><Fonte href={`${repositorio}/blob/main/docs/auditoria-votacoes.md`}>Auditoria das votações</Fonte></div>
    </section>
    <section className="detail-section" id="o-que-um-vereador-faz"><h2>O que um vereador faz?</h2>
      <p>Os vereadores representam os moradores, propõem e votam normas municipais e fiscalizam a administração. O Executivo prepara as propostas de orçamento e executa as políticas e obras públicas. A Câmara discute, pode propor emendas nos limites legais, vota o orçamento e acompanha sua execução.</p>
      <p>Os requerimentos registram solicitações, como melhorias, documentos ou informações. Depois da votação, o atendimento depende de providências da autoridade responsável. Comissões analisam propostas e podem investigar fatos específicos. Audiências públicas permitem ouvir moradores e órgãos públicos.</p>
      <p>Na fiscalização das contas anuais do prefeito, o Tribunal de Contas auxilia a Câmara com um parecer prévio. A Câmara julga essas contas. Para afastar o parecer, a Constituição exige a decisão de dois terços dos membros.</p>
      <p>Uma votação favorável pode coexistir com pedidos de informação e outras ações de fiscalização. Uma votação contrária, sozinha, registra divergência naquele evento. A unanimidade pode decorrer de consenso ou de negociação prévia. O SAPL registra o resultado e deixa em aberto as motivações dos parlamentares.</p>
      <div className="actions"><Fonte href="https://www.planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm">Constituição Federal · arts. 29, 31 e 165</Fonte><Fonte href={leiOrganica}>Lei Orgânica Municipal · arts. 51, 55–65</Fonte></div>
    </section>
    <section className="detail-section" id="metodo-financeiro"><h2>Como tratamos os valores financeiros</h2>
      <p>O módulo financeiro distingue dotação, subsídio previsto em lei, valores brutos e líquidos pagos, diárias e demais categorias. As dotações vêm da LOA de 2026. A relação de pagamentos de maio de 2026 fornece um total consolidado do município. O exercício de 2025 inclui encargos patronais da DCA.</p>
      <p>Os subsídios mensais para 2025–2028 vêm do levantamento TC/014150/2024. A consulta não encontrou uma série de pagamentos individuais. A tabela preserva o período da fonte e não calcula um acumulado por multiplicação de meses.</p>
      <p>O acompanhamento do orçamento usa o RREO do SICONFI. Os totais são acumulados de janeiro até o último mês do relatório e excluem operações intraorçamentárias. A evolução compara meses equivalentes. Para as receitas vinculadas, usamos quadros específicos do RREO conferidos no TCE-PI.</p>
      <div className="actions"><Fonte href={financeiroOficial}>SAGRES da Prefeitura</Fonte><Fonte href={camaraFinanceiro}>Transparência da Câmara</Fonte><Fonte href={`${repositorio}/blob/main/docs/auditoria-orcamento.md`}>Auditoria do orçamento</Fonte></div>
    </section>
    <section className="detail-section" id="correcoes"><h2>Correções e código aberto</h2>
      <p>Ao informar um problema, inclua o link no Radar, o registro oficial e o trecho que precisa de revisão.</p>
      <div className="actions"><Fonte href={`${repositorio}/issues/new`}>Informar um erro</Fonte><Fonte href={repositorio}>Ver código-fonte</Fonte></div>
    </section><Share />
  </div>
}

function intervalo(datas?: [string,string] | null) {
  return datas ? `${dataBR(datas[0])} a ${dataBR(datas[1])}` : 'Período sem informação'
}
