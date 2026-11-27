package com.ict.lms.web;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ict.lms.repo.AppUserRepository;
import com.ict.lms.security.AuthUser;
import com.ict.lms.service.ExamSsoService;

/** Where the "Exams" button sends a student: straight into Stack Exams, already signed in. */
@RestController
@RequestMapping("/api/exam-link")
@PreAuthorize("hasRole('STUDENT')")
public class ExamLinkController {

    private final AppUserRepository users;
    private final ExamSsoService sso;

    public ExamLinkController(AppUserRepository users, ExamSsoService sso) {
        this.users = users;
        this.sso = sso;
    }

    @PostMapping
    public Map<String, Object> link(@AuthenticationPrincipal AuthUser me) {
        var student = users.findById(me.id())
                .filter(u -> u.isEnabled())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Account not active"));
        // When the shared secret isn't configured, fall back to the normal login page.
        return sso.enabled()
                ? Map.of("url", sso.linkFor(student), "signedIn", true)
                : Map.of("url", sso.loginUrl(), "signedIn", false);
    }
}
