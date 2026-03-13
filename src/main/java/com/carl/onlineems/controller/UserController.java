package com.carl.onlineems.controller;

import com.carl.onlineems.dto.request.UserRequestDTO;
import com.carl.onlineems.dto.response.UserResponseDTO;
import com.carl.onlineems.service.UserService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {
    @GetMapping("/test")
    public String test() {
        return "You are authenticated!";
    }
}
