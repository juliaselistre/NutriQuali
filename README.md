# NutriQuali

Sistema web de gestão nutricional clínica, pensado para uso individual por uma nutricionista.

## Estado atual

**Versão 0.1 — fundação visual e técnica.** Inclui interface responsiva inicial, navegação entre módulos, calculadora de apoio (Mifflin-St Jeor, GET estimado, IMC e distribuição ilustrativa de macros) e esquema SQL inicial com isolamento por usuário via Row Level Security (RLS).

Ainda não é um sistema clínico pronto para produção: cadastro, prontuário, anexos, TACO, relatórios, autenticação e persistência precisam ser implementados e testados. Não inserir dados reais de pacientes nesta versão.

## Executar localmente

Requisitos: Node.js 20+ e npm.

```bash
npm install
cp .env.example .env
npm run dev
```

## Backend seguro

1. Criar um projeto Supabase.
2. Configurar autenticação individual e MFA quando disponível.
3. Revisar e executar `supabase/schema.sql` no ambiente correto.
4. Criar bucket privado para documentos e exames, com políticas RLS e URLs assinadas de curta duração.
5. Configurar apenas URL e chave anon/public no frontend. Nunca publicar `service_role`.
6. Testar isolamento entre usuários, backups, recuperação, exclusão e auditoria antes de inserir dados reais.

## Próximas entregas

- Autenticação e sessão segura.
- Cadastro e prontuário longitudinal.
- Anamnese, alergias, restrições e objetivos.
- Antropometria e gráficos de evolução.
- Exames e armazenamento privado de anexos.
- Planejamento alimentar e integração licenciada/atribuída da TACO.
- Exportação de plano alimentar e relatórios em PDF.

## Segurança e LGPD

Dados de saúde são dados pessoais sensíveis. O uso real exige controles técnicos e organizacionais, política de privacidade, definição de finalidade/base legal, minimização de dados, controle de acesso, retenção, backups e plano de resposta a incidentes. O esquema SQL é um ponto de partida, não uma certificação de conformidade.