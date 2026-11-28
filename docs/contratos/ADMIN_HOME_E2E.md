# Integração local da Admin Home

A Admin Home usa o Fastify da branch e o PostgreSQL. A execução abaixo assume o cluster isolado inicializado em `.env.admin-home-data/pg`, a configuração local em `.env` e a conta criada pelo script oficial. O cluster escuta em `127.0.0.1:55432` e usa o banco `imperio_admin_home_e2e`. As credenciais administrativas ficam em `.env.admin-home-admin`. Todos esses caminhos locais são ignorados pelo Git.

Se o cluster tiver sido parado, inicie com PowerShell na raiz do projeto:

```powershell
pg_ctl -D .env.admin-home-data/pg -l .env.admin-home-data/postgres.log -o "-h 127.0.0.1 -p 55432" -w start
```

Em terminais separados, execute `npm.cmd run dev:api` e `npm.cmd run dev -- --host localhost --port 5173 --strictPort`. A Admin Home fica em `http://localhost:5173/admin/home`. Use o mesmo host para login e edição, pois a sessão é armazenada em cookie.

Para executar o teste HTTP/SQL, use `node --test src/features/admin-home/services/adminHome.e2e.mjs` com o ambiente isolado ativo. Antes de enviar operações de escrita, a suíte confere o endereço e o nome do banco, o diretório do cluster e a identidade da conta administrativa no PostgreSQL. Ela envia e recupera PNG, JPEG e WebP, publica dados de teste e deixa um rascunho no banco. Pode ser reexecutada nesse banco. Ela roda separadamente do Vitest.

## Contrato para a Home pública

A entrada React atual em `/` é provisória. A Home pública pode consumir `sitePublicado()` em `src/lib/api.ts`, que faz `GET /api/site` sem precisar de sessão. A API devolve `{id, conteudo}`. Antes da primeira publicação, devolve `{id:null,conteudo:{}}`. Depois, `id` é o identificador da versão publicada. O rascunho administrativo fica separado.

| Seção | Campos utilizados pela Admin Home |
|---|---|
| `banner` | `titulo`, `descricao`, `imagem`, `texto_botao`, `destino`, `ativo`, `midia_id` |
| `apresentacao` | `titulo`, `descricao`, `imagem`, `midia_id` e `diferenciais` com `id`, `titulo`, `descricao`, `ativo` |
| `planos` | `id`, `nome`, `descricao`, `valor`, `periodo`, `beneficios`, `link_nextfit`, `botao_ativo`, `ativo`, `destaque`, `ordem` |
| `galeria` | `id`, `midia_id`, `imagem`, `legenda`, `visivel`, `ordem` |
| `contato` | `whatsapp`, `link_whatsapp`, `instagram`, `link_instagram`, `endereco`, `horarios`, `outros` |
| `config_visual` | `bg`, `panel`, `panel2`, `gold`, `gold2`, `text`, `muted`, `border` |

Trate seções ausentes e chaves adicionais. Exiba banner e planos ativos, filtre diferenciais desativados e fotos ocultas. Ordene planos e fotos por `ordem`. Imagens enviadas pela Admin Home são servidas em `/uploads/:name`. Renderize textos como texto, aplique a validação de URLs antes de montar links e aceite cores apenas com o formato hexadecimal esperado.

## Limitações observáveis da API atual

O rascunho é global. A interface compara o snapshot remoto antes de escrever, mas a API não faz escrita condicional por revisão. Duas gravações concorrentes são serializadas no banco e a última gravação substitui a anterior. O logout limpa o cookie no cliente. A invalidação antecipada do JWT no servidor exigiria uma mudança de backend.

A interface rejeita arquivos acima de 5 MiB. Na validação direta do Fastify, a resposta para um PNG acima desse limite alternou entre `413` e `200`. A suíte exige `413` para detectar o problema até a correção no backend.
