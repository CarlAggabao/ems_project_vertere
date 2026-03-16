package com.carl.onlineems.service;

import com.carl.onlineems.dto.request.DepartmentRequestDTO;
import com.carl.onlineems.dto.response.DepartmentResponseDTO;
import com.carl.onlineems.entity.Department;
import com.carl.onlineems.enums.DepartmentStatus;
import com.carl.onlineems.enums.EmployeeStatus;
import com.carl.onlineems.repository.DepartmentRepository;
import com.carl.onlineems.repository.EmployeeRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class DepartmentService {
    private final DepartmentRepository departmentRepository;
    private final EmployeeRepository employeeRepository;

    public DepartmentService(DepartmentRepository departmentRepository, EmployeeRepository employeeRepository) {
        this.departmentRepository = departmentRepository;
        this.employeeRepository = employeeRepository;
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

    public DepartmentResponseDTO createDepartment(DepartmentRequestDTO departmentRequestDTO){
        if(departmentRepository.findByName(departmentRequestDTO.getName()).isPresent()){
            throw new RuntimeException(
                    "Department : " + departmentRequestDTO.getName() + " already exists."
            );
        }

        Department department = new Department();
        department.setName(departmentRequestDTO.getName());
        Department savedDepartment = departmentRepository.save(department);

//        return new DepartmentResponseDTO(
//                savedDepartment.getId(),
//                savedDepartment.getName(),
//                savedDepartment.getStatus()
//        );
        return mapToDepartmentResponseDTO(savedDepartment);
    }

    public DepartmentResponseDTO updateDepartment(Long id, DepartmentRequestDTO dto) {
        // Find existing or throw
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Department not found with id: " + id));

        // Check name conflict only against OTHER departments
        departmentRepository.findByName(dto.getName())
                .ifPresent(existing -> {
                    if (!existing.getId().equals(id)) {
                        throw new RuntimeException(
                                "Department: " + dto.getName() + " already exists.");
                    }
                });

        department.setName(dto.getName());

        Department updatedDepartment = departmentRepository.save(department);

//        return new DepartmentResponseDTO(
//                updatedDepartment.getId(),
//                updatedDepartment.getName(),
//                updatedDepartment.getStatus()
//        );
        return mapToDepartmentResponseDTO(updatedDepartment);
    }

    public DepartmentResponseDTO archiveDepartment(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Department not found with id: " + id));

        // Prevent archiving if department still has active employees
        boolean hasActiveEmployees = employeeRepository
                .existsByDepartmentIdAndStatus(id, EmployeeStatus.ACTIVE);

        if (hasActiveEmployees) {
            throw new RuntimeException(
                    "Cannot archive department with active employees. " +
                            "Please reassign or deactivate employees first.");
        }

        department.setStatus(DepartmentStatus.INACTIVE);
        Department archivedDepartment = departmentRepository.save(department); // ← capture it
        return mapToDepartmentResponseDTO(archivedDepartment);
    }

    public DepartmentResponseDTO restoreDepartment(Long id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Department not found with id: " + id));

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
