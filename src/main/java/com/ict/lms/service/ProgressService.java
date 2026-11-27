package com.ict.lms.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ict.lms.model.AppUser;
import com.ict.lms.model.Assignment;
import com.ict.lms.model.ClassPayment;
import com.ict.lms.model.ClassSession;
import com.ict.lms.model.PaymentStatus;
import com.ict.lms.model.Role;
import com.ict.lms.model.SessionPayment;
import com.ict.lms.model.Submission;
import com.ict.lms.repo.AppUserRepository;
import com.ict.lms.repo.AssignmentRepository;
import com.ict.lms.repo.ClassPaymentRepository;
import com.ict.lms.repo.ClassSessionRepository;
import com.ict.lms.repo.SessionPaymentRepository;
import com.ict.lms.repo.SubmissionRepository;
import com.ict.lms.web.dto.ParentSummaryDto;
import com.ict.lms.web.dto.ProgressDto;

/**
 * Class ranking / week-by-week improvement for students, and the month-end summaries for parents.
 *
 * Marks are teacher-entered assignment marks and are treated as percentages (out of 100).
 * A student is ranked among active students of the same grade who have at least one graded mark.
 */
@Service
public class ProgressService {

    public static final ZoneId ZONE = ZoneId.of("Asia/Colombo");
    private static final DateTimeFormatter WEEK_LABEL = DateTimeFormatter.ofPattern("d MMM", Locale.ENGLISH);
    private static final String[] SI_MONTHS = {
            "ජනවාරි", "පෙබරවාරි", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි",
            "ජූලි", "අගෝස්තු", "සැප්තැම්බර්", "ඔක්තෝබර්", "නොවැම්බර්", "දෙසැම්බර්" };
    private static final int WEEKS = 8;

    /** One graded assignment mark, dated by when the teacher graded it. */
    private record Mark(Long studentId, int marks, LocalDate date) {}

    private final AppUserRepository users;
    private final SubmissionRepository submissions;
    private final AssignmentRepository assignments;
    private final ClassPaymentRepository enrolments;
    private final ClassSessionRepository sessions;
    private final SessionPaymentRepository sessionPayments;
    private final ClassDateGenerator generator;

    public ProgressService(AppUserRepository users, SubmissionRepository submissions,
                           AssignmentRepository assignments, ClassPaymentRepository enrolments,
                           ClassSessionRepository sessions, SessionPaymentRepository sessionPayments,
                           ClassDateGenerator generator) {
        this.users = users;
        this.submissions = submissions;
        this.assignments = assignments;
        this.enrolments = enrolments;
        this.sessions = sessions;
        this.sessionPayments = sessionPayments;
        this.generator = generator;
    }

    // ------------------------------------------------------------------ student view

    @Transactional(readOnly = true)
    public ProgressDto progressFor(AppUser me) {
        Integer grade = me.getGrade();
        Map<Long, AppUser> cohort = activeStudents().stream()
                .filter(u -> grade != null && grade.equals(u.getGrade()))
                .collect(Collectors.toMap(AppUser::getId, u -> u));
        List<Mark> all = marks(submissions.findAllFetchAll(), cohort.keySet());

        Map<Long, Double> avgs = averages(all);
        Map<Long, Long> counts = all.stream().collect(Collectors.groupingBy(Mark::studentId, Collectors.counting()));
        Double myAvg = avgs.get(me.getId());
        Integer rank = rank(avgs, me.getId());
        Double cohortAvg = avgs.isEmpty() ? null
                : round1(avgs.values().stream().mapToDouble(Double::doubleValue).average().orElse(0));

        LocalDate today = LocalDate.now(ZONE);
        YearMonth cur = YearMonth.from(today);
        List<Mark> mine = all.stream().filter(m -> m.studentId().equals(me.getId())).toList();

        List<ProgressDto.WeekPoint> weeks = new ArrayList<>();
        LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        for (int i = WEEKS - 1; i >= 0; i--) {
            LocalDate start = monday.minusWeeks(i), end = start.plusDays(6);
            weeks.add(new ProgressDto.WeekPoint(start.format(WEEK_LABEL),
                    avgOf(mine, start, end), avgOf(all, start, end)));
        }

        List<Map.Entry<Long, Double>> sorted = avgs.entrySet().stream()
                .sorted(Map.Entry.<Long, Double>comparingByValue().reversed()).toList();
        List<ProgressDto.LeaderRow> board = new ArrayList<>();
        for (Map.Entry<Long, Double> e : sorted) {
            int r = rank(avgs, e.getKey());
            boolean isMe = e.getKey().equals(me.getId());
            if (r <= 10 || isMe) {
                board.add(new ProgressDto.LeaderRow(r, shortName(cohort.get(e.getKey()).getFullName()),
                        e.getValue(), counts.getOrDefault(e.getKey(), 0L).intValue(), isMe));
            }
        }

        Integer top = rank == null ? null : (int) Math.ceil(rank * 100.0 / avgs.size());
        return new ProgressDto(myAvg != null, grade, mine.size(), rank, avgs.size(), top, myAvg, cohortAvg,
                avgOf(mine, cur.atDay(1), cur.atEndOfMonth()),
                avgOf(mine, cur.minusMonths(1).atDay(1), cur.minusMonths(1).atEndOfMonth()),
                weeks, board);
    }

