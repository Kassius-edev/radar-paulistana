# Radar Paulistana

**Sua cidade. Seu direito de saber.**

O Radar Paulistana é um portal independente e apartidário sobre o Legislativo e o Executivo de Paulistana, no Piauí. Reúne documentos oficiais, perfis parlamentares, propostas, votações, sessões, pedidos por comunidade e informações financeiras com indicação de origem.

## Executar localmente

Use Node.js 22 e npm. O repositório já inclui uma versão inicial validada dos dados.

```sh
cd web
npm ci
npm run dev
```

Abra [localhost:5173](http://localhost:5173). Use `npm run build` para gerar `web/dist` e `npm run preview` para conferir a versão de produção localmente.

## Como os dados chegam ao portal

```text
SAPL e documentação oficial → Coletores Python → Dados brutos locais
     → Normalização e validação → JSON + índice de publicação → React / Vite
```

- [SAPL da Câmara Municipal](https://sapl.paulistana.pi.leg.br/api/) para o cadastro parlamentar, o histórico de matérias, sessões e votações.
- [Prefeitura de Paulistana](https://paulistana.pi.gov.br/) e [SAGRES](https://paulistana.pi.gov.br/sagres/pi) para cargos, documentação orçamentária e referências de gestão.
- [Transparência da Câmara](https://gestaofiscal.org/paulistana/transparencia) e [TCE-PI](https://www.tcepi.tc.br/portaldacidadania/) como fontes adicionais. Consulte a auditoria para verificar a cobertura de cada categoria.
- [SICONFI](https://apidatalake.tesouro.gov.br/docs/siconfi/) para arrecadação e execução bimestral, com conferência de anexos no TCE-PI.

O frontend usa React, TypeScript, Vite, React Router, Lucide e fontes locais. Os cálculos são conferidos em Python, com versão 3.12 na CI. Os arquivos JSON de cada conjunto carregam sob demanda. Páginas principais, perfis e registros legislativos ganham HTML com metadados no build. A navegação usa os snapshots do próprio site e dispensa um servidor Python.

## Coleta e testes

Execute a partir da raiz com Python 3.12.

```sh
python -m pip install -r requirements.txt
python -m coleta.atualizar
python -m unittest discover -s coleta/tests -v
```

Alternativas úteis:

```sh
python -m coleta.coletar_sapl
python -m coleta.coletar_sapl --retomar
python -m coleta.atualizar --local --sem-fotos
python -m coleta.atualizar --fonte legislativo
python -m coleta.atualizar --fonte financeiro --conferir-financeiro
python -m coleta.atualizar --fonte orcamento
```

A coleta legislativa é sequencial, com intervalo configurável em segundos por `RADAR_INTERVALO`. O padrão é `0.3`. Dados brutos e diagnósticos locais ficam fora do Git. Cada grupo só troca seu índice depois de validar todos os registros e arquivos.

Para rodar os testes de navegador após o build, execute na pasta `web`:

```sh
npx playwright-core install chromium
node --test tests/site.mjs
```

Use `RADAR_CHROME` para testar com um Chrome instalado e `RADAR_CAPTURAS` para gravar capturas.

## Estrutura

| Diretório | Conteúdo |
| --- | --- |
| `coleta/` | Coletores, processamento, validação, configuração e testes |
| `dados/` | Catálogo público de retratos e arquivos locais de coleta e diagnóstico |
| `web/src/` | Interface e exploradores |
| `web/public/dados/` | Índice e conjuntos de dados públicos |
| `.github/workflows/` | Atualização diária e integração contínua |
| `docs/` | Auditoria, arquitetura, metodologia, manutenção e deploy |

## Automação, implantação e limitações

O GitHub Actions verifica as fontes às 05h de Brasília e permite execução manual. A programação vale para a branch padrão. Atualizações sem mudanças relevantes produzem um relatório de execução e preservam o commit publicado.

- [Auditoria das fontes](docs/auditoria-fontes.md)
- [Auditoria do orçamento](docs/auditoria-orcamento.md)
- [Auditoria de votações e fiscalização](docs/auditoria-votacoes.md)
- [Arquitetura](docs/arquitetura.md)
- [Metodologia](docs/metodologia.md)
- [Manutenção e atualização diária](docs/manutencao.md)
- [Configuração manual na Vercel](docs/deploy-vercel.md)

A integração Git da Vercel usa o repositório existente. Commits enviados para `main` podem acionar a publicação automática conforme a configuração do projeto.

A cobertura histórica do SAPL varia por categoria. A 20ª legislatura tem divergência de data no cadastro, e a base de presença não sustenta uma taxa individual confiável. O conjunto financeiro inicial documenta subsídios previstos para 2025–2028, dotações da LOA de 2026, encargos patronais consolidados de 2025 e pagamentos consolidados de maio de 2026. Remunerações efetivamente pagas por agente, diárias e indenizações individuais exigem fontes adicionais verificadas.

## Contribuição, correções e licença

Para comunicar divergências, inclua o endereço no Radar, o registro oficial e a evidência da correção. Criar uma contribuição com fonte verificável ajuda a reproduzir a revisão. [Abrir um relato](https://github.com/Kassius-edev/radar-paulistana/issues/new)

O código é distribuído sob a [GNU AGPL 3.0](LICENSE). As origens de dados, fotografias e dependências estão em [Atribuições](ATTRIBUTIONS.md).
