package com.carl.onlineems.controller;

import com.carl.onlineems.dto.response.EmployeeResponseDTO;
import com.carl.onlineems.service.ReportService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    /**
     * GET /api/reports/employees-by-department?deptId=1
     * Returns all active employees in a specific department
     */
    @GetMapping("/employees-by-department")
    public ResponseEntity<List<EmployeeResponseDTO>> getByDepartment(
            @RequestParam Long deptId) {
        return ResponseEntity.ok(
                reportService.getEmployeesByDepartment(deptId));
    }

    /**
     * GET /api/reports/employees-by-age
     * Returns all active employees ordered by age (oldest first)
     */
    @GetMapping("/employees-by-age")
    public ResponseEntity<List<EmployeeResponseDTO>> getByAge(
            @RequestParam(defaultValue = "asc") String sort) {
        return ResponseEntity.ok(reportService.getEmployeesByAge(sort));
    }
}