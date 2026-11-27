package com.ict.lms.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.ict.lms.model.AppUser;
import com.ict.lms.model.Assignment;
import com.ict.lms.model.Role;
import com.ict.lms.model.Submission;
import com.ict.lms.repo.AppUserRepository;
import com.ict.lms.repo.AssignmentRepository;
import com.ict.lms.repo.ClassPaymentRepository;
import com.ict.lms.repo.ClassSessionRepository;
import com.ict.lms.repo.SessionPaymentRepository;
import com.ict.lms.repo.SubmissionRepository;
import com.ict.lms.web.dto.ParentSummaryDto;
import com.ict.lms.web.dto.ProgressDto;

class ProgressServiceTest {

    private static final ZoneId Z = ProgressService.ZONE;

    private AppUserRepository users;
    private SubmissionRepository subs;
    private AssignmentRepository assignments;
    private ProgressService service;
    private AppUser kasun, nimal, sanduni, otherGrade;
    private final LocalDate today = LocalDate.now(Z);

    private static AppUser student(long id, String name, int grade, String parentPhone) {
        AppUser u = new AppUser();
        u.setId(id);
        u.setFullName(name);
        u.setEmail(name.toLowerCase().replace(' ', '.') + "@x.com");
        u.setRole(Role.STUDENT);
        u.setGrade(grade);
        u.setParentPhone(parentPhone);
        return u;
    }

    private Submission graded(AppUser s, int marks, LocalDate on) {
        Assignment a = new Assignment();
        a.setGrade(s.getGrade());
        Submission x = new Submission();
        x.setAssignment(a);
        x.setStudent(s);
        x.setFilePath("f");
        x.setMarks(marks);
        x.setSubmittedAt(on.atStartOfDay(Z).toInstant());
        x.setGradedAt(on.atTime(12, 0).atZone(Z).toInstant());
        return x;
    }

    @BeforeEach
    void setUp() {
        users = mock(AppUserRepository.class);
        subs = mock(SubmissionRepository.class);
        assignments = mock(AssignmentRepository.class);
        ClassPaymentRepository enrolments = mock(ClassPaymentRepository.class);
        ClassSessionRepository sessions = mock(ClassSessionRepository.class);
        SessionPaymentRepository sp = mock(SessionPaymentRepository.class);
        ClassDateGenerator gen = mock(ClassDateGenerator.class);
        service = new ProgressService(users, subs, assignments, enrolments, sessions, sp, gen);

        kasun = student(1, "Kasun Wijesinghe", 11, "0771234567");
        nimal = student(2, "Nimal Perera", 11, null);
        sanduni = student(3, "Sanduni Kumari", 11, "+94 71 222 3333");
        otherGrade = student(4, "Grade Ten", 10, null);
        when(users.findByRole(Role.STUDENT)).thenReturn(List.of(kasun, nimal, sanduni, otherGrade));
        when(enrolments.findAll()).thenReturn(List.of());
        when(assignments.findAll()).thenReturn(List.of());
        when(sp.findByStudentId(org.mockito.ArgumentMatchers.anyLong())).thenReturn(List.of());
    }

    @Test
    void ranksWithinGradeAndSharesTiedRanks() {
        LocalDate d = today.minusDays(1);
        when(subs.findAllFetchAll()).thenReturn(List.of(
                graded(kasun, 70, d), graded(kasun, 80, d),   // 75
                graded(nimal, 90, d),                          // 90
                graded(sanduni, 75, d),                        // 75 -> ties with Kasun
                graded(otherGrade, 100, d)));                  // other grade: ignored
        ProgressDto p = service.progressFor(kasun);
        assertTrue(p.hasData());
        assertEquals(2, p.rank());            // Nimal is ahead; Sanduni ties Kasun
        assertEquals(3, p.rankedCount());     // grade 10 student not counted
        assertEquals(75.0, p.average());
        assertEquals(80.0, p.cohortAverage()); // mean of 75, 90, 75
        assertEquals(2, p.gradedCount());
        assertEquals(8, p.weeks().size());
        // leaderboard: Nimal, then Kasun and Sanduni both rank 2; names shortened
        assertEquals("Nimal P.", p.leaderboard().get(0).name());
        assertEquals(1, p.leaderboard().get(0).rank());
        assertTrue(p.leaderboard().stream().anyMatch(r -> r.me() && r.rank() == 2));
        assertTrue(p.leaderboard().stream().noneMatch(r -> r.name().contains("Ten")));
        // this week has marks (yesterday) unless yesterday was last week; at least one week point is filled
        assertTrue(p.weeks().stream().anyMatch(w -> w.mine() != null && w.mine() == 75.0));
    }

    @Test
    void studentWithNoMarksHasNoRank() {
        when(subs.findAllFetchAll()).thenReturn(List.of(graded(nimal, 90, today)));
        ProgressDto p = service.progressFor(kasun);
        assertFalse(p.hasData());
        assertNull(p.rank());
        assertEquals(1, p.rankedCount());
    }

    @Test
    void parentSummaryUsesMonthMarksRankPhoneAndMessages() {
        YearMonth ym = YearMonth.from(today);
        LocalDate inMonth = ym.atDay(1);
        LocalDate lastMonth = ym.minusMonths(1).atDay(15);
        when(subs.findAllFetchAll()).thenReturn(List.of(
                graded(kasun, 80, inMonth), graded(kasun, 60, lastMonth),
                graded(nimal, 90, inMonth)));
        Assignment a = new Assignment();
        a.setGrade(11);
        a.setCreatedAt(inMonth.atTime(9, 0).atZone(Z).toInstant());
        when(assignments.findAll()).thenReturn(List.of(a));

        List<ParentSummaryDto> out = service.parentSummaries(ym);
        ParentSummaryDto k = out.stream().filter(s -> s.studentId() == 1).findFirst().orElseThrow();
        assertEquals(80.0, k.average());          // only this month's mark
        assertEquals(60.0, k.prevMonthAverage());
        assertEquals(2, k.rank());                // Nimal 90 ahead
        assertEquals(2, k.rankedCount());
        assertEquals(1, k.assignmentsTotal());
        assertEquals(1, k.submitted());
        assertEquals("94771234567", k.whatsappNumber());
        assertTrue(k.messageEn().contains("Average mark: 80%"));
        assertTrue(k.messageEn().contains("Class rank: 2 of 2"));
        assertTrue(k.messageEn().contains("+20%"));
        assertTrue(k.messageSi().contains("පන්තියේ ස්ථානය"));

        ParentSummaryDto s = out.stream().filter(x -> x.studentId() == 3).findFirst().orElseThrow();
        assertEquals("94712223333", s.whatsappNumber());   // "+94 71 222 3333" normalised
        assertNull(s.average());
        assertTrue(s.messageEn().contains("No marks recorded this month"));
        assertNull(out.stream().filter(x -> x.studentId() == 2).findFirst().orElseThrow().whatsappNumber());
    }

    @Test
    void whatsappNumberNormalisation() {
        assertEquals("94771234567", ProgressService.whatsappNumber("077 123 4567"));
        assertEquals("94771234567", ProgressService.whatsappNumber("+94771234567"));
        assertEquals("94771234567", ProgressService.whatsappNumber("771234567"));
        assertNull(ProgressService.whatsappNumber("12345"));
        assertNull(ProgressService.whatsappNumber(null));
    }
}
