package com.carl.onlineems.service;

import com.carl.onlineems.dto.request.EmployeeRequestDTO;
import com.carl.onlineems.dto.response.DepartmentResponseDTO;
import com.carl.onlineems.dto.response.EmployeeResponseDTO;
import com.carl.onlineems.entity.Department;
import com.carl.onlineems.entity.Employee;
import com.carl.onlineems.enums.DepartmentStatus;
import com.carl.onlineems.enums.EmployeeStatus;
import com.carl.onlineems.exception.custom.ResourceNotFoundException;
import com.carl.onlineems.repository.DepartmentRepository;
import com.carl.onlineems.repository.EmployeeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;

@Service
public class EmployeeService {
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final MessageService messageService;

    public EmployeeService(EmployeeRepository employeeRepository, DepartmentRepository departmentRepository, MessageService messageService) {
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.messageService = messageService;
    }

    public Page<EmployeeResponseDTO> getAllEmployees(String keyword, Long deptId, EmployeeStatus status, int page, int size){
        Pageable pageable = PageRequest.of(page, size);
        Page<Employee> employees = (keyword == null && deptId == null && status == null)
                ? employeeRepository.findAll(pageable)
                : employeeRepository.searchEmployees(keyword, deptId, status, pageable);

        return employees.map(this::getEmployeeResponseDTO);
    }

    public EmployeeResponseDTO getEmployeeById(Long id){
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.employee.notfound", id)));

        return getEmployeeResponseDTO(employee);
    }

    public EmployeeResponseDTO createEmployee(EmployeeRequestDTO request){
        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.department.notfound",
                                request.getDepartmentId())));

        if (department.getStatus() == DepartmentStatus.INACTIVE) {
            throw new RuntimeException(
                    messageService.get("error.employee.inactive.department"));
        }

        // Validate minimum age of 18
        if (Period.between(request.getDateOfBirth(), LocalDate.now()).getYears() < 18) {
            throw new RuntimeException(
                    messageService.get("error.employee.underage"));
        }

        Employee employee = new Employee();
        employee.setFirstName(request.getFirstName());
        employee.setMiddleName(request.getMiddleName());
        employee.setLastName(request.getLastName());
        employee.setDateOfBirth(request.getDateOfBirth());
        employee.setDepartment(department);
        employee.setSalary(request.getSalary());

        employee.setEmployeeCode(generateEmployeeCode());

        Employee savedEmployee = employeeRepository.save(employee);
        return getEmployeeResponseDTO(savedEmployee);
    }

    public EmployeeResponseDTO updateEmployee(Long id, EmployeeRequestDTO request){
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.employee.notfound", id)));

        Department department = departmentRepository.findById(request.getDepartmentId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.department.notfound",
                                request.getDepartmentId())));

        if (department.getStatus() == DepartmentStatus.INACTIVE) {
            throw new RuntimeException(
                    messageService.get("error.employee.inactive.department"));
        }

        // Validate minimum age of 18
        if (Period.between(request.getDateOfBirth(), LocalDate.now()).getYears() < 18) {
            throw new RuntimeException(
                    messageService.get("error.employee.underage"));
        }

        employee.setFirstName(request.getFirstName());
        employee.setMiddleName(request.getMiddleName());
        employee.setLastName(request.getLastName());
        employee.setDateOfBirth(request.getDateOfBirth());
        employee.setDepartment(department);
        employee.setSalary(request.getSalary());

        Employee updatedEmployee = employeeRepository.save(employee);
        return getEmployeeResponseDTO(updatedEmployee);
    }

    public EmployeeResponseDTO archiveEmployee(Long id){
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.employee.notfound", id)));

        // Validate BEFORE modifying
        if (employee.getStatus() == EmployeeStatus.INACTIVE) {
            throw new RuntimeException(
                    messageService.get("error.employee.already.inactive"));
        }

        employee.setStatus(EmployeeStatus.INACTIVE);
        Employee archivedEmployee = employeeRepository.save(employee);
        return getEmployeeResponseDTO(archivedEmployee);
    }

    public EmployeeResponseDTO restoreEmployee(Long id){
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        messageService.get("error.employee.notfound", id)));

        // Validate BEFORE modifying
        if (employee.getStatus() == EmployeeStatus.ACTIVE) {
            throw new RuntimeException(
                    messageService.get("error.employee.already.active"));
        }

        // Check if their department is still active
        // before allowing restore
        if (employee.getDepartment().getStatus() == DepartmentStatus.INACTIVE) {
            throw new RuntimeException(
                    messageService.get("error.department.inactive"));
        }

        employee.setStatus(EmployeeStatus.ACTIVE);
        Employee restoredEmployee = employeeRepository.save(employee);
        return getEmployeeResponseDTO(restoredEmployee);
    }

    //Helper Function
    private EmployeeResponseDTO getEmployeeResponseDTO(Employee employee){
        EmployeeResponseDTO dto = new EmployeeResponseDTO();
        dto.setId(employee.getId());
        dto.setEmployeeCode(employee.getEmployeeCode());
        dto.setFirstName(employee.getFirstName());
        dto.setMiddleName(employee.getMiddleName());
        dto.setLastName(employee.getLastName());
        dto.setDateOfBirth(employee.getDateOfBirth());

        DepartmentResponseDTO departmentDTO = new DepartmentResponseDTO();
        departmentDTO.setId(employee.getDepartment().getId());
        departmentDTO.setName(employee.getDepartment().getName());
        departmentDTO.setStatus(employee.getDepartment().getStatus());
        dto.setDepartment(departmentDTO);

        dto.setSalary(employee.getSalary());
        dto.setStatus(employee.getStatus());

        return dto;
    }

    //Helper Function for CustomEmpNumber
    private String generateEmployeeCode() {
        // Get current year as string e.g. "2026"
        String year = String.valueOf(LocalDate.now().getYear());

        // Find the most recent employee code for this year
        List<String> latest = employeeRepository
                .findLatestEmployeeCodeByYear(year, PageRequest.of(0, 1));

        int nextNumber;

        if (latest.isEmpty()) {
            // No employees yet this year — start from 1
            nextNumber = 1;
        } else {
            // Extract the numeric part after the year prefix
            // e.g. "202600005" → "00005" → 5 → next is 6
            String lastCode = latest.get(0);
            int lastNumber = Integer.parseInt(lastCode.substring(4));
            nextNumber = lastNumber + 1;
        }

        // Format: year + 5-digit padded number
        // %05d pads with leading zeros to 5 digits
        // e.g. year="2026", nextNumber=1 → "202600001"
        return year + String.format("%05d", nextNumber);
    }
}
