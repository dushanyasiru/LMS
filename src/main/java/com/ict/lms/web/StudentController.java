package com.ict.lms.web;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ict.lms.model.AppUser;
import com.ict.lms.model.PaymentStatus;
import com.ict.lms.model.Role;
import com.ict.lms.model.Submission;
import com.ict.lms.model.TuitionClass;
import com.ict.lms.repo.AppUserRepository;
import com.ict.lms.repo.ClassPaymentRepository;
import com.ict.lms.repo.ClassSessionRepository;
import com.ict.lms.repo.SessionPaymentRepository;
import com.ict.lms.repo.SubmissionRepository;
import com.ict.lms.service.FileStorageService;
import com.ict.lms.web.dto.CreateStudentRequest;
import com.ict.lms.web.dto.MyClassFeesDto;
import com.ict.lms.web.dto.MyFeeDayDto;
import com.ict.lms.web.dto.StudentDto;
import com.ict.lms.web.dto.UpdateStudentRequest;

import jakarta.validation.Valid;

/** Teacher-only: create and manage student accounts. */
@RestController
@RequestMapping("/api/students")
@PreAuthorize("hasRole('TEACHER')")
public class StudentController {

    private final AppUserRepository users;
    private final SubmissionRepository submissions;
    private final ClassPaymentRepository payments;
    private final SessionPaymentRepository sessionPayments;
    private final ClassSessionRepository sessions;
    private final FileStorageService storage;
    private final PasswordEncoder encoder;
    private final com.ict.lms.repo.AiUsageRepository aiUsage;

    public StudentController(AppUserRepository users, SubmissionRepository submissions,
                            ClassPaymentRepository payments, SessionPaymentRepository sessionPayments,
                            ClassSessionRepository sessions, FileStorageService storage, PasswordEncoder encoder,
                            com.ict.lms.repo.AiUsageRepository aiUsage) {
        this.aiUsage = aiUsage;
        this.users = users;
        this.submissions = submissions;
        this.payments = payments;
        this.sessionPayments = sessionPayments;
        this.sessions = sessions;
        this.storage = storage;
        this.encoder = encoder;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    @GetMapping
    public List<StudentDto> list() {
        return users.findByRole(Role.STUDENT).stream()
                .map(u -> new StudentDto(u.getId(), u.getFullName(), u.getEmail(), u.getGrade(), u.getParentPhone()))
                .toList();
    }

    @PostMapping
    public StudentDto create(@Valid @RequestBody CreateStudentRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A user with that email already exists");
        }
        AppUser u = new AppUser();
        u.setEmail(email);
        u.setFullName(req.fullName());
        u.setGrade(req.grade());
        u.setRole(Role.STUDENT);
        u.setPasswordHash(encoder.encode(req.password()));
        u.setParentPhone(blankToNull(req.parentPhone()));
        users.save(u);
        return new StudentDto(u.getId(), u.getFullName(), u.getEmail(), u.getGrade(), u.getParentPhone());
    }