    // ------------------------------------------------------------------ parent summaries

    @Transactional(readOnly = true)
    public List<ParentSummaryDto> parentSummaries(YearMonth ym) {
        generator.topUpAll(); // make sure each class has its session dates for the month
        LocalDate first = ym.atDay(1), last = ym.atEndOfMonth();
        LocalDate prevFirst = ym.minusMonths(1).atDay(1), prevLast = ym.minusMonths(1).atEndOfMonth();
        LocalDate today = LocalDate.now(ZONE);

        List<AppUser> students = activeStudents();
        Set<Long> ids = students.stream().map(AppUser::getId).collect(Collectors.toSet());
        List<Submission> subs = submissions.findAllFetchAll();
        List<Mark> allMarks = marks(subs, ids);
        List<Assignment> allAssignments = assignments.findAll();

        // per grade: this month's averages -> rank + class average
        Map<Integer, Map<Long, Double>> monthAvgsByGrade = new HashMap<>();
        for (AppUser s : students) {
            if (s.getGrade() == null) continue;
            monthAvgsByGrade.computeIfAbsent(s.getGrade(), g -> {
                Set<Long> gradeIds = students.stream().filter(x -> g.equals(x.getGrade()))
                        .map(AppUser::getId).collect(Collectors.toSet());
                return averages(allMarks.stream()
                        .filter(m -> gradeIds.contains(m.studentId()) && inRange(m.date(), first, last)).toList());
            });
        }

        Map<Long, List<ClassPayment>> enrolmentsByStudent = enrolments.findAll().stream()
                .collect(Collectors.groupingBy(e -> e.getStudent().getId()));
        Map<Long, List<ClassSession>> sessionsByClass = new HashMap<>();

        List<ParentSummaryDto> out = new ArrayList<>();
        for (AppUser s : students) {
            Long id = s.getId();
            Integer grade = s.getGrade();
            List<Mark> mine = allMarks.stream().filter(m -> m.studentId().equals(id)).toList();

            int total = (int) allAssignments.stream()
                    .filter(a -> grade != null && a.getGrade() != null && a.getGrade() <= grade)
                    .filter(a -> inRange(a.getCreatedAt().atZone(ZONE).toLocalDate(), first, last)).count();
            int submitted = (int) subs.stream()
                    .filter(x -> x.getStudent().getId().equals(id))
                    .filter(x -> inRange(x.getSubmittedAt().atZone(ZONE).toLocalDate(), first, last)).count();
            int graded = (int) mine.stream().filter(m -> inRange(m.date(), first, last)).count();
            Double avg = avgOf(mine, first, last);
            Double prevAvg = avgOf(mine, prevFirst, prevLast);

            Map<Long, Double> gradeAvgs = grade == null ? Map.of() : monthAvgsByGrade.getOrDefault(grade, Map.of());
            Double classAvg = gradeAvgs.isEmpty() ? null
                    : round1(gradeAvgs.values().stream().mapToDouble(Double::doubleValue).average().orElse(0));
            Integer rank = rank(gradeAvgs, id);

            // fees: class days this month (up to today) not marked paid / waived / partial
            Map<Long, PaymentStatus> status = sessionPayments.findByStudentId(id).stream()
                    .collect(Collectors.toMap(sp -> sp.getSession().getId(), SessionPayment::getStatus, (a, b) -> a));
            int feeDays = 0, unpaid = 0;
            for (ClassPayment e : enrolmentsByStudent.getOrDefault(id, List.of())) {
                Long classId = e.getTuitionClass().getId();
                for (ClassSession cs : sessionsByClass.computeIfAbsent(classId,
                        k -> sessions.findByTuitionClassIdOrderBySessionDateAsc(k))) {
                    LocalDate d = cs.getSessionDate();
                    if (!inRange(d, first, last) || d.isAfter(today)) continue;
                    feeDays++;
                    PaymentStatus st = status.get(cs.getId());
                    if (st == null || st == PaymentStatus.PENDING) unpaid++;
                }
            }

            String phone = s.getParentPhone();
            String wa = whatsappNumber(phone);
            String en = messageEn(s.getFullName(), grade, ym, total, submitted, graded, avg, classAvg, prevAvg,
                    rank, gradeAvgs.size(), feeDays, unpaid);
            String si = messageSi(s.getFullName(), grade, ym, total, submitted, graded, avg, classAvg, prevAvg,
                    rank, gradeAvgs.size(), feeDays, unpaid);
            out.add(new ParentSummaryDto(id, s.getFullName(), grade, phone, wa, total, submitted, graded, avg,
                    classAvg, prevAvg, rank, gradeAvgs.size(), unpaid, feeDays > 0, en, si));
        }
        out.sort(Comparator.comparing((ParentSummaryDto d) -> d.grade() == null ? 0 : d.grade())
                .thenComparing(d -> d.name().toLowerCase()));
        return out;
    }

