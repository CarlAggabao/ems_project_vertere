package com.carl.onlineems.service;

import com.carl.onlineems.dto.request.EmployeeRequestDTO;
import com.carl.onlineems.dto.response.EmployeeResponseDTO;
import com.carl.onlineems.entity.Department;
import com.carl.onlineems.entity.Employee;
import com.carl.onlineems.enums.DepartmentStatus;
import com.carl.onlineems.enums.EmployeeStatus;
import com.carl.onlineems.exception.custom.ResourceNotFoundException;
import com.carl.onlineems.repository.DepartmentRepository;
import com.carl.onlineems.repository.EmployeeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class EmployeeServiceTest {

    // ── Mocks ────────────────────────────────────────────────
    // These are FAKE versions of our dependencies
    // Mockito intercepts their method calls and returns
    // whatever we tell them to return
    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private MessageService messageService;

    // ── System Under Test ────────────────────────────────────
    // This is the REAL service we are testing
    // @InjectMocks automatically injects the @Mock fields above
    @InjectMocks
    private EmployeeService employeeService;

    // ── Test Data ────────────────────────────────────────────
    // Reusable objects shared across multiple tests
    // Declared here, initialized in @BeforeEach
    private Department activeDepartment;
    private Department inactiveDepartment;
    private Employee activeEmployee;
    private Employee inactiveEmployee;
    private EmployeeRequestDTO validRequest;

    // ── @BeforeEach ──────────────────────────────────────────
    // Runs BEFORE every single test method
    // Resets test data to a clean state for each test
    // This prevents tests from affecting each other
    @BeforeEach
    void setUp() {

        // Build a mock active department
        activeDepartment = new Department();
        activeDepartment.setId(1L);
        activeDepartment.setName("Engineering");
        activeDepartment.setStatus(DepartmentStatus.ACTIVE);

        // Build a mock inactive department
        inactiveDepartment = new Department();
        inactiveDepartment.setId(2L);
        inactiveDepartment.setName("Old Department");
        inactiveDepartment.setStatus(DepartmentStatus.INACTIVE);

        // Build a mock active employee
        activeEmployee = new Employee();
        activeEmployee.setId(1L);
        activeEmployee.setEmployeeCode("202600001");
        activeEmployee.setFirstName("John");
        activeEmployee.setLastName("Doe");
        activeEmployee.setDateOfBirth(LocalDate.of(1990, 5, 15));
        activeEmployee.setDepartment(activeDepartment);
        activeEmployee.setSalary(BigDecimal.valueOf(50000));
        activeEmployee.setStatus(EmployeeStatus.ACTIVE);

        // Build a mock inactive employee
        inactiveEmployee = new Employee();
        inactiveEmployee.setId(2L);
        inactiveEmployee.setEmployeeCode("202600002");
        inactiveEmployee.setFirstName("Jane");
        inactiveEmployee.setLastName("Smith");
        inactiveEmployee.setDateOfBirth(LocalDate.of(1995, 8, 22));
        inactiveEmployee.setDepartment(activeDepartment);
        inactiveEmployee.setSalary(BigDecimal.valueOf(60000));
        inactiveEmployee.setStatus(EmployeeStatus.INACTIVE);

        // Build a valid create request
        validRequest = new EmployeeRequestDTO();
        validRequest.setFirstName("Maria");
        validRequest.setLastName("Santos");
        validRequest.setDateOfBirth(LocalDate.of(1992, 3, 10));
        validRequest.setDepartmentId(1L);
        validRequest.setSalary(BigDecimal.valueOf(55000));
    }

    // ════════════════════════════════════════════════════════════
// getEmployeeById Tests
// ════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should return employee when valid ID is provided")
    void shouldReturnEmployeeWhenValidIdProvided() {

        // ── Arrange ──────────────────────────────────────────────
        // "Arrange" = set up the conditions for the test
        // Tell Mockito: when findById(1L) is called,
        // return our mock activeEmployee wrapped in Optional
        when(employeeRepository.findById(1L))
                .thenReturn(Optional.of(activeEmployee));

        // ── Act ───────────────────────────────────────────────────
        // "Act" = call the method we are testing
        EmployeeResponseDTO result =
                employeeService.getEmployeeById(1L);

        // ── Assert ────────────────────────────────────────────────
        // "Assert" = verify the result is what we expected
        assertThat(result).isNotNull();
        assertThat(result.getFirstName()).isEqualTo("John");
        assertThat(result.getLastName()).isEqualTo("Doe");
        assertThat(result.getStatus()).isEqualTo(EmployeeStatus.ACTIVE);

        // Verify repository was actually called once with ID 1
        // This ensures our service didn't skip the DB call
        verify(employeeRepository, times(1)).findById(1L);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when ID does not exist")
    void shouldThrowExceptionWhenEmployeeNotFound() {

        // Arrange
        // Tell Mockito: when findById(999L) is called,
        // return empty Optional — simulating "not found"
        when(employeeRepository.findById(999L))
                .thenReturn(Optional.empty());

        // Tell MessageService to return a message for the key
        when(messageService.get(eq("error.employee.notfound"), any()))
                .thenReturn("Employee not found with id: 999");

        // Act & Assert — combined when testing exceptions
        // assertThatThrownBy runs the code and catches the exception
        assertThatThrownBy(() ->
                employeeService.getEmployeeById(999L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Employee not found with id: 999");

        verify(employeeRepository, times(1)).findById(999L);
    }

    // ════════════════════════════════════════════════════════════
// createEmployee Tests
// ════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should create employee successfully with valid data")
    void shouldCreateEmployeeSuccessfully() {

        // Arrange
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        // findLatestEmployeeCodeByYear returns empty
        // simulating no employees exist yet this year
        when(employeeRepository
                .findLatestEmployeeCodeByYear(anyString(), any()))
                .thenReturn(Collections.emptyList());

        // When save() is called, return our mock employee
        // We use any() because the exact Employee object
        // passed to save() is created inside the service
        when(employeeRepository.save(any(Employee.class)))
                .thenReturn(activeEmployee);

        // Act
        EmployeeResponseDTO result =
                employeeService.createEmployee(validRequest);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getFirstName()).isEqualTo("John");
        assertThat(result.getEmployeeCode()).isEqualTo("202600001");
        assertThat(result.getStatus()).isEqualTo(EmployeeStatus.ACTIVE);

        // Verify save was called exactly once
        verify(employeeRepository, times(1)).save(any(Employee.class));
    }

    @Test
    @DisplayName("Should throw exception when department not found")
    void shouldThrowExceptionWhenDepartmentNotFound() {

        // Arrange
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.empty());

        when(messageService.get(eq("error.department.notfound"), any()))
                .thenReturn("Department not found with id: 1");

        // Act & Assert
        assertThatThrownBy(() ->
                employeeService.createEmployee(validRequest))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Department not found with id: 1");

        // Verify save was NEVER called — we should not save
        // an employee when department doesn't exist
        verify(employeeRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw exception when department is inactive")
    void shouldThrowExceptionWhenDepartmentInactive() {

        // Arrange — return INACTIVE department
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(inactiveDepartment));

        when(messageService.get("error.employee.inactive.department"))
                .thenReturn("Cannot assign employee to an inactive department.");

        // Act & Assert
        assertThatThrownBy(() ->
                employeeService.createEmployee(validRequest))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Cannot assign employee to an inactive department.");

        verify(employeeRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw exception when employee is underage")
    void shouldThrowExceptionWhenEmployeeUnderage() {

        // Arrange — set DOB to make employee only 16 years old
        validRequest.setDateOfBirth(
                LocalDate.now().minusYears(16));

        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        when(messageService.get("error.employee.underage"))
                .thenReturn("Employee must be at least 18 years old.");

        // Act & Assert
        assertThatThrownBy(() ->
                employeeService.createEmployee(validRequest))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Employee must be at least 18 years old.");

        verify(employeeRepository, never()).save(any());
    }

    // ════════════════════════════════════════════════════════════
// archiveEmployee Tests
// ════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should archive employee successfully")
    void shouldArchiveEmployeeSuccessfully() {

        // Arrange
        when(employeeRepository.findById(1L))
                .thenReturn(Optional.of(activeEmployee));

        // When save() is called, return the same employee
        // but with INACTIVE status
        when(employeeRepository.save(any(Employee.class)))
                .thenAnswer(invocation -> {
                    // invocation.getArgument(0) gets the first argument
                    // passed to save() — the employee being saved
                    Employee emp = invocation.getArgument(0);
                    return emp; // return it as-is
                });

        // Act
        EmployeeResponseDTO result =
                employeeService.archiveEmployee(1L);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getStatus())
                .isEqualTo(EmployeeStatus.INACTIVE);

        verify(employeeRepository, times(1)).save(any());
    }

    @Test
    @DisplayName("Should throw exception when archiving already inactive employee")
    void shouldThrowExceptionWhenArchivingAlreadyInactiveEmployee() {

        // Arrange — return already INACTIVE employee
        when(employeeRepository.findById(2L))
                .thenReturn(Optional.of(inactiveEmployee));

        when(messageService.get("error.employee.already.inactive"))
                .thenReturn("Employee is already inactive.");

        // Act & Assert
        assertThatThrownBy(() ->
                employeeService.archiveEmployee(2L))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Employee is already inactive.");

        // Save should never be called
        verify(employeeRepository, never()).save(any());
    }

// ════════════════════════════════════════════════════════════
// restoreEmployee Tests
// ════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should restore employee successfully")
    void shouldRestoreEmployeeSuccessfully() {

        // Arrange — inactive employee with ACTIVE department
        when(employeeRepository.findById(2L))
                .thenReturn(Optional.of(inactiveEmployee));

        when(employeeRepository.save(any(Employee.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        EmployeeResponseDTO result =
                employeeService.restoreEmployee(2L);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getStatus())
                .isEqualTo(EmployeeStatus.ACTIVE);

        verify(employeeRepository, times(1)).save(any());
    }

    @Test
    @DisplayName("Should throw exception when restoring already active employee")
    void shouldThrowExceptionWhenRestoringAlreadyActiveEmployee() {

        // Arrange — return already ACTIVE employee
        when(employeeRepository.findById(1L))
                .thenReturn(Optional.of(activeEmployee));

        when(messageService.get("error.employee.already.active"))
                .thenReturn("Employee is already active.");

        // Act & Assert
        assertThatThrownBy(() ->
                employeeService.restoreEmployee(1L))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("Employee is already active.");

        verify(employeeRepository, never()).save(any());
    }

    @Test
    @DisplayName("Should throw exception when restoring employee with inactive department")
    void shouldThrowExceptionWhenRestoringWithInactiveDepartment() {

        // Arrange — inactive employee whose department is also inactive
        inactiveEmployee.setDepartment(inactiveDepartment);

        when(employeeRepository.findById(2L))
                .thenReturn(Optional.of(inactiveEmployee));

        when(messageService.get("error.department.inactive"))
                .thenReturn("Cannot restore employee. Department is inactive.");

        // Act & Assert
        assertThatThrownBy(() ->
                employeeService.restoreEmployee(2L))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Cannot restore employee. Department is inactive.");

        verify(employeeRepository, never()).save(any());
    }

    // ════════════════════════════════════════════════════════════
// generateEmployeeCode Tests
// ════════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should generate correct employee code for first employee of year")
    void shouldGenerateCorrectCodeForFirstEmployee() {

        // Arrange — no existing codes this year
        when(employeeRepository
                .findLatestEmployeeCodeByYear(anyString(), any()))
                .thenReturn(Collections.emptyList());

        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        // Capture what gets passed to save()
        // so we can inspect the generated code
        when(employeeRepository.save(any(Employee.class)))
                .thenAnswer(invocation -> {
                    Employee emp = invocation.getArgument(0);
                    // Set an ID so mapper doesn't fail
                    emp.setId(1L);
                    return emp;
                });

        // Act
        EmployeeResponseDTO result =
                employeeService.createEmployee(validRequest);

        // Assert — code should be current year + 00001
        String expectedYear =
                String.valueOf(LocalDate.now().getYear());
        assertThat(result.getEmployeeCode())
                .startsWith(expectedYear)
                .endsWith("00001")
                .hasSize(9); // 4 digit year + 5 digit number
    }

    @Test
    @DisplayName("Should increment employee code correctly")
    void shouldIncrementEmployeeCodeCorrectly() {

        // Arrange — simulate existing code 202600005
        String existingCode =
                LocalDate.now().getYear() + "00005";

        when(employeeRepository
                .findLatestEmployeeCodeByYear(anyString(), any()))
                .thenReturn(Collections.singletonList(existingCode));

        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        when(employeeRepository.save(any(Employee.class)))
                .thenAnswer(invocation -> {
                    Employee emp = invocation.getArgument(0);
                    emp.setId(2L);
                    return emp;
                });

        // Act
        employeeService.createEmployee(validRequest);

        // Assert — verify save was called with code ending in 00006
        verify(employeeRepository).save(argThat(emp ->
                emp.getEmployeeCode().endsWith("00006")));
    }
}

