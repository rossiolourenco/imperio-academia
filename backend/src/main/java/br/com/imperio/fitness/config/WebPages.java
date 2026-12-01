package br.com.imperio.fitness.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class WebPages {
  @GetMapping({"/", "/index.html"})
  String home() {
    return "redirect:/home/Business%20Challenger/index.html";
  }

  @GetMapping({"/admin/home", "/admin-home"})
  String homeAdmin() {
    return "redirect:/admin-home.html";
  }

  @GetMapping({"/admin/portal", "/admin-portal"})
  String portalAdmin() {
    return "redirect:/admin-portal.html";
  }

  @GetMapping({"/login", "/login.html"})
  String login() {
    return "redirect:/cadastro.html#login";
  }

  @GetMapping("/cadastro-login.html")
  String legacyRegistration(
      @org.springframework.web.bind.annotation.RequestParam(required = false)
          java.util.UUID plano) {
    return "redirect:/cadastro.html" + (plano == null ? "" : "?plano=" + plano);
  }
}
