# Configuração do Supabase — NutriQuali

Este guia conecta o frontend ao projeto Supabase. O projeto Supabase não pode ser configurado apenas pelo GitHub: é necessário executar o SQL e cadastrar as credenciais no painel da própria conta.

## 1. Projeto

O NutriQuali tem projeto próprio no Supabase: **NutriQuali Sistema** (`jqwtqsorjabmrjlxrkoe`, São Paulo). Os arquivos ficam no bucket privado `nutri-exams`.

## 2. Tabelas

Já foram criadas a partir de `supabase/schema.sql`, com todas as colunas que as telas usam. O arquivo pode ser executado de novo sem apagar dados.

## 3. Criar o acesso da nutricionista

1. Na tela de entrar do sistema, toque em **Criar conta**. O limite é de 2 contas (`limite_contas.sql`); depois disso o botão some. O cadastro passa pela função `functions/criar-conta`.
2. Em **Authentication → Sign In / Providers**, desative **Allow new users to sign up**. Sem isso, qualquer pessoa poderia criar uma conta no sistema (ela não veria os seus dados, mas ocuparia o banco).
3. Em **Authentication → URL Configuration**, coloque o endereço do site em **Site URL** e em **Redirect URLs**. É o que faz funcionar o link de "Esqueci minha senha".

## 4. Credenciais

O endereço e a chave **publishable** já estão em `.env.production`. Nunca coloque a chave `service_role` / secret no GitHub ou no navegador.

## 5. Publicar no GitHub Pages

1. Em **Settings → Pages**, escolha **Source: GitHub Actions**. Em conta gratuita, o Pages só funciona com repositório público.
2. Em **Actions**, rode **Deploy NutriQuali to GitHub Pages**.

Para rodar no computador, execute `npm install` e `npm run dev`.

## 6. Teste inicial

1. Abra o site publicado.
2. Entre com o usuário criado em Authentication.
3. Cadastre um paciente fictício (não use dados reais).
4. Confira em **Table Editor → nutri_patients** se o registro foi criado.
5. Saia e entre novamente para confirmar que a sessão funciona.

## Limites importantes

- O bucket privado `nutri-exams` é criado pelo próprio `schema.sql`; cada conta só acessa a própria pasta.
- O arquivo `test_rls.sql` é só para teste em banco local. Não execute no Supabase.
- Não use dados reais de pacientes até concluir testes de acesso, backups, privacidade e revisão LGPD.
- O projeto gratuito do Supabase é pausado depois de um período sem uso e não inclui backup automático. Use **Ajustes → Baixar cópia**.
