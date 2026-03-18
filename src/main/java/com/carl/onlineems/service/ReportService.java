package com.carl.onlineems.service;

import com.carl.onlineems.dto.response.DepartmentResponseDTO;
import com.carl.onlineems.dto.response.EmployeeResponseDTO;
import com.carl.onlineems.entity.Department;
import com.carl.onlineems.entity.Employee;
import com.carl.onlineems.enums.EmployeeStatus;
import com.carl.onlineems.exception.custom.ResourceNotFoundException;
import com.carl.onlineems.repository.DepartmentRepository;
import com.carl.onlineems.repository.EmployeeRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ReportService {
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;

    public ReportService(EmployeeRepository employeeRepository, DepartmentRepository departmentRepository) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
    }

    /**
     * Report 1 — Employee list by department
     * Returns all ACTIVE employees in a specific department
     * No pagination — reports need complete data for accuracy
     */
    public List<EmployeeResponseDTO> getEmployeesByDepartment(Long deptId) {

        // Verify department exists first
        Department department = departmentRepository.findById(deptId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with id: " + deptId));

        // Fetch active employees in that department
        return employeeRepository
                .findByDepartmentIdAndStatus(deptId, EmployeeStatus.ACTIVE)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    /**
     * Report 2 — Employee list ordered by age (oldest first)
     * Returns all ACTIVE employees sorted by dateOfBirth ASC
     * ASC = oldest birthdate first = oldest employee first
     */
    public List<EmployeeResponseDTO> getEmployeesByAge(String sort) {
        List<Employee> employees = "desc".equalsIgnoreCase(sort)
                ? employeeRepository.findAllByStatusOrderByAgeDesc(EmployeeStatus.ACTIVE)
                : employeeRepository.findAllByStatusOrderByAge(EmployeeStatus.ACTIVE);

        return employees.stream()
                .map(this::mapToDTO)
                .toList();
    }

    // Private mapper — same pattern as EmployeeService
    private EmployeeResponseDTO mapToDTO(Employee employee) {
        EmployeeResponseDTO dto = new EmployeeResponseDTO();
        dto.setId(employee.getId());
        dto.setEmployeeCode(employee.getEmployeeCode());
        dto.setFirstName(employee.getFirstName());
        dto.setMiddleName(employee.getMiddleName());
        dto.setLastName(employee.getLastName());
        dto.setDateOfBirth(employee.getDateOfBirth());
        dto.setSalary(employee.getSalary());
        dto.setStatus(employee.getStatus());

        DepartmentResponseDTO deptDTO = new DepartmentResponseDTO();
        deptDTO.setId(employee.getDepartment().getId());
        deptDTO.setName(employee.getDepartment().getName());
        deptDTO.setStatus(employee.getDepartment().getStatus());
        dto.setDepartment(deptDTO);

        return dto;
    }
}
