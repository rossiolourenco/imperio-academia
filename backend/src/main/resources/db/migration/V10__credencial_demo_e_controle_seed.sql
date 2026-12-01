-- Revoga apenas a credencial fixa do protótipo; senhas já alteradas são preservadas.
UPDATE usuario SET senha_hash='!rotation-required',ativo=false,auth_version=auth_version+1
WHERE id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
AND senha_hash='$2a$10$hD1HyWCRuUwGTLIrKLFfJ.wozfI1wHqoNO9YZCJMJVtbin39l4F/W';
CREATE TABLE demo_inicializacao (chave varchar(80) PRIMARY KEY, criada_em timestamptz NOT NULL DEFAULT now());
