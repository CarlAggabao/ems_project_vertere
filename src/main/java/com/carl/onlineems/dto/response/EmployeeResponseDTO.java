package com.carl.onlineems.dto.response;

import com.carl.onlineems.enums.EmployeeStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeResponseDTO {
    private Long id;
    private String employeeCode;
    private String firstName;
    private String lastName;
    private String middleName;
    private LocalDate dateOfBirth;
    private DepartmentResponseDTO department;
    private BigDecimal salary;
    private EmployeeStatus status;
}
