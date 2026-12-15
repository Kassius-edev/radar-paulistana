# Auditoria do orçamento de Paulistana

## Cobertura conferida em 14 de dezembro de 2026

O ente é Paulistana, PI, código IBGE **2207801**. A série publicada vai do fechamento de 2021 ao quinto bimestre de 2026. Ela inclui o sexto bimestre de 2021 a 2024, os seis bimestres de 2025 e os cinco primeiros de 2026. Os fechamentos de 2022 a 2025 vêm do **RREO**. Em 2021 e 2026, os dados consultados vieram do **RREO Simplificado**. O coletor testa as duas modalidades e confere município, exercício, bimestre e demonstrativo em cada página. [IBGE](https://www.ibge.gov.br/cidades-e-estados?c=2207801) · [API de dados abertos do SICONFI](https://apidatalake.tesouro.gov.br/docs/siconfi/)

| Exercício encerrado | Receita realizada sem operações intraorçamentárias |
| --- | ---: |
| 2021 | R$ 74.562.061,08 |
| 2022 | R$ 85.641.460,93 |
| 2023 | R$ 96.855.849,91 |
| 2024 | R$ 138.079.969,64 |
| 2025 | R$ 141.653.643,10 |

O destaque da página inicial oferece o exercício disponível mais recente e os cinco anteriores com dados validados. Para cada ano, usa o último acumulado publicado no SICONFI.

| Campo comparável | Janeiro a outubro de 2025 | Janeiro a outubro de 2026 |
| --- | ---: | ---: |
| Receita realizada | R$ 116.246.666,98 | R$ 142.609.673,99 |
| Previsão anual atualizada | R$ 152.228.286,06 | R$ 176.964.000,00 |
| Despesa empenhada no exercício | R$ 113.680.220,19 | R$ 143.453.151,88 |
| Despesa liquidada no exercício | R$ 111.563.715,72 | R$ 143.220.441,40 |
| Despesa paga no exercício | R$ 108.135.888,90 | R$ 141.667.454,68 |

Os valores vêm do Anexo 01 e excluem receitas e despesas intraorçamentárias. Em 2026, a receita atingiu 80,59% da previsão atualizada. Em janeiro a outubro de 2026, as receitas intraorçamentárias somavam R$ 5.294.867,85. O subtotal de R$ 147.904.541,84 as inclui. O Anexo 02 reporta R$ 60.575.618,31 em Educação e R$ 37.475.901,83 em Saúde, ambas despesas liquidadas sem as intraorçamentárias. [RREO 2025, bimestre 5](https://apidatalake.tesouro.gov.br/ords/cdwhprd/siconfi/tt/rreo?an_exercicio=2025&nr_periodo=5&co_tipo_demonstrativo=RREO&co_esfera=M&id_ente=2207801&no_anexo=RREO-Anexo%2001) · [Balanço 2026 no TCE-PI](https://sistemas.tce.pi.gov.br/documentacao-web/api/prestacao/download/10690892) · [Funções 2026 no TCE-PI](https://sistemas.tce.pi.gov.br/documentacao-web/api/prestacao/download/10690895)

## Definições e regras de comparação

- Usa-se a conta `ReceitasExcetoIntraOrcamentarias`, coluna `Até o Bimestre (c)`, no Anexo 01. Cada período é um acumulado desde janeiro. O total da capa vem do último bimestre válido do exercício selecionado.
- Compara-se o mesmo número de bimestre, em valores nominais. O Anexo 01 explica o escopo da receita e da despesa paga. O Anexo 02 separa dotação, empenho e liquidação nas funções. A despesa paga está disponível no consolidado.
- As subfunções seguem os agrupamentos do Anexo 02. Cada grupo só é exibido quando sua soma reconcilia com a função nas três etapas. Os códigos de conta do SICONFI se repetem entre as linhas do Anexo 02. A identificação usa o rótulo da função do demonstrativo e a posição das subfunções no grupo. Os percentuais das funções são recalculados com o total sem operações intraorçamentárias.
- Impostos, taxas, contribuições, transferências correntes, operações de crédito e outras receitas usam as contas de nível compatível do Anexo 01. Diferenças residuais aparecem como saldo de outras receitas e ajustes. A DCA de 2025, Anexo I-C, confere o encerramento anual. A receita bruta de R$ 149.623.155,13, após R$ 7.969.512,03 em deduções do Fundeb, resulta em R$ 141.653.643,10, o mesmo acumulado do RREO. [DCA 2025](https://apidatalake.tesouro.gov.br/ords/cdwhprd/siconfi/tt/dca?an_exercicio=2025&id_ente=2207801&no_anexo=DCA-Anexo%20I-C)

## Recursos com destinação específica

Os Anexos 08 e 12 do quinto bimestre de 2026 foram conferidos nos PDFs do TCE-PI. A educação registrou **R$ 38.033.148,90 do Fundeb**, incluindo VAAF e VAAT, e **R$ 4.306.246,15 em transferências do FNDE**, incluindo Salário-Educação, PDDE, PNAE e PNATE. O Anexo 12 registrou **R$ 28.289.398,11 em transferências para a Saúde**, dos quais R$ 27.280.914,66 da União e R$ 1.008.483,45 dos estados conforme os rótulos do demonstrativo. A interface identifica os componentes de cada subtotal. [Educação, Anexo 08](https://sistemas.tce.pi.gov.br/documentacao-web/api/prestacao/download/10690901) · [Saúde, Anexo 12](https://sistemas.tce.pi.gov.br/documentacao-web/api/prestacao/download/10690898)

O Anexo 08 também permite abrir FPM, ICMS, IPVA, IPTU, ISS, IRRF e ITBI em janeiro a outubro de 2026. Os dados seguem a base do quadro de impostos, anterior às deduções para o Fundeb. São detalhamentos dos grupos e, conforme o mesmo anexo, aparecem R$ 9.977.328,42 em precatórios de Fundef e Fundeb como receita adicional para o ensino. [Impostos e receitas adicionais, Anexo 08](https://sistemas.tce.pi.gov.br/documentacao-web/api/prestacao/download/10690901)

O SAGRES municipal disponibiliza consultas de receita e despesa. O acesso automatizado retornou HTTP 403 e o resultado indexado não ofereceu período e escopo equivalentes ao RREO. As amostras da MSC consultadas não forneceram série utilizável. O Radar usa o RREO como série principal. Ficaram sem série validada a destinação por subárea do SUS, as receitas do SUAS, as destinações de outras áreas e os anexos de recursos vinculados dos demais períodos. [SAGRES municipal](https://paulistana.pi.gov.br/sagres/pi)

## Atualização

O coletor mantém uma espera mínima de 1,05 s entre requisições e respeita `Retry-After`. Reconsulta o exercício corrente, conserva os períodos encerrados no snapshot público e verifica o exercício anterior no início do ano e no primeiro dia de cada mês. Os dados brutos ficam em `dados/bruto/orcamento`, fora do Git. O índice aponta para um novo snapshot somente após validação do grupo. Uma falha deixa o grupo anterior disponível e é registrada no Actions. Valores de anexos conferidos em PDF ficam em `coleta/config/orcamento.json` com URL e período. Se a edição mais recente do balanço divergir da conferência, o Radar sinaliza as fontes e deixa os anexos vinculados em revisão.
