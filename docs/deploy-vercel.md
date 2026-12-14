# Deploy manual na Vercel

Importe `Kassius-edev/radar-paulistana` como projeto Git. Para publicar a partir da branch padrão e habilitar as atualizações diárias, incorpore primeiro a branch `codex/radar-paulistana` à `main`.

| Campo na Vercel | Valor |
| --- | --- |
| Framework Preset | Vite |
| Root Directory | `web` |
| Node.js Version | `22.x` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Production Branch | `main` depois da integração |
| Variável opcional `VITE_SITE_URL` | Origem pública completa, por exemplo a URL definitiva atribuída ao projeto, sem caminho |

1. Confirme esses valores na importação e inicie o primeiro deploy.
2. Abra a página inicial, um perfil e um endereço direto como `/propostas/579`. Confirme o estado do índice em `/dados/metadata.json`.
3. Para domínio próprio, adicione-o na aba **Settings → Domains** e aplique os registros indicados pela Vercel no DNS. Atualize `VITE_SITE_URL` após confirmar o domínio e execute um novo build.
4. Com a URL configurada, a compilação gera canonical, imagem Open Graph absoluta e sitemap. Páginas principais, perfis e detalhes legislativos têm HTML gerado. O `cleanUrls` em `web/vercel.json` disponibiliza as rotas sem extensão. Cada página gerada carrega o mesmo frontend interativo.
5. Valide se o primeiro commit automático de dados gerou um build. Se a integração ignorar commits do bot, crie um Deploy Hook para a branch padrão em **Project Settings → Git** e salve a URL como secret `VERCEL_DEPLOY_HOOK` em **GitHub → Settings → Secrets and variables → Actions**. A rotina aciona o hook após enviar uma mudança validada.

Referências da Vercel: [Configuração de build](https://vercel.com/docs/builds/configure-a-build), [Vite](https://vercel.com/docs/frameworks/frontend/vite) e [Deploy Hooks](https://vercel.com/docs/deploy-hooks).
