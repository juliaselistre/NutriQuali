# Configuração do Supabase — NutriQuali

Este guia conecta o frontend ao projeto Supabase. O projeto Supabase não pode ser configurado apenas pelo GitHub: é necessário executar o SQL e cadastrar as credenciais no painel da própria conta.

## 1. Conferir o projeto

No painel Supabase, abra o projeto **NutriQuali**. Confirme que o status está **Healthy**.

## 2. Criar as tabelas

1. Abra o menu do projeto e entre em **SQL Editor**.
2. Crie uma nova consulta.
3. No GitHub, abra `supabase/schema.sql` e copie o arquivo inteiro.
4. Cole no SQL Editor e execute com **Run**.
5. Se aparecer erro, pare e revise a mensagem antes de tentar novamente.

O script cria as tabelas iniciais, ativa RLS, aplica políticas para que cada conta veja apenas seus próprios registros e configura os relacionamentos de propriedade.

## 3. Criar o acesso da nutricionista

1. Em **Authentication → Users → Add user**, crie o usuário com o e-mail da nutricionista e uma senha forte.
2. Em **Authentication → Sign In / Providers**, desative **Allow new users to sign up**. Sem isso, qualquer pessoa poderia criar uma conta no sistema (ela não veria os seus dados, mas ocuparia o banco).
3. Em **Authentication → URL Configuration**, coloque o endereço do site em **Site URL** e em **Redirect URLs**. É o que faz funcionar o link de "Esqueci minha senha".

## 4. Copiar as credenciais públicas

Em **Project Settings → API Keys**, copie a Project URL e a chave **publishable** (ou **anon**).

Nunca copie a chave `service_role` / secret para o GitHub, o navegador ou variáveis `VITE_*`.

## 5. Publicar no GitHub Pages

1. No repositório: **Settings → Secrets and variables → Actions → New repository secret**. Crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
2. Em **Settings → Pages**, escolha **Source: GitHub Actions**. Em conta gratuita, o Pages só funciona com repositório público.
3. Em **Actions**, rode **Deploy NutriQuali to GitHub Pages**.

Para rodar no computador, copie `.env.example` para `.env`, preencha as duas variáveis e execute `npm install` e `npm run dev`.

## 6. Teste inicial

1. Abra o site publicado.
2. Entre com o usuário criado em Authentication.
3. Cadastre um paciente fictício (não use dados reais).
4. Confira em **Table Editor → patients** se o registro foi criado.
5. Saia e entre novamente para confirmar que a sessão funciona.

## Limites importantes

- O bucket privado `exams` é criado pelo próprio `schema.sql`; cada conta só acessa a própria pasta.
- O arquivo `test_rls.sql` é só para teste em banco local. Não execute no Supabase.
- Não use dados reais de pacientes até concluir testes de acesso, backups, privacidade e revisão LGPD.
- O projeto gratuito do Supabase é pausado depois de um período sem uso e não inclui backup automático. Use **Ajustes → Baixar cópia**.
