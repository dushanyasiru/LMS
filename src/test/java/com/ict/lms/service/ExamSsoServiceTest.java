package com.ict.lms.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;

import com.ict.lms.model.AppUser;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

class ExamSsoServiceTest {

    private static final String SECRET = "unit-test-sso-secret-0123456789-abcdefghij";

    @Test
    void issuesAShortLivedSignedPassInTheUrlFragment() {
        var svc = new ExamSsoService(SECRET, "https://exams.example.com/");
        AppUser u = new AppUser();
        u.setEmail("kasun@example.com");
        u.setFullName("Kasun W");
        u.setGrade(11);

        String url = svc.linkFor(u);
        assertTrue(url.startsWith("https://exams.example.com/sso#token="));

        var claims = Jwts.parser().verifyWith(Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8)))
                .requireIssuer("stack-ict-lms").requireAudience("stack-exams").build()
                .parseSignedClaims(url.substring(url.indexOf('=') + 1)).getPayload();
        assertEquals("kasun@example.com", claims.getSubject());
        assertEquals("Kasun W", claims.get("name"));
        assertEquals(11, claims.get("grade"));
        assertTrue(claims.getExpiration().getTime() - claims.getIssuedAt().getTime() <= 121_000);
    }

    @Test
    void fallsBackToTheLoginPageWhenNoSecretIsConfigured() {
        var svc = new ExamSsoService("", "https://exams.example.com");
        assertFalse(svc.enabled());
        assertEquals("https://exams.example.com/login", svc.loginUrl());
    }
}
