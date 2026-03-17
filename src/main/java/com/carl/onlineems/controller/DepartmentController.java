package com.carl.onlineems.controller;

import com.carl.onlineems.dto.request.DepartmentRequestDTO;
import com.carl.onlineems.dto.response.DepartmentResponseDTO;
import com.carl.onlineems.enums.DepartmentStatus;
import com.carl.onlineems.service.DepartmentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {
    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    //Handle: GetAllDept, GetDeptById, createDept, updateDept, deleteDept

    @GetMapping
    public List<DepartmentResponseDTO> getAllDepartments(@RequestParam(required = false) String name,
                                                         @RequestParam(required = false) DepartmentStatus status){
        return departmentService.getAllDepartments(name, status);
    }

    @PostMapping
    public DepartmentResponseDTO createDepartment(@Valid @RequestBody DepartmentRequestDTO departmentRequestDTO){
        return departmentService.createDepartment(departmentRequestDTO);
    }

    @PutMapping("/{id}")
    public DepartmentResponseDTO updateDepartment(@PathVariable Long id, @Valid @RequestBody DepartmentRequestDTO departmentRequestDTO){
        return departmentService.updateDepartment(id, departmentRequestDTO);
    }

    @PutMapping("/{id}/archive")
    public DepartmentResponseDTO archiveDepartment(@PathVariable Long id){
        return departmentService.archiveDepartment(id);
    }

    @PutMapping("/{id}/restore")
    public DepartmentResponseDTO restoreDepartment(@PathVariable Long id){
        return departmentService.restoreDepartment(id);
    }




}
