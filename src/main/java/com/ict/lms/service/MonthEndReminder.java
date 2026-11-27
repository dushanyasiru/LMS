package com.ict.lms.service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Locale;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.ict.lms.model.Notification;
import com.ict.lms.repo.NotificationRepository;

/** On the last day of every month, tells the teacher the parent summaries are ready to send. */
@Component
public class MonthEndReminder {

    private final NotificationRepository notifications;

    public MonthEndReminder(NotificationRepository notifications) {
        this.notifications = notifications;
    }

    @Scheduled(cron = "0 0 18 L * *", zone = "Asia/Colombo")
    public void remind() {
        YearMonth ym = YearMonth.from(LocalDate.now(ProgressService.ZONE));
        Notification n = new Notification();
        n.setMessage("📨 " + ym.getMonth().getDisplayName(java.time.format.TextStyle.FULL, Locale.ENGLISH) + " " + ym.getYear()
                + " parent summaries are ready. Open the Parent summaries tab to send them on WhatsApp.");
        notifications.save(n);
    }
}
