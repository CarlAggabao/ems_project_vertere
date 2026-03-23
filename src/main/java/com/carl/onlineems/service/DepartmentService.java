package com.carl.onlineems.service;

import com.carl.onlineems.dto.request.DepartmentRequestDTO;
import com.carl.onlineems.dto.response.DepartmentResponseDTO;
import com.carl.onlineems.entity.Department;
import com.carl.onlineems.enums.DepartmentStatus;
import com.carl.onlineems.enums.EmployeeStatus;
import com.carl.onlineems.exception.custom.ResourceNotFoundException;
import com.carl.onlineems.repository.DepartmentRepository;
import com.carl.onlineems.repository.EmployeeRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class DepartmentService {
    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;
    private final MessageService messageService;

    public DepartmentService(DepartmentRepository departmentRepository, EmployeeRepository employeeRepository, MessageService messageService) {
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
        this.messageService = messageService;
    }

    // Replace getAllDepartments() with this
    public List<DepartmentResponseDTO> getAllDepartments(String name, DepartmentStatus status) {

        // If no filters provided, return everything
        // If filters provided, use the search query
        List<Department> departments = (name == null && status == null)
                ? departmentRepository.findAll()
                : departmentRepository.searchDepartments(name, status);

        return departments.stream()
//                .map(department -> new DepartmentResponseDTO(
//                        department.getId(),
//                        department.getName(),
//                        department.getStatus()
//                ))
                .map(this::mapToDepartmentResponseDTO)
                .collect(Collectors.toList());
    }

    public DepartmentResponseDTO createDepartment(DepartmentRequestDTO request){
        if(departmentRepository.findByName(request.getName()).isPresent()){
            throw new RuntimeException(
                    messageService.get("error.department.duplicate",
                            request.getName()));
        }

        Department department = new Department();
        department.setName(request.getName());
        Department savedDepartment = departmentRepository.save(department);

//        return new DepartmentResponseDTO(
//                savedDepartment.getId(),
//                savedDepartment.getName(),
//                savedDepartment.getStatus()
//        );
        return mapToDepartmentResponseDTO(savedDepartment);
    }

    public DepartmentResponseDTO updateDepartment(Long id, DepartmentRequestDTO request) {
        // Find existing or throw
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.department.notfound", id)));

        // Check name conflict only against OTHER departments
        departmentRepository.findByName(request.getName())
                .ifPresent(existing -> {
                    if (!existing.getId().equals(id)) {
                        throw new RuntimeException(
                                messageService.get("error.department.duplicate",
                                        request.getName()));
                    }
                });

        department.setName(request.getName());

        Department updatedDepartment = departmentRepository.save(department);

//        return new DepartmentResponseDTO(
//                updatedDepartment.getId(),
//                updatedDepartment.getName(),
//                updatedDepartment.getStatus()
//        );
        return mapToDepartmentResponseDTO(updatedDepartment);
    }

    public DepartmentResponseDTO archiveDepartment(Long id) {
//        Department department = departmentRepository.findById(id)
//                .orElseThrow(() -> new RuntimeException(
//                        "Department not found with id: " + id));

        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.department.notfound", id)));

        if (department.getStatus() == DepartmentStatus.INACTIVE) {
            throw new RuntimeException(
                    messageService.get("error.department.already.inactive"));
        }
        // Prevent archiving if department still has active employees
        boolean hasActiveEmployees = employeeRepository
                .existsByDepartmentIdAndStatus(id, EmployeeStatus.ACTIVE);

        if (hasActiveEmployees) {
            throw new RuntimeException(
                    messageService.get("error.department.has.employees"));
        }

        department.setStatus(DepartmentStatus.INACTIVE);
        Department archivedDepartment = departmentRepository.save(department); // ← capture it
        return mapToDepartmentResponseDTO(archivedDepartment);
    }

    public DepartmentResponseDTO restoreDepartment(Long id) {
//        Department department = departmentRepository.findById(id)
//                .orElseThrow(() -> new RuntimeException(
//                        "Department not found with id: " + id));

        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.department.notfound", id)));

        if (department.getStatus() == DepartmentStatus.ACTIVE) {
            throw new RuntimeException(
                    messageService.get("error.department.already.active"));
        }

        department.setStatus(DepartmentStatus.ACTIVE);
        Department restoredDepartment = departmentRepository.save(department); // ← capture it
        return mapToDepartmentResponseDTO(restoredDepartment);
    }

    //Helper Function for ResponseDTO
    private DepartmentResponseDTO mapToDepartmentResponseDTO(Department department){
        DepartmentResponseDTO dto = new DepartmentResponseDTO();
        dto.setId(department.getId());
        dto.setName(department.getName());
        dto.setStatus(department.getStatus());
        return dto;
    }
}
