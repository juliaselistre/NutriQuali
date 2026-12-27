# NutriQuali

Sistema web de gestão nutricional clínica, pensado para uso individual por uma nutricionista.

## Módulos

Painel, cadastro de pacientes, agenda, consultas e anamnese, avaliação antropométrica com gráficos, exames com anexos, calculadora (TMB/GEB, GET, VET, IMC e macros), Tabela TACO, planos alimentares e PDFs.

Fórmulas: Mifflin-St Jeor, Harris-Benedict revisada, Jackson-Pollock 3 e 7 dobras com Siri. IMC: OMS para adultos e Lipschitz a partir de 60 anos. São apoio à decisão; a conduta é da nutricionista.

Composição dos alimentos: Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada, NEPA/UNICAMP, 2011.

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

## Comandos

- `npm test`: testes dos cálculos
- `npm run build`: versão real, com Supabase
- `npm run build:demo`: página única de teste, vazia, que guarda os dados só no navegador
- `npm run build:amostra`: a mesma página com pacientes fictícios

## Segurança e LGPD

Dados de saúde são dados pessoais sensíveis. O uso real exige controles técnicos e organizacionais, política de privacidade, definição de finalidade/base legal, minimização de dados, controle de acesso, retenção, backups e plano de resposta a incidentes. O esquema SQL é um ponto de partida, não uma certificação de conformidade.
