# NutriQuali

Sistema web de gestão nutricional clínica, pensado para uso individual por uma nutricionista.

## Estado atual

**Versão 0.2 — primeiro fluxo funcional implementado no código.** Inclui tela de login com Supabase Auth, sessão persistente, listagem e cadastro de pacientes, busca por nome, campos de contato/objetivos/alergias/restrições/observações, isolamento de registros por usuário com RLS e calculadora nutricional de apoio.

**Atenção:** o código foi enviado ao GitHub, mas ainda depende de configuração do projeto Supabase, variáveis de ambiente e testes de execução. Não inserir dados reais de pacientes até concluir essa configuração e validar a segurança.

## Configuração

Consulte o guia detalhado [`supabase/SETUP.md`](supabase/SETUP.md) para executar o SQL, criar o usuário e configurar as variáveis na hospedagem.

1. Crie um projeto no Supabase.
2. No SQL Editor do Supabase, revise e execute o arquivo `supabase/schema.sql`.
3. Em Authentication > Users, crie o usuário individual da nutricionista. O formulário de cadastro público não é habilitado.
4. Em Project Settings > API, copie a Project URL e a chave anon/public.
5. Configure no ambiente de execução:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Nunca use `service_role` no navegador, no arquivo .env público ou em commits.
7. Ative MFA quando disponível e revise as políticas RLS antes de qualquer dado clínico.

## Executar localmente

Requisitos: Node.js 20+ e npm.

```bash
npm install
cp .env.example .env
# preencher as duas variáveis do Supabase
npm run dev
```

## Próximas entregas

- Prontuário e anamnese estruturada por consulta.
- Avaliações antropométricas e gráficos longitudinais.
- Exames e armazenamento privado de anexos.
- Planejamento alimentar, composição nutricional e integração licenciada/atribuída da TACO.
- Exportação de plano alimentar e relatórios em PDF.
- Testes automatizados, acessibilidade e revisão de segurança.

## Segurança e LGPD

Dados de saúde são dados pessoais sensíveis. O uso real exige controles técnicos e organizacionais, política de privacidade, definição de finalidade/base legal, minimização de dados, controle de acesso, retenção, backups e plano de resposta a incidentes. O esquema SQL é um ponto de partida, não uma certificação de conformidade.
