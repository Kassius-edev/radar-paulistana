# Auditoria de votações e fiscalização

## Cobertura inicial

Consulta de 14 de dezembro de 2026. O SAPL apresentou 701 matérias, 266 sessões, 703 eventos de votação, 7.105 linhas de votos individuais e 56 registros de tramitação. O primeiro evento data de 4 de fevereiro de 2022, e o mais recente de 10 de dezembro de 2026. Os totais são do acervo consultado. [SAPL](https://sapl.paulistana.pi.leg.br/api/) · [Registros de votação](https://sapl.paulistana.pi.leg.br/api/sessao/registrovotacao/)

| Classificação dos eventos | Quantidade |
| --- | ---: |
| Unânime favorável | 639 |
| Unânime contrária | 0 |
| Divergência entre Sim e Não, sem abstenção | 25 |
| Votação com abstenção | 24 |
| Dados insuficientes | 15 |
| Sem votação efetiva expressa no registro | 0 |

Foram 639 de 688 classificáveis, ou 92,9% unânimes. Em 2026, foram 127 de 137 classificáveis, com uma das 138 registradas fora do cálculo. Os 49 casos não unânimes do acervo incluem as 24 votações com abstenção. A unidade é o **evento de votação** do SAPL. Para o recorte de projetos, a unidade é a **matéria**. O turno aparece quando está explícito na observação da pauta ou da votação. Uma votação simbólica pode ter unanimidade coletiva declarada; a matriz é exclusiva das nominais.

O placar nominal tem de reconciliar com a contagem de Sim, Não e Abstenção de parlamentares distintos. Divergência entre votos do mesmo parlamentar ou entre placar e resultado expresso deixa o registro fora da taxa. O cálculo de concordância compara registros válidos no mesmo evento, inclui a abstenção como terceira categoria e exige cinco eventos comparáveis para mostrar um percentual. É uma escolha editorial para indicar o mínimo amostral, sem inferência de alinhamento.

## Presidência e impedimentos

O art. 146 do Regimento Interno de Paulistana prevê voto de quem preside em caso de empate em plenário, na eleição da Mesa e nas votações secretas. O art. 144 distingue os quóruns e considera a presença de parlamentar impedido no quórum. Os arts. 17 e 18 tratam do afastamento da Mesa ao discutir proposição própria e da substituição pelo vice. O art. 149 lista hipóteses de votação nominal. O art. 60 da Lei Orgânica trata da maioria usual e do impedimento por interesse próprio ou familiar até terceiro grau. Os arts. 54 e 61 detalham exemplos de quórum especial. A análise não aplica um voto de presidência automaticamente a esses quóruns. [Regimento Interno, p. 47 do PDF](https://www.paulistana.pi.leg.br/institucional/regimento-interno/regimento-interno-da-camara-municipal-de-paulistana-piaui/at_download/file#page=47) · [Lei Orgânica, p. 20 do PDF](https://www.paulistana.pi.leg.br/leis/lei-organica-municipal/lei-organica-municipal-2008/at_download/file#page=20)

A API `sessao/integrantemesa` retornou 144 registros em 48 sessões, com 47 registros no cargo Presidente. Essa evidência identifica a mesa cadastrada para a sessão. A identidade de quem presidiu uma votação específica pode mudar ao longo da pauta. Justificativas individuais de ausência retornaram zero registros, e a rota de afastamentos examinada não estava disponível. As células sem evidência do evento usam **Sem voto registrado**. [Mesa por sessão](https://sapl.paulistana.pi.leg.br/api/sessao/integrantemesa/)

## Executivo e fiscalização

Dos 101 registros de autoria exclusiva do Executivo, 98 são projetos. A tramitação indica 17 aprovados, 3 em tramitação e 1 arquivado. Em 77 projetos, a situação é inconclusiva. A cobertura desaconselha uma taxa de aprovação. Uma aprovação em turno isolado continua vinculada ao evento. O desfecho do projeto exige tramitação final, indicação de sanção ou uma norma vinculada. A categoria aprovada com alterações requer anotação explícita na tramitação.

Foram identificados 166 registros, com links individuais. São 146 pareceres sobre projetos do Executivo, 12 matérias sobre julgamento de contas, três emendas, dois registros sobre CPI, um pedido de informação, um pedido de documentos e uma convocação de secretário. Para ligar pareceres e emendas a projetos do Executivo, cruzamos a espécie, o número e o ano mencionados na ementa com uma matéria de autoria do Executivo identificada de forma inequívoca. Ementas com numeração semelhante permanecem separadas quando o SAPL fornece IDs ou exercícios de contas distintos. A cobertura de vetos, pedidos de vista, atas de audiências e pareceres avulsos permanece parcial. Pedidos de obras e serviços permanecem nas categorias de melhorias. [Matérias do SAPL](https://sapl.paulistana.pi.leg.br/materia/pesquisar-materia)
