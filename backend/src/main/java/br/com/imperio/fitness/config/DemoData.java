package br.com.imperio.fitness.config;

import br.com.imperio.fitness.commercial.*;
import br.com.imperio.fitness.home.*;
import br.com.imperio.fitness.identity.AuthService;
import br.com.imperio.fitness.security.Actor;
import br.com.imperio.fitness.shared.*;
import br.com.imperio.fitness.training.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

@Component
@Order(1)
@ConditionalOnProperty(name = "app.demo-data", havingValue = "true")
public class DemoData implements ApplicationRunner {
  private final SqlRepository sql;
  private final TransactionTemplate tx;
  private final PasswordEncoder passwords;
  private final CommercialService commercial;
  private final TrainingService training;
  private final HomeService home;
  private final BusinessClock clock;
  private final String password;

  public DemoData(
      SqlRepository sql,
      TransactionTemplate tx,
      PasswordEncoder passwords,
      CommercialService commercial,
      TrainingService training,
      HomeService home,
      BusinessClock clock,
      @Value("${DEMO_STUDENT_PASSWORD}") String password) {
    this.sql = sql;
    this.tx = tx;
    this.passwords = passwords;
    this.commercial = commercial;
    this.training = training;
    this.home = home;
    this.clock = clock;
    this.password = password;
  }

