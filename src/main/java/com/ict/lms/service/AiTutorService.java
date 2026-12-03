package com.ict.lms.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Calls Google's Gemini API for the student study helper. The key stays on the server.
 * Models are tried in order (ai.models) so a busy model falls back to the next one.
 */
@Service
public class AiTutorService {

    private static final Logger log = LoggerFactory.getLogger(AiTutorService.class);

    private static final String SYSTEM = """
            You are a friendly ICT tutor for Sri Lankan G.C.E. O/L students (Grade 10 and 11).
            Answer briefly (under 150 words) in simple English. If the student writes in Sinhala, reply in Sinhala.
            Use short steps or lines starting with "- " where helpful, and a tiny example when it makes things clear.
            Write plain text only: no Markdown (no ** or # symbols) and no LaTeX or $ signs. Write powers like 2^3 in plain text.
            Only help with ICT and study topics. Politely decline anything else.
            Do not write full assignment answers for the student; explain the idea and guide them instead.
            If you are not sure, say so and suggest asking the teacher.
            """;

    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
    private final String apiKey;
    private final List<String> models;
    private final int maxTokens;

    public AiTutorService(ObjectMapper mapper,
                          @Value("${GEMINI_API_KEY:}") String apiKey,
                          @Value("${ai.models:gemini-4-hydrogen}") String models,
                          @Value("${ai.max-tokens:1000}") int maxTokens) {
        this.mapper = mapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.models = List.of(models.split("\\s*,\\s*"));
        this.maxTokens = maxTokens;
    }

    public boolean enabled() { return !apiKey.isEmpty(); }

    private static final String QUIZ_SYSTEM = """
            You write short multiple-choice quizzes for Sri Lankan G.C.E. O/L ICT students (Grade 10 and 11).
            Write exactly 5 questions on the given unit, simple English, a mix of easy and medium.
            Each question has exactly 4 options with exactly one clearly correct option; spread the correct answer position.
            "answer" is the 0-based index of the correct option. "explanation" is 1-2 short sentences.
            Plain text only: no Markdown, no LaTeX, no $ signs. Do not number or letter the options.
            """;

    private static final Map<String, Object> QUIZ_SCHEMA = Map.of(
            "type", "ARRAY",
            "items", Map.of(
                    "type", "OBJECT",
                    "properties", Map.of(
                            "question", Map.of("type", "STRING"),
                            "options", Map.of("type", "ARRAY", "items", Map.of("type", "STRING")),
                            "answer", Map.of("type", "INTEGER"),
                            "explanation", Map.of("type", "STRING")),
                    "required", List.of("question", "options", "answer", "explanation")));

    /** messages: {role: user|assistant, content}; must start and end with a user message. */
    public String ask(List<Map<String, String>> messages) {
        List<Map<String, Object>> contents = new ArrayList<>();
        for (Map<String, String> m : messages) {
            contents.add(Map.of("role", "assistant".equals(m.get("role")) ? "model" : "user",
                                "parts", List.of(Map.of("text", m.get("content")))));
        }
        return generate(SYSTEM, contents, Map.of("maxOutputTokens", maxTokens, "temperature", 0.4), s -> !s.isEmpty());
    }

    /** Returns 5 validated quiz questions: [{question, options[4], answer, explanation}]. */
    public List<Map<String, Object>> quiz(String unit) {
        List<Map<String, Object>> contents = List.of(Map.of("role", "user",
                "parts", List.of(Map.of("text", "Unit: " + unit + ". Write the quiz now."))));
        String json = generate(QUIZ_SYSTEM, contents, Map.of(
                "maxOutputTokens", 2500, "temperature", 0.8,
                "responseMimeType", "application/json", "responseSchema", QUIZ_SCHEMA), this::validQuiz);
        try {
            List<Map<String, Object>> out = new ArrayList<>();
            for (JsonNode q : mapper.readTree(json)) {
                List<String> opts = new ArrayList<>();
                for (JsonNode o : q.path("options")) opts.add(o.asText().trim());
                out.add(Map.of("question", q.path("question").asText().trim(), "options", opts,
                        "answer", q.path("answer").asInt(), "explanation", q.path("explanation").asText().trim()));
            }
            return out;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The AI helper is busy right now. Please try again in a moment.");
        }
    }

    private boolean validQuiz(String json) {
        try {
            JsonNode root = mapper.readTree(json);
            if (!root.isArray() || root.size() != 5) return false;
            for (JsonNode q : root) {
                if (q.path("question").asText("").isBlank() || q.path("explanation").asText("").isBlank()) return false;
                if (!q.path("options").isArray() || q.path("options").size() != 4) return false;
                for (JsonNode o : q.path("options")) if (o.asText("").isBlank()) return false;
                int a = q.path("answer").asInt(-1);
                if (a < 0 || a > 3) return false;
            }
            return true;
        } catch (Exception e) { return false; }
    }

    /** Tries each model in turn; the first reply that passes {@code accept} wins. */
    private String generate(String system, List<Map<String, Object>> contents, Map<String, Object> genConfig,
                            java.util.function.Predicate<String> accept) {
        if (!enabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The AI helper is not set up yet.");
        String body;
        try {
            body = mapper.writeValueAsString(Map.of(
                    "systemInstruction", Map.of("parts", List.of(Map.of("text", system))),
                    "contents", contents,
                    "generationConfig", genConfig));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not prepare the question.");
        }
        for (String model : models) {
            try {
                HttpRequest req = HttpRequest.newBuilder(URI.create(
                                "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent"))
                        .timeout(Duration.ofSeconds(25))
                        .header("content-type", "application/json")
                        .header("x-goog-api-key", apiKey)
                        .POST(HttpRequest.BodyPublishers.ofString(body))
                        .build();
                HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
                if (res.statusCode() / 100 != 2) {
                    log.warn("AI model {} returned HTTP {}", model, res.statusCode());
                    continue;   // busy / quota / unknown model -> try the next one
                }
                String text = extractText(mapper.readTree(res.body()));
                if (text.isEmpty() || !accept.test(text)) { log.warn("AI model {} returned unusable text", model); continue; }
                return text;
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                break;
            } catch (Exception e) {
                log.warn("AI model {} failed: {}", model, e.toString());
            }
        }
        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The AI helper is busy right now. Please try again in a moment.");
    }

    private static String extractText(JsonNode root) {
        StringBuilder out = new StringBuilder();
        for (JsonNode part : root.path("candidates").path(0).path("content").path("parts")) {
            if (part.path("thought").asBoolean(false)) continue;   // skip "thinking" parts
            out.append(part.path("text").asText(""));
        }
        return out.toString().trim();
    }
}
