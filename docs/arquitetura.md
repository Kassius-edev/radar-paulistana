# Arquitetura

## Pipeline

O coletor SAPL percorre páginas em sequência. O parâmetro local `o=id` estabiliza a ordenação. O processador confere o total em todas as páginas, rejeita IDs repetidos e indexa relacionamentos por chave de origem. Uma coleta interrompida permanece em um arquivo parcial privado recuperável para desenvolvimento.

O normalizador constrói objetos públicos com campos explícitos. Ele inclui evidência da origem, separa abertura e ordem do dia e cruza autoria e coautoria. A validação analisa chaves, datas, relações, campos privados e reduções bruscas comparadas ao snapshot anterior.

Cada grupo publica um conjunto de JSON com hash no nome. Os arquivos são gravados primeiro e o índice `metadata.json` é substituído em operação atômica. Arquivos referenciados por índices anteriores podem permanecer para atender páginas com dados em cache. O SHA no nome permite cache imutável. Uma falha antes do índice preserva o conjunto anterior.

## Frontend

React Router oferece URLs estáveis para propostas, sessões, votações e perfis. Os filtros ficam no endereço e podem ser compartilhados. Os componentes carregam somente os conjuntos de que precisam, consultando o índice primeiro. Páginas principais, perfis e detalhes legislativos recebem HTML com título, descrição e navegação de fallback antes da inicialização.

## Fontes independentes

O Legislativo usa uma leitura completa da API pública. O financeiro usa transcrição documental revisada e admite novas importações com competência, pessoa, categoria, centavos e fonte. Cada pipeline publica isoladamente. Quando novos meios oficiais estruturados estiverem disponíveis, os adaptadores podem produzir o mesmo formato ou migrar a persistência sem alterar os exploradores.
