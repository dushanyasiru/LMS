package com.ict.lms.web;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ict.lms.service.ProgressService;
import com.ict.lms.web.dto.ParentSummaryDto;

/** Teacher-only: each student's month as a ready-to-send parent message. */
@RestController
@RequestMapping("/api/parent-summaries")
@PreAuthorize("hasRole('TEACHER')")
public class ParentSummaryController {

    private final ProgressService progress;

    public ParentSummaryController(ProgressService progress) {
        this.progress = progress;
    }

    /** @param month yyyy-MM (defaults to the current month) */
    @GetMapping
    public List<ParentSummaryDto> list(@RequestParam(required = false) String month) {
        YearMonth ym;
        try {
            ym = month == null || month.isBlank() ? YearMonth.from(LocalDate.now(ProgressService.ZONE)) : YearMonth.parse(month);
        } catch (DateTimeParseException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "month must look like 2026-11");
        }
        return progress.parentSummaries(ym);
    }
}
