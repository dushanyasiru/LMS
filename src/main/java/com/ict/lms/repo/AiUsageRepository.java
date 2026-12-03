package com.ict.lms.repo;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ict.lms.model.AiUsage;

public interface AiUsageRepository extends JpaRepository<AiUsage, Long> {

    Optional<AiUsage> findByUserIdAndDay(Long userId, LocalDate day);

    @org.springframework.transaction.annotation.Transactional
    void deleteByUserId(Long userId);
}
