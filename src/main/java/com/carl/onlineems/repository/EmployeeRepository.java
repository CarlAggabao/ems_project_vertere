package com.carl.onlineems.repository;

import com.carl.onlineems.entity.Employee;
import com.carl.onlineems.enums.EmployeeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    // Fetch employees by status (ACTIVE/INACTIVE)
    Page<Employee> findByStatus(EmployeeStatus status, Pageable pageable);

    // Fetch employees by department and status (for reports)
    Page<Employee> findByDepartmentIdAndStatus(Long departmentId, EmployeeStatus status, Pageable pageable);

    // Version 2 — Full list (for reports)
    List<Employee> findByDepartmentIdAndStatus(
            Long departmentId, EmployeeStatus status);

    // Combined search: keyword, department, status (all optional)
    @Query("SELECT e FROM Employee e WHERE " +
            "(:status IS NULL OR e.status = :status) AND " +
            "(:deptId IS NULL OR e.department.id = :deptId) AND " +
            "(:keyword IS NULL OR (" +
            "LOWER(e.firstName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(e.middleName) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
            "OR LOWER(e.department.name) LIKE LOWER(CONCAT('%', :keyword, '%'))" +
            "))")
    Page<Employee> searchEmployees(
            @Param("keyword") String keyword,
            @Param("deptId") Long deptId,
            @Param("status") EmployeeStatus status,
            Pageable pageable);

    // Average salary — no pagination needed (single value)
    @Query("SELECT AVG(e.salary) FROM Employee e WHERE e.status = :status")
    BigDecimal findAverageSalary(@Param("status") EmployeeStatus status);

    // Ordered by age — kept as List since it's a report (full data needed)
    @Query("SELECT e FROM Employee e WHERE e.status = :status ORDER BY e.dateOfBirth ASC")
    List<Employee> findAllByStatusOrderByAge(@Param("status") EmployeeStatus status);

    // Add DESC (youngest first)
    @Query("SELECT e FROM Employee e WHERE e.status = :status ORDER BY e.dateOfBirth DESC")
    List<Employee> findAllByStatusOrderByAgeDesc(@Param("status") EmployeeStatus status);

    // Count active employees in a department
    boolean existsByDepartmentIdAndStatus(Long departmentId, EmployeeStatus status);

    // Find the latest employee code for a given year
    // This lets us determine what the next number should be
    @Query("SELECT e.employeeCode FROM Employee e WHERE e.employeeCode LIKE :yearPrefix% " +
            "ORDER BY e.employeeCode DESC")
    List<String> findLatestEmployeeCodeByYear(@Param("yearPrefix") String yearPrefix,
                                              Pageable pageable);

    // Count active employees
    long countByStatus(EmployeeStatus status);
}
