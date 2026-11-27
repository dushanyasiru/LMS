package com.ict.lms.web.dto;

import java.util.List;

/**
 * A student's standing among classmates of the same grade, based on teacher-graded
 * assignment marks (marks are treated as percentages, i.e. out of 100).
 */
public record ProgressDto(
        boolean hasData,
        Integer grade,
        int gradedCount,
        Integer rank,
        int rankedCount,
        Integer topPercent,
        Double average,
        Double cohortAverage,
        Double monthAverage,
        Double prevMonthAverage,
        List<WeekPoint> weeks,
        List<LeaderRow> leaderboard) {

    /** Average mark for one calendar week (Mon-Sun); null when nothing was graded that week. */
    public record WeekPoint(String label, Double mine, Double cohort) {}

    public record LeaderRow(int rank, String name, double average, int graded, boolean me) {}
}
