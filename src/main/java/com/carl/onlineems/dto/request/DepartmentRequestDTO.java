package com.carl.onlineems.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DepartmentRequestDTO {
    @NotBlank(message = "{error.validation.departmentname.required}")
    @Size(min = 3, max = 30,
            message = "{error.validation.departmentname.size}")
    private String name;
}
