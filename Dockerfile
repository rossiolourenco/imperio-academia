# syntax=docker/dockerfile:1
FROM node:22-alpine AS frontend
WORKDIR /frontend
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY public ./public
COPY admin-home.html admin-portal.html vite.config.ts tsconfig.json ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY backend/pom.xml backend/pom.xml
COPY backend/src backend/src
COPY --from=frontend /frontend/dist ./dist
RUN mvn -f backend/pom.xml -q -DskipTests package

FROM eclipse-temurin:21-jre-jammy AS runtime
WORKDIR /app
COPY --from=build /workspace/backend/target/fitness-api-*.jar /app/app.jar
ENV PORT=10000
EXPOSE 10000
ENTRYPOINT ["sh","-c","\
if [ -n \"$BOOTSTRAP_ADMIN_PASSWORD\" ]; then \
  printf '%s' \"$BOOTSTRAP_ADMIN_PASSWORD\" > /tmp/bootstrap-admin-password; \
  chmod 600 /tmp/bootstrap-admin-password; \
fi; \
export DB_URL=\"jdbc:postgresql://${DB_HOST}:${DB_PORT}/${DB_NAME}?currentSchema=fitness\"; \
exec java -XX:MaxRAMPercentage=55 -XX:MaxMetaspaceSize=160m -Xss512k -Dserver.port=${PORT} -jar /app/app.jar"]