    // ------------------------------------------------------------------ messages

    private static String messageEn(String name, Integer grade, YearMonth ym, int total, int submitted, int graded,
                                    Double avg, Double classAvg, Double prevAvg, Integer rank, int ranked,
                                    int feeDays, int unpaid) {
        StringBuilder b = new StringBuilder();
        b.append("Hello! 👋 Monthly progress report for ").append(name);
        if (grade != null) b.append(" (Grade ").append(grade).append(")");
        b.append(" – ").append(ym.getMonth().getDisplayName(java.time.format.TextStyle.FULL, Locale.ENGLISH))
                .append(' ').append(ym.getYear()).append(".\n\n");
        if (total > 0 || submitted > 0) {
            b.append("📝 Assignments: ").append(submitted).append(total > 0 ? " of " + total : "").append(" submitted");
            if (graded > 0) b.append(", ").append(graded).append(" marked");
            b.append('\n');
        }
        if (avg != null) {
            b.append("📊 Average mark: ").append(fmt(avg)).append('%');
            if (classAvg != null) b.append(" (class average ").append(fmt(classAvg)).append("%)");
            b.append('\n');
        } else {
            b.append("📊 No marks recorded this month\n");
        }
        if (rank != null) b.append("🏅 Class rank: ").append(rank).append(" of ").append(ranked).append('\n');
        if (avg != null && prevAvg != null) {
            double d = Math.round((avg - prevAvg) * 10) / 10.0;
            b.append("📈 Compared with last month: ")
                    .append(d == 0 ? "no change" : (d > 0 ? "+" : "") + fmt(d) + "%").append('\n');
        }
        if (feeDays > 0) {
            b.append("💰 Fees: ").append(unpaid == 0 ? "all class days paid ✅"
                    : unpaid + (unpaid == 1 ? " class day" : " class days") + " still unpaid").append('\n');
        }
        b.append("\nThank you for your support.\n– Stack ICT Academy");
        return b.toString();
    }

