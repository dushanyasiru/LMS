package com.ict.lms.web;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ict.lms.repo.AppUserRepository;
import com.ict.lms.security.AuthUser;
import com.ict.lms.service.ProgressService;
import com.ict.lms.web.dto.ProgressDto;

/** The logged-in student's class ranking and week-by-week improvement. */
@RestController
@RequestMapping("/api/progress")
@PreAuthorize("hasRole('STUDENT')")
public class ProgressController {

    private final AppUserRepository users;
    private final ProgressService progress;

    public ProgressController(AppUserRepository users, ProgressService progress) {
        this.users = users;
        this.progress = progress;
    }

    @GetMapping("/me")
    public ProgressDto me(@AuthenticationPrincipal AuthUser user) {
        return progress.progressFor(users.findById(user.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found")));
    }
}
