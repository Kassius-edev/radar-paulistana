# Manutenção

## Atualização pelo GitHub

O agendamento usa `0 8 * * *` em UTC, correspondente às 05h de Brasília. A rotina roda quando o workflow estiver na branch padrão e os Actions estiverem habilitados. Para executar manualmente, abra **Actions → Atualizar dados públicos → Run workflow** na branch padrão.

SAPL, série de remuneração documental e orçamento SICONFI têm etapas independentes. A saída de cada execução informa tentativa, sucesso e falha. No ambiente local, o mesmo diagnóstico fica em `dados/validacao/ultima-execucao.json`. O site aponta para o histórico no GitHub. O índice só atualiza sua data quando dados publicados mudam, para evitar commits e deploys de rotina sem alteração.

Se houver proteção de branch que impeça escrita pelo token do Actions, use uma branch de atualização com revisão ou uma credencial de automação autorizada pelas regras do repositório. O workflow não força pushes. Em corrida com outro commit, o Git rejeita o push e a execução pode ser repetida.

## Operação e revisão

- Atualize `coleta/config/localidades.json` com nomes e URLs oficiais. Em ajustes editoriais, registre a chave da matéria e o campo afetado em `coleta/config/correcoes.json`.
- Revise cada linha financeira no documento oficial. Registre o documento e a URL, o valor em centavos, a categoria e sua referência. Importe um JSON com `python -m coleta.atualizar --fonte financeiro --importacao-financeira caminho.json --conferir-financeiro`. Para manter a série no agendamento, incorpore os registros revisados à configuração versionada.
- Uma queda superior a 15% em entidade com pelo menos 10 registros exige análise. Para uma exclusão confirmada na fonte, use `--aceitar-reducao` e registre a evidência na revisão.
- Limpe snapshots antigos somente quando as versões em cache puderem expirar. Nunca remova arquivos referenciados no índice atual.
- Consulte o catálogo de fotos para confirmar a origem. Para renovar uma foto cujo arquivo oficial teve conteúdo alterado, mas conservou a URL, remova a entrada correspondente do catálogo e execute a coleta novamente.
- Execute `python -m coleta.atualizar --fonte orcamento` para revisar o snapshot do SICONFI. Ao conferir novas receitas vinculadas no TCE-PI, registre centavos, bimestre, anexo e URL em `coleta/config/orcamento.json`. [Auditoria do orçamento](auditoria-orcamento.md)
- Ao revisar a classificação legislativa, compare o placar aos votos nominais e consulte o resultado e o documento oficiais. [Auditoria das votações](auditoria-votacoes.md)
