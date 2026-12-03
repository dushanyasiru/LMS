package com.ict.lms.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.ict.lms.model.ClassPayment;

public interface ClassPaymentRepository extends JpaRepository<ClassPayment, Long> {

    List<ClassPayment> findByTuitionClassId(Long classId);

    List<ClassPayment> findByStudentId(Long studentId);

    Optional<ClassPayment> findByTuitionClassIdAndStudentId(Long classId, Long studentId);

    /** Same rows as findByTuitionClassId, but with student eagerly joined in one query
     * (student is now a LAZY association) so listing fees for a class doesn't do N+1 lookups. */
    /** Income projection: how many students per class are expected to pay (waived ones excluded). */
    @Query("select p.tuitionClass.id, count(p) from ClassPayment p "
         + "where p.status <> com.ict.lms.model.PaymentStatus.WAIVED group by p.tuitionClass.id")
    List<Object[]> payingCountByClass();

    /** Dues: every enrolment as (classId, studentId, class fee) without loading entities. */
    @Query("select p.tuitionClass.id, p.student.id, p.tuitionClass.monthlyFee from ClassPayment p")
    List<Object[]> enrolmentFees();

    /** A student's enrolments with the class loaded in the same query. */
    @Query("select p from ClassPayment p join fetch p.tuitionClass where p.student.id = :studentId order by p.id")
    List<ClassPayment> findByStudentIdFetchClass(@Param("studentId") Long studentId);

    @Query("select p from ClassPayment p join fetch p.student where p.tuitionClass.id = :classId")
    List<ClassPayment> findByTuitionClassIdFetchStudent(@Param("classId") Long classId);
}
