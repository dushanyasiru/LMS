package com.ict.lms.service;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.ict.lms.model.AppUser;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

/**
 * Issues a 2-minute, single-use, signed "hand-off pass" so a logged-in student can open the Stack Exams
 * portal without typing credentials again. The pass is signed with a secret shared only by the
 * two backends (app.sso.secret); it is NOT the LMS login token and can't be used on the LMS.
 */
@Service
public class ExamSsoService {

    public static final String ISSUER = "stack-ict-lms";
    public static final String AUDIENCE = "stack-exams";
    private static final long VALID_MS = 120_000L; // single-use, so a little slack for a sleeping server is safe

    private final SecretKey key;
    private final String examsUrl;

    public ExamSsoService(@Value("${app.sso.secret:}") String secret,
                          @Value("${app.exams.url:https://stack-exams-ten.vercel.app}") String examsUrl) {
        String s = secret == null ? "" : secret.trim(); // a pasted value often carries a trailing space/newline
        this.key = s.length() >= 32 ? Keys.hmacShaKeyFor(s.getBytes(StandardCharsets.UTF_8)) : null;
        this.examsUrl = examsUrl.replaceAll("/+$", "");
    }

    public boolean enabled() {
        return key != null;
    }

    /** The full Stack Exams URL that signs the student in. The pass travels in the #fragment so it never reaches server logs. */
    public String linkFor(AppUser student) {
        Date now = new Date();
        String pass = Jwts.builder()
                .issuer(ISSUER)
                .audience().add(AUDIENCE).and()
                .subject(student.getEmail())
                .claim("name", student.getFullName())
                .claim("grade", student.getGrade())
                .id(UUID.randomUUID().toString())
                .issuedAt(now)
                .expiration(new Date(now.getTime() + VALID_MS))
                .signWith(key)
                .compact();
        return examsUrl + "/sso#token=" + pass;
    }

    public String loginUrl() {
        return examsUrl + "/login";
    }
}
