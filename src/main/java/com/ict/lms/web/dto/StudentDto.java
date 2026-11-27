package com.ict.lms.web.dto;

public record StudentDto(Long id, String name, String email, Integer grade, String parentPhone) {
    public StudentDto(Long id, String name, String email, Integer grade) {
        this(id, name, email, grade, null);
    }
}
