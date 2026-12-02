package com.ict.lms.web;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ict.lms.security.AuthUser;

/**
 * Kung Fu game: serves MCQ questions (without the answer) and checks answers server-side.
 * The question bank is a JSON file in the project; nothing is stored per student.
 */
@RestController
@RequestMapping("/api/game")
public class GameController {

    public record Q(int id, int grade, int tier, String q, List<String> options, int answer) {}

    private final List<Q> bank;

    public GameController(ObjectMapper mapper) throws Exception {
        try (InputStream in = new ClassPathResource("game/questions.json").getInputStream()) {
            this.bank = List.of(mapper.readValue(in, Q[].class));
        }
    }

    /** A random question of the given tier (1-4) for the caller's grade; ids in "exclude" are skipped. */
    @GetMapping("/question")
    public Map<String, Object> question(@AuthenticationPrincipal AuthUser user,
                                        @RequestParam int tier,
                                        @RequestParam(required = false, defaultValue = "") String exclude) {
        int grade = (user != null && user.grade() != null && user.grade() == 11) ? 11 : 10;
        Set<Integer> skip = new HashSet<>();
        for (String s : exclude.split(",")) {
            try { skip.add(Integer.parseInt(s.trim())); } catch (NumberFormatException ignored) { }
        }
        List<Q> pool = new ArrayList<>(bank.stream()
                .filter(q -> q.grade() == grade && q.tier() == tier).toList());
        List<Q> fresh = pool.stream().filter(q -> !skip.contains(q.id())).toList();
        if (!fresh.isEmpty()) pool = new ArrayList<>(fresh);   // all used up -> allow repeats
        if (pool.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No questions for this level");
        Q q = pool.get(ThreadLocalRandom.current().nextInt(pool.size()));
        return Map.of("id", q.id(), "question", q.q(), "options", q.options());
    }

    /** Body: {"questionId": 3, "choice": 1} */
    @PostMapping("/answer")
    public Map<String, Object> answer(@RequestBody Map<String, Integer> body) {
        Integer id = body.get("questionId");
        Integer choice = body.get("choice");
        if (id == null || choice == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "questionId and choice are required");
        }
        Q q = bank.stream().filter(x -> x.id() == id).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found"));
        return Map.of("correct", q.answer() == choice);
    }
}
