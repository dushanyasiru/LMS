package com.ict.lms.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.ict.lms.model.SessionPayment;

public interface SessionPaymentRepository extends JpaRepository<SessionPayment, Long> {

    /** All day-wise payments for a whole class (session -> class). */
    List<SessionPayment> findBySession_TuitionClass_Id(Long classId);

    List<SessionPayment> findBySessionId(Long sessionId);

    List<SessionPayment> findByStudentId(Long studentId);

    List<SessionPayment> findBySession_TuitionClass_IdAndStudentId(Long classId, Long studentId);

    Optional<SessionPayment> findBySessionIdAndStudentId(Long sessionId, Long studentId);

    /** One student's recorded statuses as (classId, sessionId, status) - no entities loaded. */
    @Query("select sp.session.tuitionClass.id, sp.session.id, sp.status from SessionPayment sp where sp.student.id = :studentId")
    List<Object[]> statusesForStudent(@Param("studentId") Long studentId);

    /** Income page: money received, summed per received date (a few rows, not every payment). */
    @Query("select sp.paidOn, sum(sp.amount) from SessionPayment sp "
         + "where sp.status = com.ict.lms.model.PaymentStatus.PAID and sp.paidOn is not null and sp.amount is not null "
         + "group by sp.paidOn")
    List<Object[]> receivedByDate();

    /** PAID days with no amount or date (older rows) - reported separately as "uncounted". */
    @Query("select count(sp) from SessionPayment sp where sp.status = com.ict.lms.model.PaymentStatus.PAID "
         + "and (sp.paidOn is null or sp.amount is null)")
    long countUncountedPaid();

    /** Dues: per (class, student), how many already-held class days have a non-PENDING status recorded. */
    @Query("select sp.session.tuitionClass.id, sp.student.id, count(sp) from SessionPayment sp "
         + "where sp.status <> com.ict.lms.model.PaymentStatus.PENDING and sp.session.sessionDate <= :today "
         + "group by sp.session.tuitionClass.id, sp.student.id")
    List<Object[]> settledDueCounts(@Param("today") java.time.LocalDate today);
}
