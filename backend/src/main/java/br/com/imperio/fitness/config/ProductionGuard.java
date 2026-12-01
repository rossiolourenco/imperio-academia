package br.com.imperio.fitness.config;

import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("prod")
public class ProductionGuard {
  public ProductionGuard(
      @Value("${server.servlet.session.cookie.secure}") boolean secure,
      @Value("${app.origin}") String origin,
      @Value("${app.media-dir}") String media,
      @Value("${springdoc.api-docs.enabled}") boolean docs) {
    if (!secure || !origin.startsWith("https://") || !Path.of(media).isAbsolute() || docs)
      throw new IllegalStateException(
          "Production requires HTTPS cookies/origin, absolute storage and disabled public docs");
  }
}
