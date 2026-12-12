# Deploy na Vercel

Checklist para publicar o portal. Nenhum valor secreto aparece aqui: cada um é gerado ou copiado na hora, direto no painel.

## 1. Antes de começar

- [ ] **Troque a senha do usuário `neondb_owner`** no console do Neon (Roles → Reset password). A senha antiga circulou fora do cofre e não deve ir para produção. Depois, atualize o `DATABASE_URL` do seu `.env.local`.
- [ ] Rode `npm run db:migrate` localmente para garantir que o banco está com o schema mais recente (migrações `0000` a `0003`).
- [ ] Atenção: a produção usará o **mesmo banco de hoje**, que tem anúncios fictícios e contas demo com a senha do `SEED_PASSWORD`. Antes de divulgar o site, bloqueie ou remova essas contas, ou migre para uma branch limpa do Neon.

## 2. Criar o projeto

1. Em vercel.com → **Add New → Project** → importe `francooo/portalimobiliario`.
2. Framework: **Next.js** (detectado). Root directory: a raiz. Build e install: padrão.
3. Não clique em Deploy ainda: cadastre as variáveis (passo 3), senão o build falha, porque ele consulta o banco.

`vercel.json` já define a região das funções (`gru1`, São Paulo, ao lado do Neon em `sa-east-1`) e a cron diária.

## 3. Variáveis de ambiente

Settings → Environment Variables. Marque **Production** e **Preview** em todas, salvo indicação.

| Variável | Obrigatória | Como obter |
|---|---|---|
| `DATABASE_URL` | Sim | Neon → Connection details → URL **pooled** (host com `-pooler`), já com a senha nova. Precisa estar disponível no build. |
| `AUTH_SECRET` | Sim | Gere um **novo**, diferente do local: `npx auth secret` (copie só o valor). |
| `CRON_SECRET` | Sim | Gere um valor aleatório: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. A Vercel envia esse valor para a cron como `Authorization: Bearer`. |
| `NEXT_PUBLIC_SITE_URL` | Recomendado | Endereço público, ex.: `https://portalimobiliario.vercel.app` (ou o domínio próprio). Usado nos links dos e-mails. Sem ela, o sistema usa o domínio de produção da Vercel. |
| `RESEND_API_KEY` | Para e-mails | Conta no Resend com o domínio verificado. **Sem ela, em produção nenhum e-mail sai**: recuperação de senha, alertas e avisos de visita ficam só no portal. |
| `EMAIL_FROM` | Com Resend | Ex.: `AF Soluções Imobiliárias <nao-responda@seudominio.com.br>` (domínio verificado no Resend). |

**Não cadastre** `SEED_PASSWORD` nem `SEED_ADMIN_EMAIL` na Vercel: eles só servem para o seed local.

## 4. Depois do primeiro deploy

- [ ] Abra o site e entre com a conta de administrador.
- [ ] Em `/admin/configuracoes`, confira as taxas do planejador de custos (hoje são valores de exemplo).
- [ ] Settings → Cron Jobs: confira `/api/cron/alerts` (todo dia às 11:00 UTC, 08:00 em Brasília) e use **Run** uma vez. A resposta esperada é `{"ok":true,...}`.
- [ ] Teste o envio de uma foto num anúncio e a recuperação de senha (essa só funciona com o Resend configurado).
- [ ] Settings → Git: produção a cada push na `main`; preview a cada pull request. Os previews usam o **mesmo banco**: o que for feito neles altera dados reais.

## Limites a acompanhar

- **Plano Hobby da Vercel:** cron no máximo uma vez por dia (já configurado assim) e corpo de requisição de até 4,5 MB (uploads são limitados a 2,5 MB para fotos e 4 MB para documentos).
- **Armazenamento no Neon:** fotos e documentos ficam no banco. Acompanhe o uso em Neon → Usage e confira o limite do seu plano. A cron apaga arquivos órfãos e documentos de locação vencidos.
