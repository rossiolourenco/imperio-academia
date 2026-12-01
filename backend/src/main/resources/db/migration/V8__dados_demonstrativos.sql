-- Dados ficticios para apresentacao academica (idempotente).
INSERT INTO plano (id,nome,descricao,preco_atual,periodicidade,limite_acessos_semana,beneficios_json,ativo,publico,revisao)
VALUES
 ('11111111-1111-1111-1111-111111111111','Acesso livre','Treinos sem limite de acessos semanais.',149.90,'MENSAL',NULL,'["Treinos ilimitados","Avaliação física","Acompanhamento profissional"]',true,true,0),
 ('22222222-2222-2222-2222-222222222222','3 acessos por semana','Plano com três acessos semanais.',99.90,'MENSAL',3,'["3 acessos semanais","Treino personalizado"]',true,true,0),
 ('33333333-3333-3333-3333-333333333333','2 acessos por semana','Plano com dois acessos semanais.',79.90,'MENSAL',2,'["2 acessos semanais"]',true,true,0)
ON CONFLICT DO NOTHING;

INSERT INTO usuario (id,email,senha_hash,nome,papel,ativo,email_verificado_em)
VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','aluno@imperiofitness.local','$2a$10$hD1HyWCRuUwGTLIrKLFfJ.wozfI1wHqoNO9YZCJMJVtbin39l4F/W','Aluno Demonstracao','ALUNO',true,now())
ON CONFLICT DO NOTHING;

INSERT INTO aluno (id,usuario_id,celular,data_nascimento,objetivo,meta_mensal,status_biometria)
VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','+5591999999999','2000-01-01','Condicionamento físico',16,'INTEGRADA')
ON CONFLICT DO NOTHING;

INSERT INTO matricula (id,aluno_id,plano_id,origem,status)
VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb','22222222-2222-2222-2222-222222222222','ADMIN','PENDENTE')
ON CONFLICT DO NOTHING;

INSERT INTO exercicio (id,nome,grupo_muscular,instrucoes,ativo)
VALUES
 ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1','Supino reto','Peito','Deitar no banco e empurrar a barra.',true),
 ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2','Agachamento','Pernas','Flexionar joelhos mantendo postura.',true),
 ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3','Remada baixa','Costas','Puxar a barra em direção ao abdômen.',true)
ON CONFLICT DO NOTHING;

INSERT INTO modelo_treino (id,nome,divisao,descricao,status,criado_por,revisao)
VALUES ('dddddddd-dddd-dddd-dddd-dddddddddddd','Treino ABC — Iniciante','ABC','Modelo demonstrativo.','APROVADO','aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',0)
ON CONFLICT DO NOTHING;

INSERT INTO modelo_exercicio (id,modelo_id,exercicio_id,dia_treino,ordem,series,repeticoes)
VALUES
 ('ffffffff-ffff-ffff-ffff-fffffffffff1','dddddddd-dddd-dddd-dddd-dddddddddddd','eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1','A',0,3,'12'),
 ('ffffffff-ffff-ffff-ffff-fffffffffff2','dddddddd-dddd-dddd-dddd-dddddddddddd','eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee3','B',0,3,'12'),
 ('ffffffff-ffff-ffff-ffff-fffffffffff3','dddddddd-dddd-dddd-dddd-dddddddddddd','eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2','C',0,3,'12')
ON CONFLICT DO NOTHING;
