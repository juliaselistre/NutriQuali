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

No Supabase, abra **Authentication → Users → Add user** e crie o usuário com o e-mail da nutricionista. Não habilite cadastro público no frontend. Use uma senha forte e guarde-a em local seguro.

## 4. Copiar as credenciais públicas

Em **Project Settings → API** (ou **API Keys**, conforme a versão do painel), copie:
- Project URL
- A chave pública **anon** / **publishable**

Não copie nem compartilhe a chave `service_role` / secret. Ela nunca deve ir para o navegador, GitHub ou variáveis `VITE_*`.

## 5. Configurar o ambiente da aplicação

Na Vercel, abra o projeto do NutriQuali → **Settings → Environment Variables** e crie:

| Nome | Valor |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | chave anon/public |

Aplique para Production, Preview e Development conforme necessário. Depois faça um novo deploy.

Para rodar localmente, copie `.env.example` para `.env`, preencha as mesmas duas variáveis e execute `npm install` e `npm run dev`.

## 6. Teste inicial

1. Abra o site publicado.
2. Entre com o usuário criado em Authentication.
3. Cadastre um paciente fictício (não use dados reais).
4. Confira em **Table Editor → patients** se o registro foi criado.
5. Saia e entre novamente para confirmar que a sessão funciona.

## Limites importantes

- O SQL atual cobre a estrutura inicial de pacientes, consultas, avaliações corporais, exames e planos alimentares. Nem todos esses módulos estão implementados na interface ainda.
- Upload de exames ainda exige configurar um bucket privado e políticas específicas de Storage.
- Não use dados reais de pacientes até concluir testes de acesso, backups, privacidade e revisão LGPD.
- O schema é uma base técnica inicial, não uma certificação de conformidade ou auditoria de segurança.
