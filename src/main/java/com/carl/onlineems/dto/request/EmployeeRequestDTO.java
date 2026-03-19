package com.carl.onlineems.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeRequestDTO {
    @NotBlank(message = "{error.validation.firstname.required}")
    @Size(min = 2, max = 50,
            message = "{error.validation.firstname.size}")
    private String firstName;

    @NotBlank(message = "{error.validation.lastname.required}")
    @Size(min = 2, max = 50,
            message = "{error.validation.lastname.size}")
    private String lastName;

    @Size(min = 2, max = 50,
            message = "{error.validation.middlename.size}")
    private String middleName;

    @NotNull(message = "{error.validation.dob.required}")
    @Past(message = "{error.validation.dob.past}")
    private LocalDate dateOfBirth;

    @NotNull(message = "{error.validation.department.required}")
    private Long departmentId;

    @NotNull(message = "{error.validation.salary.required}")
    @Positive(message = "{error.validation.salary.positive}")
    @DecimalMax(value = "9999999.99",
            message = "{error.validation.salary.max}")
    private BigDecimal salary;
}
