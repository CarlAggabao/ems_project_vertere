package com.carl.onlineems.dto.request;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserRequestDTO {
    @NotBlank(message = "{error.validation.username.required}")
    @Size(min = 3, max = 30,
            message = "{error.validation.username.size}")
    private String username;

    @NotBlank(message = "{error.validation.password.required}")
    @Size(min = 6,
            message = "{error.validation.password.size}")
    private String password;
}
