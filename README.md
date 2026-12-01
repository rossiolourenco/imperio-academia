# Império Fitness

Sistema acadêmico integrado: Spring Boot 3.5 (Java 21) + PostgreSQL, com
front-end estático servido pela própria API.

## Execução local

1. Suba um PostgreSQL e crie o usuário/banco `fitness_app` / `imperio_fitness`.
2. Copie `.env.example` para o ambiente e ajuste as variáveis.
3. Crie o arquivo de senha do administrador (owner-only):
   ```bash
   printf 'Str0ng!DemoPass#2026' > /tmp/bootstrap-admin-password
   chmod 600 /tmp/bootstrap-admin-password
   ```
4. Inicie a API:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
5. Acesse `http://localhost:8080/`.

Credenciais demonstrativas são geradas no primeiro start via bootstrap.
Não publique senhas no repositório.

## Deploy

Consulte `render.yaml` e `Dockerfile` para publicação no Render
(Web Service + PostgreSQL gratuitos).

## Funcionalidades

Home pública, cadastro/login, portal do aluno, administração da home e do
portal, planos, matrículas, treinos, mensalidades, notificações e mídia.
Recursos externos (catraca, biometria, pagamentos) são simulados.
