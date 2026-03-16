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

    // Combined search: name, department, status (all optional)
    @Query("SELECT e FROM Employee e WHERE " +
            "(:status IS NULL OR e.status = :status) AND " +
            "(:deptId IS NULL OR e.department.id = :deptId) AND " +
            "(:name IS NULL OR LOWER(e.firstName) LIKE LOWER(CONCAT('%', :name, '%')) " +
            "OR LOWER(e.lastName) LIKE LOWER(CONCAT('%', :name, '%')))")
    Page<Employee> searchEmployees(
            @Param("name") String name,
            @Param("deptId") Long deptId,
            @Param("status") EmployeeStatus status,
            Pageable pageable);

    // Average salary — no pagination needed (single value)
    @Query("SELECT AVG(e.salary) FROM Employee e WHERE e.status = :status")
    BigDecimal findAverageSalary(@Param("status") EmployeeStatus status);

    // Ordered by age — kept as List since it's a report (full data needed)
    @Query("SELECT e FROM Employee e WHERE e.status = :status ORDER BY e.dateOfBirth ASC")
    List<Employee> findAllByStatusOrderByAge(@Param("status") EmployeeStatus status);

    // Count active employees in a department
    boolean existsByDepartmentIdAndStatus(Long departmentId, EmployeeStatus status);
}
