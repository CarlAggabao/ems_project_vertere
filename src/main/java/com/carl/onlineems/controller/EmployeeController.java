package com.carl.onlineems.controller;

import com.carl.onlineems.dto.request.EmployeeRequestDTO;
import com.carl.onlineems.dto.response.EmployeeResponseDTO;
import com.carl.onlineems.enums.EmployeeStatus;
import com.carl.onlineems.service.EmployeeService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping
    public Page<EmployeeResponseDTO> getAllEmployees(@RequestParam(required = false) String keyword,
                                                     @RequestParam(required = false) Long deptId,
                                                     @RequestParam(required = false)EmployeeStatus status,
                                                     @RequestParam(defaultValue = "0") int page,
                                                     @RequestParam(defaultValue = "10") int size){
        return employeeService.getAllEmployees(keyword, deptId, status, page, size);
    }

    @GetMapping("/{id}")
    public EmployeeResponseDTO getEmployeeById(@PathVariable Long id){
        return employeeService.getEmployeeById(id);
    }

    @PostMapping
    public EmployeeResponseDTO createEmployee(@Valid @RequestBody EmployeeRequestDTO request){
        return employeeService.createEmployee(request);
    }

    @PutMapping("/{id}")
    public EmployeeResponseDTO updateEmployee(@PathVariable Long id, @Valid @RequestBody EmployeeRequestDTO request){
        return employeeService.updateEmployee(id, request);
    }

    @PutMapping("/{id}/archive")
    public EmployeeResponseDTO archiveEmployee(@PathVariable Long id){
        return employeeService.archiveEmployee(id);
    }

    @PutMapping("/{id}/restore")
    public EmployeeResponseDTO restoreEmployee(@PathVariable Long id){
        return employeeService.restoreEmployee(id);
    }
}
