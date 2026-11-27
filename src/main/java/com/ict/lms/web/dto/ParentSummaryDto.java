package com.ict.lms.web.dto;

/** One student's month, ready to send to their parent (see ParentSummaryService). */
public record ParentSummaryDto(
        Long studentId,
        String name,
        Integer grade,
        String parentPhone,
        /** International digits for wa.me (e.g. 94771234567), or null when no valid phone is saved. */
        String whatsappNumber,
        int assignmentsTotal,
        int submitted,
        int graded,
        Double average,
        Double cohortAverage,
        Double prevMonthAverage,
        Integer rank,
        int rankedCount,
        int unpaidDays,
        boolean hasFees,
        String messageEn,
        String messageSi) {
}