  @Override
  public void run(ApplicationArguments args) {
    AuthService.checkPassword(password, password);
    tx.executeWithoutResult(
        status -> {
          sql.list("SELECT pg_advisory_xact_lock(918275)");
          UUID user = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
          UUID student = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");
          sql.update(
              "UPDATE usuario SET senha_hash=?,ativo=true WHERE id=? AND senha_hash='!rotation-required'",
              passwords.encode(password),
              user);
          if (sql.count("SELECT count(*) FROM demo_inicializacao WHERE chave='integracao-v1'") > 0)
            return;
          UUID admin =
              sql.id(
                  "SELECT id FROM usuario WHERE papel='ADMIN' AND ativo ORDER BY criado_em LIMIT 1");
          Actor actor = new Actor(admin, "ADMIN", 0, Instant.now().getEpochSecond());
          UUID template = UUID.fromString("dddddddd-dddd-dddd-dddd-dddddddddddd");
          sql.update("UPDATE modelo_treino SET criado_por=? WHERE id=?", admin, template);
          sql.update("UPDATE aluno SET status_biometria='NAO_CONFIGURADA' WHERE id=?", student);
          UUID enrollment = UUID.fromString("cccccccc-cccc-cccc-cccc-cccccccccccc");
          if (sql.count(
                  "SELECT count(*) FROM matricula WHERE id=? AND status='PENDENTE'", enrollment)
              > 0)
            commercial.decideEnrollment(
                actor,
                enrollment,
                new CommercialDtos.Decision(
                    true,
                    "Dados fictícios para apresentação",
                    clock.today(),
                    Math.min(clock.today().getDayOfMonth(), 28)));
          var contract =
              sql.one(
                  "SELECT * FROM contrato WHERE aluno_id=? ORDER BY criado_em DESC LIMIT 1",
                  student);
          for (var charge :
              sql.list(
                  "SELECT * FROM cobranca WHERE contrato_id=? AND status='ABERTA'",
                  contract.get("id")))
            commercial.pay(
                actor,
                new CommercialDtos.Payment(
                    (UUID) charge.get("id"),
                    (BigDecimal) charge.get("valor"),
                    "PIX",
                    "DEMO-SEED-" + charge.get("id")));
          if (sql.count("SELECT count(*) FROM ficha_treino WHERE aluno_id=?", student) == 0)
            training.createSheet(
                actor,
                student,
                new TrainingDtos.Sheet("Treino ABC — Demonstração", template, List.of()),
                true);
          for (int i = 0; i < 3; i++)
            sql.update(
                "INSERT INTO acesso_catraca(aluno_id,ocorrido_em,origem,evento_externo_id,resultado) VALUES(?,?,'SIMULACAO_ACADEMICA',?,'PERMITIDO') ON CONFLICT DO NOTHING",
                student,
                java.sql.Timestamp.from(Instant.now().minusSeconds(i * 86400L)),
                "demo-presenca-" + i);
          for (String category : List.of("GERAL", "TREINO", "COBRANCA"))
            sql.update(
                "INSERT INTO preferencia_notificacao(aluno_id,categoria,canal,habilitada) VALUES(?,?,'PORTAL',true) ON CONFLICT DO NOTHING",
                student,
                category);
          UUID notice =
              sql.id(
                  "INSERT INTO notificacao(titulo,categoria,mensagem,criada_por,status,chave_deduplicacao,publico_alvo,canal,payload_hash) VALUES('Bem-vindo à Império Fitness','GERAL','Dados fictícios para apresentação. Pagamentos e catraca são simulados.',?,'PROCESSADA','demo-boas-vindas','ALUNO','PORTAL',repeat('0',64)) RETURNING id",
                  admin);
          sql.update(
              "INSERT INTO entrega_notificacao(notificacao_id,aluno_id,canal,status,enviada_em,tentativas) VALUES(?,?,'PORTAL','ENVIADA',now(),1)",
              notice,
              student);
          if (sql.count("SELECT count(*) FROM versao_home") == 0) {
            UUID hero = image(admin, "hero.jpg");
            List<HomeDtos.Gallery> gallery = new ArrayList<>();
            for (String file :
                List.of(
                    "fachada-academia.jpeg",
                    "sala-musculacao.jpeg",
                    "area-de-treino.jpeg",
                    "equipamentos.jpeg",
                    "pesos-livres.jpeg",
                    "academia-iluminada.jpeg"))
              gallery.add(
                  new HomeDtos.Gallery(
                      image(admin, file), file.replace(".jpeg", "").replace('-', ' '), true));
            var content =
                new HomeDtos.Content(
                    new HomeDtos.Banner(
                        hero,
                        "TREINE NO SEU RITMO. CONQUISTE SEU IMPÉRIO.",
                        "Estrutura e orientação para você evoluir todos os dias.",
                        "Matricule-se",
                        "#planos",
                        true),
                    new HomeDtos.About(
                        "SOBRE A IMPÉRIO FITNESS",
                        "Um espaço para levar seu treino a sério, com acolhimento e orientação.",
                        gallery.get(1).arquivoId(),
                        List.of(
                            new HomeDtos.Feature(
                                "Equipamentos", "Estrutura completa para seu treino.", true),
                            new HomeDtos.Feature(
                                "Orientação", "Acompanhamento profissional.", true))),
                    new HomeDtos.Contact(
                        "",
                        "",
                        "",
                        "",
                        "Academia demonstrativa — apresentação acadêmica",
                        "Segunda a sexta: 6h às 22h. Sábado: 8h às 14h.",
                        ""),
                    Map.of(
                        "bg", "#08090b", "panel", "#151517", "panel2", "#202024", "gold", "#ffc21a",
                        "gold2", "#d6a100", "text", "#ffffff", "muted", "#b0b0b8", "border",
                        "#333337"),
                    gallery,
                    sql
                        .list("SELECT id FROM plano WHERE ativo AND publico ORDER BY preco_atual")
                        .stream()
                        .map(p -> new HomeDtos.PlanReference((UUID) p.get("id"), false))
                        .toList());
            var draft = home.save(actor, new HomeDtos.Draft(0, content));
            home.publish(
                actor,
                new HomeDtos.Publish(
                    (UUID) draft.get("id"), ((Number) draft.get("revisao")).longValue()));
          }
          sql.update("INSERT INTO demo_inicializacao(chave) VALUES('integracao-v1')");
        });
  }

  private UUID image(UUID admin, String file) {
    try (var stream =
        new ClassPathResource("static/home/Business Challenger/img/" + file).getInputStream()) {
      byte[] bytes = stream.readAllBytes();
      var image = javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(bytes));
      UUID id = UUID.randomUUID();
      sql.update(
          "INSERT INTO arquivo_midia(id,chave_storage,tipo_mime,tamanho_bytes,largura,altura,alt_text,enviado_por,conteudo) VALUES(?,?,'image/jpeg',?,?,?,?,?,?)",
          id,
          id + ".jpg",
          bytes.length,
          image.getWidth(),
          image.getHeight(),
          file,
          admin,
          bytes);
      return id;
    } catch (java.io.IOException ex) {
      throw new IllegalStateException("Imagem institucional indisponível", ex);
    }
  }
}
