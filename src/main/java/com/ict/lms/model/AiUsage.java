package com.ict.lms.model;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** How many AI questions a user has asked on a given day (for the daily limit). */
@Entity
@Table(name = "ai_usage", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "day"}))
public class AiUsage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "day", nullable = false)
    private LocalDate day;

    @Column(name = "cnt", nullable = false)
    private int count;

    public AiUsage() { }

    public AiUsage(Long userId, LocalDate day) { this.userId = userId; this.day = day; }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public LocalDate getDay() { return day; }
    public int getCount() { return count; }
    public void setCount(int count) { this.count = count; }
}