    /** Edit a student's name, email, grade and (optionally) reset their password. */
    @PutMapping("/{id}")
    public StudentDto update(@PathVariable Long id, @Valid @RequestBody UpdateStudentRequest req) {
        AppUser u = users.findById(id)
                .filter(x -> x.getRole() == Role.STUDENT)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found"));
        String email = req.email().trim().toLowerCase();
        users.findByEmail(email).ifPresent(other -> {
            if (!other.getId().equals(id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A user with that email already exists");
            }
        });
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        u.setGrade(req.grade());
        u.setParentPhone(blankToNull(req.parentPhone()));
        if (req.password() != null && !req.password().isBlank()) {
            u.setPasswordHash(encoder.encode(req.password()));
        }
        users.save(u);
        return new StudentDto(u.getId(), u.getFullName(), u.getEmail(), u.getGrade(), u.getParentPhone());
    }

    /**
     * Academy-wide outstanding fees: every enrolled student's PENDING days x their class fee.
     * A day with no recorded status counts as PENDING (same rule as the per-student view).
     */
    @GetMapping("/dues-total")
    public Map<String, Object> duesTotal() {
        java.time.LocalDate today = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Colombo"));
        // Only days that have already happened can be owed (auto-added future dates are not due yet).
        // Everything is counted with grouped queries, so no payment/session rows are loaded.
        Map<Long, Long> heldByClass = new java.util.HashMap<>();
        for (Object[] r : sessions.heldCountByClass(today)) heldByClass.put((Long) r[0], ((Number) r[1]).longValue());
        // "classId_studentId" -> held days that already have a non-PENDING status
        Map<String, Long> settled = new java.util.HashMap<>();
        for (Object[] r : sessionPayments.settledDueCounts(today)) {
            settled.put(r[0] + "_" + r[1], ((Number) r[2]).longValue());
        }

        double total = 0;
        long days = 0;
        Set<Long> owing = new HashSet<>();
        for (Object[] e : payments.enrolmentFees()) {
            Long classId = (Long) e[0];
            Long studentId = (Long) e[1];
            double fee = e[2] == null ? 0 : ((Number) e[2]).doubleValue();
            long pending = heldByClass.getOrDefault(classId, 0L) - settled.getOrDefault(classId + "_" + studentId, 0L);
            if (pending > 0) {
                days += pending;
                total += pending * fee;
                owing.add(studentId);
            }
        }
        return Map.of("totalAmount", total, "totalDays", days, "studentsOwing", owing.size());
    }

    /**
     * A given student's classes, each with their day-wise fee statuses.
     * Same shape as /api/my-fees but teacher-accessed and scoped to one student —
     * used by the teacher "Dues" view to total up a student's pending days class-wise.
     */
    @GetMapping("/{id}/fees")
    public List<MyClassFeesDto> studentFees(@PathVariable Long id) {
        // 3 queries in total (enrolments+classes, recorded statuses, class days) instead of 3 per class.
        List<com.ict.lms.model.ClassPayment> enrolments = payments.findByStudentIdFetchClass(id);
        if (enrolments.isEmpty()) return List.of();
        Map<Long, Map<Long, String>> statusByClass = new java.util.HashMap<>();   // classId -> sessionId -> status
        for (Object[] r : sessionPayments.statusesForStudent(id)) {
            statusByClass.computeIfAbsent((Long) r[0], k -> new java.util.HashMap<>())
                    .put((Long) r[1], ((PaymentStatus) r[2]).name());
        }
        Map<Long, List<com.ict.lms.model.ClassSession>> daysByClass = sessions
                .findByTuitionClassIdInOrderBySessionDateAsc(enrolments.stream().map(e -> e.getTuitionClass().getId()).toList())
                .stream().collect(Collectors.groupingBy(s -> s.getTuitionClass().getId()));
        return enrolments.stream()
                .map(e -> {
                    TuitionClass c = e.getTuitionClass();
                    Map<Long, String> byDay = statusByClass.getOrDefault(c.getId(), Map.of());
                    List<MyFeeDayDto> days = daysByClass.getOrDefault(c.getId(), List.of()).stream()
                            .map(s -> new MyFeeDayDto(s.getSessionDate(),
                                    byDay.getOrDefault(s.getId(), PaymentStatus.PENDING.name())))
                            .toList();
                    return new MyClassFeesDto(c.getId(), c.getName(), c.getSubject(), c.getGrade(),
                            c.getMedium(), c.getMonthlyFee(), c.getDayOfWeek(), days);
                })
                .toList();
    }

    /** Deleting a student also removes their submissions (and files). */
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        users.findById(id).ifPresent(u -> {
            if (u.getRole() != Role.STUDENT) return;
            for (Submission s : submissions.findByStudentId(id)) {
                storage.delete(s.getFilePath());
                submissions.delete(s);
            }
            sessionPayments.deleteAll(sessionPayments.findByStudentId(id)); // day-wise statuses
            payments.deleteAll(payments.findByStudentId(id)); // class enrolments
            aiUsage.deleteByUserId(id);
            users.delete(u);
        });
    }
}
