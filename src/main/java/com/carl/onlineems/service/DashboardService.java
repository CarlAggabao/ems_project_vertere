package com.carl.onlineems.service;

import com.carl.onlineems.dto.response.DashboardStatsDTO;
import com.carl.onlineems.enums.DepartmentStatus;
import com.carl.onlineems.enums.EmployeeStatus;
import com.carl.onlineems.repository.DepartmentRepository;
import com.carl.onlineems.repository.EmployeeRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;

@Service
public class DashboardService {
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;

    public DashboardService(EmployeeRepository employeeRepository, DepartmentRepository departmentRepository) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
    }

    public DashboardStatsDTO getStats(){
        long totalActiveEmployees = totalActiveEmployees();
        long totalActiveDepartments = totalActiveDepartments();
        BigDecimal averageSalary = averageSalary();
        double averageAge = calculateAverageAge();

        return new DashboardStatsDTO(
                totalActiveEmployees,
                totalActiveDepartments,
                averageSalary,
                averageAge);
    }

    private long totalActiveEmployees(){
        return employeeRepository.countByStatus(EmployeeStatus.ACTIVE);
    }

    private long totalActiveDepartments(){
        return departmentRepository.countByStatus(DepartmentStatus.ACTIVE);
    }

    private BigDecimal averageSalary(){
        BigDecimal avg = employeeRepository.findAverageSalary(EmployeeStatus.ACTIVE);
        return avg != null ? avg.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
    }

    private double calculateAverageAge() {
        // Fetch all active employees' birth dates
        List<LocalDate> birthDates = employeeRepository
                .findAllByStatusOrderByAge(EmployeeStatus.ACTIVE)
                .stream()
                .map(e -> e.getDateOfBirth())
                .toList();

        if (birthDates.isEmpty()) return 0.0;

        // Calculate age for each employee using Period
        // Period.between() gives exact difference between two dates
        double totalAge = birthDates.stream()
                .mapToInt(dob -> Period.between(dob, LocalDate.now()).getYears())
                .sum();

        // Round to 1 decimal place
        return Math.round((totalAge / birthDates.size()) * 10.0) / 10.0;
    }
}
