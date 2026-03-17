package com.carl.onlineems.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsDTO {
    private Long totalActiveEmployees;
    private Long totalActiveDepartments;
    private BigDecimal averageSalary;
    private double averageAge;
}
