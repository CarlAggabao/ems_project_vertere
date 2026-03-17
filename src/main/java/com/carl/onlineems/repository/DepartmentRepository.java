package com.carl.onlineems.repository;

import com.carl.onlineems.entity.Department;
import com.carl.onlineems.enums.DepartmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DepartmentRepository extends JpaRepository<Department, Long> {
    Optional<Department> findByName(String name);

    List<Department> findByStatus(DepartmentStatus status);

    // Search by name, optionally filter by status
    @Query("SELECT d FROM Department d WHERE " +
            "(:status IS NULL OR d.status = :status) AND " +
            "(:name IS NULL OR LOWER(d.name) LIKE LOWER(CONCAT('%', :name, '%')))")
    List<Department> searchDepartments(
            @Param("name") String name,
            @Param("status") DepartmentStatus status);

    // Count active departments
    long countByStatus(DepartmentStatus status);
}
