# EXECUTION STATUS

Atualizado em 01/12/2026. Branch: `integration/imperio-fitness`.

## Integração

- Todas as branches remotas dos integrantes são ancestrais da integração, conferido após `git fetch`: admin-home, backend Spring/PostgreSQL, portal-aluno, tela-cadastro, tela-home, portal-adm e main.
- Home, cadastro/login e os dois painéis administrativos são compilados/empacotados no mesmo JAR. Interfaces conectadas à API com sessão, CSRF e controle de papéis.
- Fluxos de alunos, matrículas, planos, cobranças/pagamentos simulados, exercícios, modelos, fichas/aprovação, cargas, rotina, frequência e notificações persistem no PostgreSQL.
- Migrations V1–V8 preservadas. V9 persiste imagens no PostgreSQL; V10 revoga a senha fixa anterior do aluno demonstrativo. Seed idempotente habilitado no Blueprint, com senha gerada fora do Git.
- Convites de ativação e recuperação: links manuais de uso único emitidos pelo administrador. Sem SMTP; notificações entregues no portal. Biometria, catraca e pagamentos externos são simulações identificadas.

## Verificação

- Build Vite, TypeScript e 9 testes frontend passaram. Vitest atualizado; `npm audit` sem vulnerabilidades.
- JAR compilado e 6 testes unitários backend passaram.
- A suíte PostgreSQL/Testcontainers passou com 48 testes durante a integração. Foi acrescentado teste de recuperação manual; execução atual completa será feita no GitHub Actions.
- Docker local apresentou erro de I/O no armazenamento do Colima. Workflow da branch executa frontend, integração PostgreSQL, auditoria backend e build Docker em Ubuntu.
- Smoke HTTP completo passou no perfil `prod` via HTTPS local, com certificado confiado explicitamente, cookies seguros e pool de três conexões; incluiu recuperação e revogação de sessões.
- Navegador: cadastro/login, perfil, criação de exercício, rascunho/publicação da Home e navegação dos painéis conferidos. Dez capturas reais geradas para a apresentação.
- Banco de teste nativo isolado usado após falha de I/O no Docker; não foram removidos dados dos containers existentes.

## Publicação

- Render: Blueprint `imperio-academia`, serviço `imperio-fitness-web`, banco `imperio-fitness-db`, planos gratuitos.
- A última consulta a `https://imperio-fitness-web.onrender.com/actuator/health` retornou HTTP 503; a nova versão ainda precisa ser confirmada online.
- Sincronizar o Blueprint para incluir `APP_DEMO_DATA`, `DEMO_STUDENT_PASSWORD` e pool de três conexões. Confirmar `PUBLIC_ORIGIN` e segredo `BOOTSTRAP_ADMIN_PASSWORD` no Render.
- Bootstrap não sobrescreve senha de administrador existente. Se a conta utilizou a antiga senha de exemplo do README, deve ser alterada antes da apresentação pública.
- Próximo passo: publicar o commit, acompanhar CI e executar/validar deploy no Render. PR e merge em main aguardam validação online e autorização.