    private static String messageSi(String name, Integer grade, YearMonth ym, int total, int submitted, int graded,
                                    Double avg, Double classAvg, Double prevAvg, Integer rank, int ranked,
                                    int feeDays, int unpaid) {
        StringBuilder b = new StringBuilder();
        b.append("ආයුබෝවන්! 👋 ").append(name);
        if (grade != null) b.append(" (").append(grade).append(" ශ්‍රේණිය)");
        b.append(" ගේ ").append(SI_MONTHS[ym.getMonthValue() - 1]).append(' ').append(ym.getYear())
                .append(" මාසයේ ප්‍රගති වාර්තාව.\n\n");
        if (total > 0 || submitted > 0) {
            b.append("📝 පැවරුම්: ").append(total > 0 ? total + " න් " : "").append(submitted)
                    .append(" ක් ඉදිරිපත් කර ඇත");
            if (graded > 0) b.append(", ").append(graded).append(" ක් ලකුණු කර ඇත");
            b.append('\n');
        }
        if (avg != null) {
            b.append("📊 සාමාන්‍ය ලකුණු: ").append(fmt(avg)).append('%');
            if (classAvg != null) b.append(" (පන්තියේ සාමාන්‍යය ").append(fmt(classAvg)).append("%)");
            b.append('\n');
        } else {
            b.append("📊 මෙම මාසයේ ලකුණු සටහන් වී නැත\n");
        }
        if (rank != null) b.append("🏅 පන්තියේ ස්ථානය: ").append(ranked).append(" න් ").append(rank).append(" වැනි\n");
        if (avg != null && prevAvg != null) {
            double d = Math.round((avg - prevAvg) * 10) / 10.0;
            b.append("📈 පසුගිය මාසයට සාපේක්ෂව: ")
                    .append(d == 0 ? "වෙනසක් නැත" : (d > 0 ? "+" : "") + fmt(d) + "%").append('\n');
        }
        if (feeDays > 0) {
            b.append("💰 ගාස්තු: ").append(unpaid == 0 ? "සියලුම පන්ති දින සඳහා ගෙවා ඇත ✅"
                    : "ගෙවා නැති පන්ති දින " + unpaid + " ක් ඇත").append('\n');
        }
        b.append("\nඔබගේ සහයෝගයට ස්තූතියි.\n– Stack ICT Academy");
        return b.toString();
    }

    /** Sri Lankan mobile -> international digits for wa.me, or null if it doesn't look valid. */
    public static String whatsappNumber(String phone) {
        if (phone == null) return null;
        String d = phone.replaceAll("\\D", "");
        if (d.startsWith("94") && d.length() == 11) return d;
        if (d.startsWith("0") && d.length() == 10) return "94" + d.substring(1);
        if (d.length() == 9 && d.startsWith("7")) return "94" + d;
        return null;
    }

    // ------------------------------------------------------------------ helpers

    private List<AppUser> activeStudents() {
        return users.findByRole(Role.STUDENT).stream().filter(AppUser::isEnabled).toList();
    }

    private static List<Mark> marks(List<Submission> subs, Set<Long> studentIds) {
        return subs.stream()
                .filter(s -> s.getMarks() != null && studentIds.contains(s.getStudent().getId()))
                .map(s -> new Mark(s.getStudent().getId(), s.getMarks(),
                        (s.getGradedAt() != null ? s.getGradedAt() : s.getSubmittedAt()).atZone(ZONE).toLocalDate()))
                .toList();
    }

    private static Map<Long, Double> averages(List<Mark> marks) {
        return marks.stream().collect(Collectors.groupingBy(Mark::studentId,
                Collectors.collectingAndThen(Collectors.averagingInt(Mark::marks), ProgressService::round1)));
    }

    private static Double avgOf(List<Mark> marks, LocalDate from, LocalDate to) {
        return marks.stream().filter(m -> inRange(m.date(), from, to)).mapToInt(Mark::marks).average()
                .stream().boxed().map(ProgressService::round1).findFirst().orElse(null);
    }

    private static boolean inRange(LocalDate d, LocalDate from, LocalDate to) {
        return !d.isBefore(from) && !d.isAfter(to);
    }

    /** Competition ranking: equal averages share a rank; null when the student has no graded marks. */
    private static Integer rank(Map<Long, Double> avgs, Long id) {
        Double mine = avgs.get(id);
        if (mine == null) return null;
        return 1 + (int) avgs.values().stream().filter(v -> v > mine).count();
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }

    private static String fmt(double v) {
        return v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v);
    }

    /** "Kamal Perera" -> "Kamal P." so classmates see a friendly, not-quite-full name. */
    private static String shortName(String full) {
        String[] p = full.trim().split("\\s+");
        return p.length < 2 ? p[0] : p[0] + " " + Character.toUpperCase(p[p.length - 1].charAt(0)) + ".";
    }
}
