package com.ict.lms.config;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.TimeUnit;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Faster page loads:
 *  - index.html is served with a content-hash version ({{v}}) on its CSS/JS links and is always revalidated,
 *  - /js, /css (versioned by that hash) are cached by the browser for a year, so repeat visits skip the download,
 *  - images are cached for a day.
 * After a deploy the hash changes, so visitors get the new files immediately.
 */
@Configuration
public class StaticAssetsConfig implements WebMvcConfigurer {

    private static final String[] VERSIONED = {"static/css/styles.css", "static/js/app.js", "static/js/kungfu.js"};

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        CacheControl forever = CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable();
        registry.addResourceHandler("/js/**").addResourceLocations("classpath:/static/js/").setCacheControl(forever);
        registry.addResourceHandler("/css/**").addResourceLocations("classpath:/static/css/").setCacheControl(forever);
        registry.addResourceHandler("/img/**").addResourceLocations("classpath:/static/img/")
                .setCacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic());
    }

    /** Serves the home page with the version token filled in. */
    @RestController
    static class IndexController {
        private final String html;

        IndexController() throws Exception {
            String template;
            try (InputStream in = new ClassPathResource("static/index.html").getInputStream()) {
                template = new String(in.readAllBytes(), StandardCharsets.UTF_8);
            }
            this.html = template.replace("{{v}}", version());
        }

        private static String version() throws Exception {
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            for (String path : VERSIONED) {
                try (InputStream in = new ClassPathResource(path).getInputStream()) {
                    sha.update(in.readAllBytes());
                }
            }
            StringBuilder hex = new StringBuilder();
            for (byte b : sha.digest()) hex.append(String.format("%02x", b));
            return hex.substring(0, 12);
        }

        @GetMapping({"/", "/index.html"})
        public ResponseEntity<String> index() {
            return ResponseEntity.ok()
                    .contentType(new MediaType("text", "html", StandardCharsets.UTF_8))
                    .cacheControl(CacheControl.noCache())
                    .body(html);
        }
    }
}
