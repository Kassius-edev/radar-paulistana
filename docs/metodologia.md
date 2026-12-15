# Metodologia

## Matérias e votação

Cada matéria conta uma vez no panorama. A associação pelo cadastro de autores e parlamentar permite mostrar coautorias no perfil. O classificador usa tipo e vocabulário e preserva a ementa original, com supressão de dados privados quando identificados. Ajustes em `coleta/config/correcoes.json` devem citar fonte e motivo na revisão.

O placar e o resultado geral vêm do registro de votação. Para a unanimidade nominal, o placar deve reconciliar com os votos individuais, ter todos os votos na mesma direção e zero abstenções. A votação simbólica exige declaração expressa de unanimidade na fonte. Registros insuficientes ficam fora do denominador. [Auditoria de votações](auditoria-votacoes.md)

## Sessões e presença

Uma sessão conta como realizada quando o SAPL informa início ou encerramento. Sessões elegíveis em cada perfil usam período expresso e legislatura correspondente para titulares, excluindo mandatos com afastamento informado. As listas de abertura e ordem do dia são independentes e presença positiva em qualquer uma conta como registro de presença. Sem registro, a situação individual fica em aberto. Votos nominais sem correspondência nas duas listas são sinalizados como divergências.

A informação de afastamentos é parcial. O endpoint candidato respondeu 404 e justificativas retornaram zero registros na auditoria. Não se calcula taxa de faltas e ausência de registro não é falta.

## Território

O dicionário reúne nomes com fonte oficial. A busca ignora acentos, capitalização e abreviações comuns de logradouros. O cruzamento automático usa menções textuais, sem atribuir coordenadas. Um pedido pode mencionar várias localidades. Recorrência agrupa pedidos de melhoria associados ao mesmo serviço e local, independentemente do autor.

## Finanças

Cada linha usa centavos inteiros e uma categoria explícita, com exercício, competência quando aplicável e fonte. Dotação inicial é a autorização orçamentária na LOA. Subsídios mensais foram transcritos de um levantamento oficial do TCE-PI sobre os atos de fixação para 2025–2028. Pagamentos municipais consolidados e encargos patronais têm fontes e períodos próprios. Valores por agente dependem de registros que identifiquem pessoa, competência e natureza do pagamento.

O orçamento usa o acumulado do RREO desde janeiro até o bimestre selecionado, sem operações intraorçamentárias. O Anexo 01 informa receitas e despesas consolidadas. O Anexo 02 detalha as etapas de despesa recuperadas por função e subfunção. Os anexos do TCE-PI permitem verificar recursos vinculados em períodos específicos. [Auditoria do orçamento](auditoria-orcamento.md)
