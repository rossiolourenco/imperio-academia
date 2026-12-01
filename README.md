# Império Fitness

Projeto acadêmico integrado: Java 21, Spring Boot, PostgreSQL e interfaces dos integrantes, servidas pelo mesmo serviço.

## Executar

1. Configure PostgreSQL e exporte as variáveis de `.env.example` (Spring não carrega esse arquivo automaticamente).
2. Gere uma senha administrativa privada:
   ```sh
   umask 077
   openssl rand -base64 24 > /tmp/bootstrap-admin-password
   ```
3. Execute `npm ci && npm run build`.
4. Execute `cd backend && ./mvnw spring-boot:run`.
5. Abra `http://localhost:8080/`.

Para popular a apresentação, configure `APP_DEMO_DATA=true` e `DEMO_STUDENT_PASSWORD` com uma senha aleatória de 12–64 caracteres. O seed é idempotente e não substitui senhas já alteradas. Administrador: `admin@imperiofitness.local`; aluno fictício: `aluno@imperiofitness.local`. As senhas ficam somente no ambiente privado.

## Telas e fluxos

- `/`: Home publicada, planos e cadastro.
- `/cadastro.html#login`: acesso do aluno.
- `/cadastro.html?admin=1#login`: acesso administrativo.
- `/admin-home.html`: conteúdo, imagens, prévia, publicação e histórico da Home.
- `/admin-portal.html`: alunos, convites, matrículas, treinos, planos, mensalidades, pagamentos simulados, presença e notificações.
- `/portal.html`: perfil, fichas, cargas, rotina, frequência, plano e notificações.

Sem SMTP, ativação e recuperação usam links de uso único gerados pelo administrador e entregues ao aluno identificado. Cadastro público acadêmico permite login imediato. Notificações são entregues no portal. Pagamentos, catraca e biometria não têm integração externa.

## Verificar

```sh
npm run typecheck && npm test && npm run build
./scripts/test-backend.sh
```

Com a aplicação local ativa, `SMOKE_ADMIN_PASSWORD` definido e cadastro sem ativação obrigatória: `python3 scripts/smoke-integrated.py`. O teste cria dados fictícios.

## Render

Use o Blueprint `render.yaml`, branch `integration/imperio-fitness`: um Web Service Docker e um PostgreSQL, ambos `free`. Sincronize o Blueprint para aplicar novas variáveis; forneça `BOOTSTRAP_ADMIN_PASSWORD` como segredo. `DEMO_STUDENT_PASSWORD` é gerada pelo Render. Confirme `PUBLIC_ORIGIN` com a URL real do serviço.

Uploads ficam no PostgreSQL, com limite acadêmico total de 40 MiB. O Render Free suspende o serviço por inatividade e o PostgreSQL gratuito expira após 30 dias; exporte os dados antes da expiração para preservar a apresentação. Consulte `EXECUTION_STATUS.md` para o que foi efetivamente validado.
