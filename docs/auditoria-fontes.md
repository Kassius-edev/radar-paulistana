# Auditoria das fontes públicas

Verificação direta em 14 de dezembro de 2026. As contagens abaixo são os totais informados na primeira página de cada recurso.

## SAPL da Câmara

[API pública](https://sapl.paulistana.pi.leg.br/api/), sem credenciais. JSON com `pagination` e `results`. Página padrão de 10 itens. `page_size=100` foi aceito e `500` retornou 100. `o=id` estabilizou a paginação que repetia registros em autorias e presenças. `ordering=id` não resolveu. O filtro `sessao_plenaria=33` em presença retornou 10 registros. O coletor usa o número de página no mesmo endpoint HTTPS e confere os totais. Limite oficial de requisições e uma estratégia incremental com detecção de exclusões ainda sem confirmação. A coleta sequencial respeita 429/Retry-After.

| Recurso | Endpoint | HTTP | Formato | Total | Estado |
|---|---|---:|---|---:|---|
| pessoas | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/parlamentar/) | 200 | application/json | 15 | Funcionando |
| mandatos | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/mandato/) | 200 | application/json | 44 | Funcionando |
| legislaturas | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/legislatura/) | 200 | application/json | 4 | Funcionando |
| anos_legislativos | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/sessaolegislativa/) | 200 | application/json | 7 | Funcionando |
| filiacoes | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/filiacao/) | 200 | application/json | 30 | Funcionando |
| partidos | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/partido/) | 200 | application/json | 36 | Funcionando |
| mesa | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/composicaomesa/) | 200 | application/json | 19 | Funcionando |
| cargos | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/cargomesa/) | 200 | application/json | 5 | Funcionando |
| afastamentos | [Consulta](https://sapl.paulistana.pi.leg.br/api/parlamentares/afastamentoparlamentar/) | 404 | — | — | Rota inexistente |
| autores | [Consulta](https://sapl.paulistana.pi.leg.br/api/base/autor/) | 200 | application/json | 27 | Funcionando |
| tipos_materia | [Consulta](https://sapl.paulistana.pi.leg.br/api/materia/tipomaterialegislativa/) | 200 | application/json | 24 | Funcionando |
| materias | [Consulta](https://sapl.paulistana.pi.leg.br/api/materia/materialegislativa/) | 200 | application/json | 701 | Funcionando |
| autorias | [Consulta](https://sapl.paulistana.pi.leg.br/api/materia/autoria/) | 200 | application/json | 676 | Funcionando |
| tramitacoes | [Consulta](https://sapl.paulistana.pi.leg.br/api/materia/tramitacao/) | 200 | application/json | 56 | Funcionando |
| status | [Consulta](https://sapl.paulistana.pi.leg.br/api/materia/statustramitacao/) | 200 | application/json | 40 | Funcionando |
| tipos_sessao | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/tiposessaoplenaria/) | 200 | application/json | 4 | Funcionando |
| sessoes | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/sessaoplenaria/) | 200 | application/json | 266 | Funcionando |
| presencas | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/sessaoplenariapresenca/) | 200 | application/json | 2584 | Funcionando |
| presencas_ordem | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/presencaordemdia/) | 200 | application/json | 2258 | Funcionando |
| justificativas | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/justificativaausencia/) | 200 | application/json | 0 | Acessível, sem registros |
| resultados | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/tiporesultadovotacao/) | 200 | application/json | 4 | Funcionando |
| votacoes | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/registrovotacao/) | 200 | application/json | 703 | Funcionando |
| votos | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/votoparlamentar/) | 200 | application/json | 7105 | Funcionando |
| ordem | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/ordemdia/) | 200 | application/json | 789 | Funcionando |
| expediente | [Consulta](https://sapl.paulistana.pi.leg.br/api/sessao/expedientemateria/) | 200 | application/json | 153 | Funcionando |
| tipos_norma | [Consulta](https://sapl.paulistana.pi.leg.br/api/norma/tiponormajuridica/) | 200 | application/json | 7 | Funcionando |
| normas | [Consulta](https://sapl.paulistana.pi.leg.br/api/norma/normajuridica/) | 200 | application/json | 4 | Funcionando |
| autorias_norma | [Consulta](https://sapl.paulistana.pi.leg.br/api/norma/autorianorma/) | 200 | application/json | 0 | Acessível, sem registros |
| comissoes | [Consulta](https://sapl.paulistana.pi.leg.br/api/comissoes/comissao/) | 200 | application/json | 3 | Funcionando |
| membros | [Consulta](https://sapl.paulistana.pi.leg.br/api/comissoes/participacao/) | 200 | application/json | 0 | Acessível, sem registros |
| câmara | [Consulta](https://www.paulistana.pi.leg.br/) | 200 | text/html | — | Acessível (HTTP) |
| prefeitura | [Consulta](https://paulistana.pi.gov.br/) | 200 | text/html | — | Acessível (HTTP) |
| sagres | [Consulta](https://paulistana.pi.gov.br/sagres/pi) | 200 | text/html | — | Acessível (HTTP) |
| transparencia | [Consulta](https://transparencia.acessoainformacao.org/paulistana) | 200 | text/html | — | Acessível (HTTP) |
| gestaofiscal | [Consulta](https://gestaofiscal.org/paulistana/transparencia) | 200 | text/html | — | Acessível (HTTP) |
| tce | [Consulta](https://www.tcepi.tc.br/) | 200 | text/html | — | Acessível (HTTP) |
| cidadania | [Consulta](https://www.tcepi.tc.br/portaldacidadania/) | 200 | text/html | — | Acessível (HTTP) |

O HTTP 200 dos portais confirma a resposta da página, com escopo e cobertura financeira avaliados separadamente. A auditoria de cada consulta guarda apenas estatísticas e referências públicas neste relatório.

## Qualidade e estratégia

- O SAPL registra a 20ª legislatura com início em 2025 e fim em 2029. A [ficha institucional](https://sapl.paulistana.pi.leg.br/parlamentar/2) identifica o período atual como 2025–2028. Mantemos as datas de origem disponíveis, com o aviso público sobre a divergência.
- As listas de presença da abertura e da ordem do dia têm coberturas diferentes. O caminho candidato para afastamentos respondeu 404; a lista de justificativas respondeu com zero registros. O portal publica evidência positiva de presença e explicita os demais casos.
- Fotografias oficiais vêm do campo `fotografia` do SAPL. As URLs da própria origem são resolvidas por HTTPS e as imagens são disponibilizadas como arquivos estáticos.
- O snapshot inicial cobre 24/09/2008 a 07/12/2026 para matérias, 01/02/2022 a 10/12/2026 para sessões e 04/02/2022 a 10/12/2026 para votações. São 4 normas cadastradas, todas sem matéria vinculada. Ficha parlamentar, matéria, sessão, resumo da sessão e ficha de norma foram verificados e retornaram HTTP 200.

## Pessoal e finanças

- O [SAGRES da Prefeitura](https://paulistana.pi.gov.br/sagres/pi) identifica os módulos de [pessoal](https://paulistana.pi.gov.br/sagres/pi/pessoal) e [despesas](https://paulistana.pi.gov.br/sagres/pi/despesas). O módulo de pessoal oferece navegação por exercício e cargo. O portal tem páginas de demonstrativos contábeis com CSV, como o [DCA 2025](https://paulistana.pi.gov.br/siconfi/dca/2025-DCA-Anexo%20I-E).
- O [Portal de Transparência da Câmara](https://gestaofiscal.org/paulistana/transparencia) identifica expressamente o Legislativo de Paulistana. O [Portal da Cidadania](https://www.tcepi.tc.br/portaldacidadania/) depende de JavaScript.
- A URL antiga da [LOA de 2025](https://paulistana.pi.gov.br/wp-content/uploads/2025/05/Lei-0227-2024-LOA-2025.pdf#page=126) retornou HTTP 404. A [LOA de 2026, Lei 271/2025, p. 121](https://sistemas.tce.pi.gov.br/documentacao-web/api/prestacao/download/10036846#page=121) respondeu HTTP 200 com um PDF de 190 páginas no TCE-PI. Foram transcritas três dotações.
- A [relação de pagamentos de maio de 2026](https://sistemas.tce.pi.gov.br/documentacao-web/api/prestacao/download/10422030#page=55) respondeu HTTP 200 com um PDF de 55 páginas. Foi utilizado o total da coluna “Valor Pago”. As linhas com credores individuais não foram classificadas como remuneração ou diárias apenas pelo nome. A [DCA de 2025](https://paulistana.pi.gov.br/siconfi/dca/2025-DCA-Anexo%20I-HI), HTTP 200, fornece os encargos patronais consolidados na conta P3.1.2.0.0.00.00.
- O [levantamento TC/014150/2024](https://www.tcepi.tc.br/wp-content/uploads/2024/12/Acesse-o-levantamento-clicando-aqui.pdf) respondeu HTTP 200. As páginas 43, 48 e 52 registram os subsídios mensais previstos de Paulistana para prefeito, vice-prefeito e vereador, respectivamente, no quadriênio 2025–2028. A listagem da APPM indexa a Lei Municipal 223/2024 referente ao Executivo. A consulta direta à listagem e a base alternativa da APPM retornaram HTTP 500. O inteiro teor da lei não foi recuperado.
- A listagem de [pessoal 2025](https://paulistana.pi.gov.br/sagres/pi/pessoal/listar?ano=2025) retornou HTTP 200 com cadastro por cargo, sem série de valores brutos e líquidos mensais. O [padrão remuneratório](https://paulistana.pi.gov.br/p/padrao-remuneratorio-dos-cargos-e-funcoes) respondeu HTTP 200 sem tabela validada. A [página municipal de diárias](https://paulistana.pi.gov.br/p/tabela-das-diarias) também não forneceu uma série de pagamentos.
- Os caminhos de [despesas](https://gestaofiscal.org/paulistana/despesas) e [diárias](https://gestaofiscal.org/paulistana/administracao/diarias) do portal legislativo retornaram HTTP 403. Séries mensais de remuneração paga, diárias e indenizações por agente seguem sem coleta validada.

## Referências técnicas e editoriais

- [Radar Carpina](https://github.com/sposito88/radar-carpina), ref. 5087cfd. Foram inspecionados README, coletores, processamento, CSS, rotas, páginas, estrutura JSON, SPA e workflows. Em Carpina, categorias usam IDs locais, a presença depende do período observado e a busca combina dicionários e expressões regulares. Paulistana deriva os vínculos do próprio SAPL, guarda as duas listas de presença em separado e usa vocabulário territorial local.
- [Radar PTlândia](https://radarptlandia.org/). Foram examinados a navegação territorial, a hierarquia dos indicadores, o vínculo com a lei e o cálculo estimado do contador. Os critérios de Paulistana são publicados ao lado dos respectivos dados.
- [The Pudding](https://pudding.cool/), [The Markup](https://themarkup.org/) e [Our World in Data](https://ourworldindata.org/) orientaram, respectivamente, a entrada editorial, a apresentação das fontes e o contexto das séries. Nenhum código desses projetos foi copiado.
