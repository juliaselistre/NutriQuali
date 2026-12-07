# Segurança — NutriQuali

- Não inserir dados reais de pacientes até concluir autenticação, políticas RLS, armazenamento privado, backups e testes.
- Nunca colocar tokens, segredos ou chaves privilegiadas no código ou em commits.
- Usar HTTPS e apenas chave anon/public no frontend; nunca expor a chave service_role.
- Documentos e exames devem ficar em bucket privado, com políticas por proprietário e links assinados temporários.
- Configurar MFA quando disponível, princípio do menor privilégio, logs de auditoria e backups testados.
- Revisar LGPD, base legal, aviso de privacidade, retenção e resposta a incidentes antes do uso clínico.
- Este documento e o esquema inicial não representam certificação de conformidade.
