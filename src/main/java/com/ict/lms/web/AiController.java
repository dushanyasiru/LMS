package com.ict.lms.web;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ict.lms.model.AiUsage;
import com.ict.lms.repo.AiUsageRepository;
import com.ict.lms.security.AuthUser;
import com.ict.lms.service.AiTutorService;

/** AI study helper: a per-user daily limit keeps the free quota from running out. */
@RestController
@RequestMapping("/api/ai")
public class AiController {

    private static final int MAX_CHARS = 500;
    private static final int MAX_HISTORY = 6;
    /** Syllabus units a student can be quizzed on (server-side allow-list). */
    private static final List<String> UNITS = List.of("Concepts of ICT", "Computer hardware",
            "Number systems and data representation", "Operating systems", "Word processing", "Spreadsheets",
            "Presentations", "Internet and email", "Networks", "Databases", "Algorithms and programming",
            "Web design", "Multimedia", "Information security", "ICT and society");

    private final AiTutorService tutor;
    private final AiUsageRepository usage;
    private final int dailyLimit;

    public AiController(AiTutorService tutor, AiUsageRepository usage, @Value("${ai.daily-limit:20}") int dailyLimit) {
        this.tutor = tutor;
        this.usage = usage;
        this.dailyLimit = dailyLimit;
    }

    private static LocalDate today() { return LocalDate.now(ZoneId.of("Asia/Colombo")); }

    private int remaining(Long userId) {
        int used = usage.findByUserIdAndDay(userId, today()).map(AiUsage::getCount).orElse(0);
        return Math.max(0, dailyLimit - used);
    }

    @GetMapping("/status")
    public Map<String, Object> status(@AuthenticationPrincipal AuthUser user) {
        return Map.of("enabled", tutor.enabled(), "remaining", remaining(user.id()), "limit", dailyLimit, "units", UNITS);
    }

    /** Body: {"messages":[{"role":"user","content":"..."}]} - the last message must be from the user. */
    @PostMapping("/ask")
    public synchronized Map<String, Object> ask(@AuthenticationPrincipal AuthUser user,
                                                @RequestBody Map<String, List<Map<String, String>>> body) {
        List<Map<String, String>> raw = body.get("messages");
        if (raw == null || raw.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type a question first.");
        List<Map<String, String>> msgs = new ArrayList<>();
        for (Map<String, String> m : raw.subList(Math.max(0, raw.size() - MAX_HISTORY), raw.size())) {
            String role = "assistant".equals(m.get("role")) ? "assistant" : "user";
            String text = m.get("content") == null ? "" : m.get("content").trim();
            if (text.isEmpty()) continue;
            if (text.length() > MAX_CHARS) text = text.substring(0, MAX_CHARS);
            msgs.add(Map.of("role", role, "content", text));
        }
        while (!msgs.isEmpty() && !"user".equals(msgs.get(0).get("role"))) msgs.remove(0);   // must start with the student
        if (msgs.isEmpty() || !"user".equals(msgs.get(msgs.size() - 1).get("role"))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Type a question first.");
        }
        if (!tutor.enabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The AI helper is not set up yet.");
        AiUsage u = usage.findByUserIdAndDay(user.id(), today()).orElseGet(() -> new AiUsage(user.id(), today()));
        if (u.getCount() >= dailyLimit) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "You have used all " + dailyLimit + " AI questions for today. Come back tomorrow!");
        }
        String answer = tutor.ask(msgs);
        u.setCount(u.getCount() + 1);   // only successful answers are counted
        usage.save(u);
        return Map.of("answer", answer, "remaining", Math.max(0, dailyLimit - u.getCount()));
    }

    /** Body: {"unit":"Databases"}. One quiz (5 questions) costs one use of the daily limit. */
    @PostMapping("/quiz")
    public synchronized Map<String, Object> quiz(@AuthenticationPrincipal AuthUser user,
                                                 @RequestBody Map<String, String> body) {
        String unit = body.get("unit");
        if (unit == null || !UNITS.contains(unit)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pick a unit from the list.");
        if (!tutor.enabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The AI helper is not set up yet.");
        AiUsage u = usage.findByUserIdAndDay(user.id(), today()).orElseGet(() -> new AiUsage(user.id(), today()));
        if (u.getCount() >= dailyLimit) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "You have used all " + dailyLimit + " AI questions for today. Come back tomorrow!");
        }
        List<Map<String, Object>> questions = tutor.quiz(unit);
        u.setCount(u.getCount() + 1);
        usage.save(u);
        return Map.of("questions", questions, "remaining", Math.max(0, dailyLimit - u.getCount()));
    }
}
