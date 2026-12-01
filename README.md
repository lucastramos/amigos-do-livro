# Amigos do Livro — loja virtual

React + TypeScript + Tailwind CSS v4 + Supabase (banco, login e storage das capas).

## O que tem

**Loja:** início (destaques, ofertas, novidades, categorias), catálogo com busca/filtro/ordenação/paginação, página do livro, carrinho (salvo no navegador), login/cadastro/recuperar senha, checkout com entrega (CEP via ViaCEP) ou retirada, meus pedidos e resumo do pedido pelo WhatsApp.

**Listas escolares (`/escolas`):** cada colégio com logo e lista de livros separada por série; o cliente desmarca o que já tem e coloca a lista inteira no carrinho.

**Painel (`/admin`):** resumo (pedidos em aberto, vendas do mês, estoque baixo), pedidos com filtro por status e aviso ao cliente pelo WhatsApp, cadastro de livros com upload de capa, categorias, colégios (logo, séries e lista de livros de cada série).

**Segurança:** o pedido é criado pela função `create_order` no banco, que recalcula preço, frete e estoque. O cliente não consegue alterar valores pelo navegador. RLS em todas as tabelas, e cancelar um pedido devolve o estoque. O banco também valida forma de pagamento, tamanho dos campos e quantidades, e limita a 5 pedidos a cada 10 minutos por conta. Upload só aceita JPG/PNG/WebP/AVIF de até 3 MB. O `vercel.json` envia cabeçalhos de segurança (CSP, HSTS, anti-clickjacking, nosniff).

### Configurar no painel do Supabase (não dá para fazer pelo código)

- **Authentication → Providers → Email:** senha mínima de **8** caracteres e "Prevent use of leaked passwords" ligado; "Confirm email" ligado.
- **Authentication → Rate Limits:** mantenha os limites padrão de envio de e-mail e de login.
- **Authentication → URL Configuration:** coloque o domínio do site em Site URL e Redirect URLs.
- Se usar um domínio próprio para o Supabase (em vez de `*.supabase.co`), acrescente-o em `connect-src` e `img-src` no `vercel.json`.

## Testes

`npm test` roda 101 testes de usabilidade, navegação e segurança em dois tamanhos de celular (202 execuções), na versão de produção do site, com o banco simulado. Usa o Microsoft Edge instalado no computador. Relatório em `test-report/index.html`.

## Como rodar

1. Crie um projeto no [Supabase](https://supabase.com).
2. No **SQL Editor**, cole e rode `supabase/schema.sql` inteiro.
3. Copie `.env.example` para `.env` e preencha com a URL e a chave anon (Project Settings → API).
4. `npm install` e depois `npm run dev`.
5. Crie sua conta no site e vire admin rodando no SQL Editor:
   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'seu@email.com');
   ```
6. Entre em `/admin` e cadastre os livros.

## Personalizar

- `src/config.ts`: nome, WhatsApp, e-mail, endereço, horário, frete e formas de pagamento.
- **Frete:** o valor cobrado vem da função `calc_shipping` em `schema.sql`. Se mudar no config, mude lá também.
- Cores e fontes: `src/index.css` (bloco `@theme`). A fonte é a do sistema (Segoe UI no Windows), sem download.

## Deploy

Vercel ou Netlify: build `npm run build`, pasta `dist`, e as duas variáveis `VITE_SUPABASE_*`.
Por ser SPA, adicione o rewrite de todas as rotas para `/index.html`. Na Vercel, um `vercel.json` já vem incluído.
No Supabase, em Authentication → URL Configuration, coloque o domínio do site (para o link de confirmação e de recuperar senha).

## Próximos passos sugeridos

- Pagamento online (Mercado Pago / Pix automático): criar o pagamento numa Edge Function e atualizar o status via webhook.
- E-mail automático de confirmação do pedido.
