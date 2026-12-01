-- Uploads pequenos persistem no PostgreSQL, inclusive em reinícios do Render Free.
ALTER TABLE arquivo_midia ADD COLUMN conteudo bytea;
ALTER TABLE arquivo_midia ADD CONSTRAINT arquivo_conteudo_tamanho
  CHECK (conteudo IS NULL OR octet_length(conteudo) BETWEEN 1 AND 5242880);
