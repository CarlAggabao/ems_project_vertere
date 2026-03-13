package com.carl.onlineems.controller;

import com.carl.onlineems.dto.request.UserRequestDTO;
import com.carl.onlineems.dto.response.AuthResponseDTO;
import com.carl.onlineems.dto.response.UserResponseDTO;
import com.carl.onlineems.service.AuthService;
import com.carl.onlineems.service.UserService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    public AuthController(AuthService authService, UserService userService) {
        this.authService = authService;
        this.userService = userService;
    }

    @PostMapping("/register")
    public UserResponseDTO register(@RequestBody UserRequestDTO userRequestDTO) {
        return userService.saveUser(userRequestDTO);
    }

    @PostMapping("/login")
    public AuthResponseDTO login(@RequestBody UserRequestDTO userRequestDTO) {
        return authService.login(userRequestDTO);
    }
}