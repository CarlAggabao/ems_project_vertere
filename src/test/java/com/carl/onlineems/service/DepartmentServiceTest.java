package com.carl.onlineems.service;

import com.carl.onlineems.dto.request.DepartmentRequestDTO;
import com.carl.onlineems.dto.response.DepartmentResponseDTO;
import com.carl.onlineems.entity.Department;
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

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DepartmentServiceTest {

    // ── Mocks ────────────────────────────────────────────────
    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private EmployeeRepository employeeRepository;

    @Mock
    private MessageService messageService;

    // ── System Under Test ────────────────────────────────────
    @InjectMocks
    private DepartmentService departmentService;

    // ── Test Data ────────────────────────────────────────────
    private Department activeDepartment;
    private Department inactiveDepartment;
    private DepartmentRequestDTO validRequest;
    private DepartmentRequestDTO updatedRequest;

    @BeforeEach
    void setUp() {

        // Active department
        activeDepartment = new Department();
        activeDepartment.setId(1L);
        activeDepartment.setName("Engineering");
        activeDepartment.setStatus(DepartmentStatus.ACTIVE);

        // Inactive department
        inactiveDepartment = new Department();
        inactiveDepartment.setId(2L);
        inactiveDepartment.setName("Old Department");
        inactiveDepartment.setStatus(DepartmentStatus.INACTIVE);

        // Valid create request
        validRequest = new DepartmentRequestDTO();
        validRequest.setName("Engineering");

        // Valid update request
        updatedRequest = new DepartmentRequestDTO();
        updatedRequest.setName("Software Engineering");
    }

    // ════════════════════════════════════════════════════════
    // getAllDepartments Tests
    // ════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should return all departments when no filters provided")
    void shouldReturnAllDepartmentsWhenNoFiltersProvided() {

        // Arrange
        // When no filters — service calls findAll()
        when(departmentRepository.findAll())
                .thenReturn(List.of(activeDepartment,
                        inactiveDepartment));

        // Act
        List<DepartmentResponseDTO> result =
                departmentService.getAllDepartments(null, null);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result).hasSize(2);

        // Verify findAll was called — not searchDepartments
        verify(departmentRepository, times(1)).findAll();
        verify(departmentRepository, never())
                .searchDepartments(any(), any());
    }

    @Test
    @DisplayName("Should use search query when filters are provided")
    void shouldUseSearchQueryWhenFiltersProvided() {

        // Arrange
        // When filters present — service calls searchDepartments()
        when(departmentRepository.searchDepartments(
                eq("eng"), eq(DepartmentStatus.ACTIVE)))
                .thenReturn(List.of(activeDepartment));

        // Act
        List<DepartmentResponseDTO> result =
                departmentService.getAllDepartments(
                        "eng", DepartmentStatus.ACTIVE);

        // Assert
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getName())
                .isEqualTo("Engineering");

        // Verify searchDepartments was called — not findAll
        verify(departmentRepository, times(1))
                .searchDepartments("eng", DepartmentStatus.ACTIVE);
        verify(departmentRepository, never()).findAll();
    }

    @Test
    @DisplayName("Should return empty list when no departments match")
    void shouldReturnEmptyListWhenNoDepartmentsMatch() {

        // Arrange
        when(departmentRepository.searchDepartments(
                eq("xyz"), any()))
                .thenReturn(List.of());

        // Act
        List<DepartmentResponseDTO> result =
                departmentService.getAllDepartments("xyz", null);

        // Assert
        // Empty list — not null! Important distinction
        // Returning null would crash the frontend
        assertThat(result).isNotNull();
        assertThat(result).isEmpty();
    }

    // ════════════════════════════════════════════════════════
    // createDepartment Tests
    // ════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should create department successfully")
    void shouldCreateDepartmentSuccessfully() {

        // Arrange
        // No existing department with this name
        when(departmentRepository.findByName("Engineering"))
                .thenReturn(Optional.empty());

        when(departmentRepository.save(any(Department.class)))
                .thenReturn(activeDepartment);

        // Act
        DepartmentResponseDTO result =
                departmentService.createDepartment(validRequest);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getName()).isEqualTo("Engineering");
        assertThat(result.getStatus())
                .isEqualTo(DepartmentStatus.ACTIVE);

        verify(departmentRepository, times(1))
                .save(any(Department.class));
    }

    @Test
    @DisplayName("Should throw exception when department name already exists")
    void shouldThrowExceptionWhenDepartmentNameDuplicate() {

        // Arrange
        // Department with this name already exists
        when(departmentRepository.findByName("Engineering"))
                .thenReturn(Optional.of(activeDepartment));

        when(messageService.get(
                eq("error.department.duplicate"), any()))
                .thenReturn("Department: Engineering already exists.");

        // Act & Assert
        assertThatThrownBy(() ->
                departmentService.createDepartment(validRequest))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Department: Engineering already exists.");

        // Save should never be called on duplicate
        verify(departmentRepository, never())
                .save(any(Department.class));
    }

    // ════════════════════════════════════════════════════════
    // updateDepartment Tests
    // ════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should update department successfully")
    void shouldUpdateDepartmentSuccessfully() {

        // Arrange
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        // No conflict — name doesn't exist on another department
        when(departmentRepository.findByName("Software Engineering"))
                .thenReturn(Optional.empty());

        // Return updated department after save
        Department updatedDept = new Department();
        updatedDept.setId(1L);
        updatedDept.setName("Software Engineering");
        updatedDept.setStatus(DepartmentStatus.ACTIVE);

        when(departmentRepository.save(any(Department.class)))
                .thenReturn(updatedDept);

        // Act
        DepartmentResponseDTO result =
                departmentService.updateDepartment(1L, updatedRequest);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getName())
                .isEqualTo("Software Engineering");

        verify(departmentRepository, times(1))
                .save(any(Department.class));
    }

    @Test
    @DisplayName("Should throw exception when updating non-existent department")
    void shouldThrowExceptionWhenUpdatingNonExistentDepartment() {

        // Arrange
        when(departmentRepository.findById(999L))
                .thenReturn(Optional.empty());

        when(messageService.get(
                eq("error.department.notfound"), any()))
                .thenReturn("Department not found with id: 999");

        // Act & Assert
        assertThatThrownBy(() ->
                departmentService.updateDepartment(999L, updatedRequest))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining(
                        "Department not found with id: 999");

        verify(departmentRepository, never())
                .save(any(Department.class));
    }

    @Test
    @DisplayName("Should throw exception when updating to a name that belongs to another department")
    void shouldThrowExceptionWhenNameBelongsToAnotherDepartment() {

        // Arrange
        // We are editing dept ID 1
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        // But the new name already belongs to dept ID 2
        // This is a conflict — different department, same name
        Department conflictingDept = new Department();
        conflictingDept.setId(2L); // ← different ID!
        conflictingDept.setName("Software Engineering");
        conflictingDept.setStatus(DepartmentStatus.ACTIVE);

        when(departmentRepository
                .findByName("Software Engineering"))
                .thenReturn(Optional.of(conflictingDept));

        when(messageService.get(
                eq("error.department.duplicate"), any()))
                .thenReturn(
                        "Department: Software Engineering already exists.");

        // Act & Assert
        assertThatThrownBy(() ->
                departmentService.updateDepartment(1L, updatedRequest))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Department: Software Engineering already exists.");

        verify(departmentRepository, never())
                .save(any(Department.class));
    }

    @Test
    @DisplayName("Should allow updating department with its own name")
    void shouldAllowUpdatingDepartmentWithOwnName() {

        // Arrange
        // This tests that editing a dept without changing
        // the name doesn't trigger a false duplicate error
        // e.g. editing Engineering → still Engineering
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        // findByName returns the SAME department (same ID)
        // This should NOT be treated as a duplicate
        when(departmentRepository.findByName("Engineering"))
                .thenReturn(Optional.of(activeDepartment));

        when(departmentRepository.save(any(Department.class)))
                .thenReturn(activeDepartment);

        DepartmentRequestDTO sameNameRequest =
                new DepartmentRequestDTO();
        sameNameRequest.setName("Engineering");

        // Act & Assert — should NOT throw
        assertThatNoException().isThrownBy(() ->
                departmentService.updateDepartment(
                        1L, sameNameRequest));

        verify(departmentRepository, times(1))
                .save(any(Department.class));
    }

    // ════════════════════════════════════════════════════════
    // archiveDepartment Tests
    // ════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should archive department successfully")
    void shouldArchiveDepartmentSuccessfully() {

        // Arrange
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        // No active employees in this department
        when(employeeRepository.existsByDepartmentIdAndStatus(
                1L, EmployeeStatus.ACTIVE))
                .thenReturn(false);

        when(departmentRepository.save(any(Department.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));

        // Act
        DepartmentResponseDTO result =
                departmentService.archiveDepartment(1L);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getStatus())
                .isEqualTo(DepartmentStatus.INACTIVE);

        verify(departmentRepository, times(1))
                .save(any(Department.class));
    }

    @Test
    @DisplayName("Should throw exception when archiving department with active employees")
    void shouldThrowExceptionWhenArchivingWithActiveEmployees() {

        // Arrange
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        // Department HAS active employees
        when(employeeRepository.existsByDepartmentIdAndStatus(
                1L, EmployeeStatus.ACTIVE))
                .thenReturn(true);

        when(messageService.get("error.department.has.employees"))
                .thenReturn("Cannot archive department with " +
                        "active employees.");

        // Act & Assert
        assertThatThrownBy(() ->
                departmentService.archiveDepartment(1L))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Cannot archive department with active employees.");

        verify(departmentRepository, never())
                .save(any(Department.class));
    }

    @Test
    @DisplayName("Should throw exception when archiving already inactive department")
    void shouldThrowExceptionWhenArchivingAlreadyInactive() {

        // Arrange
        when(departmentRepository.findById(2L))
                .thenReturn(Optional.of(inactiveDepartment));

        when(messageService.get(
                "error.department.already.inactive"))
                .thenReturn("Department is already inactive.");

        // Act & Assert
        assertThatThrownBy(() ->
                departmentService.archiveDepartment(2L))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Department is already inactive.");

        verify(departmentRepository, never())
                .save(any(Department.class));
    }

    // ════════════════════════════════════════════════════════
    // restoreDepartment Tests
    // ════════════════════════════════════════════════════════

    @Test
    @DisplayName("Should restore department successfully")
    void shouldRestoreDepartmentSuccessfully() {

        // Arrange
        when(departmentRepository.findById(2L))
                .thenReturn(Optional.of(inactiveDepartment));

        when(departmentRepository.save(any(Department.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));

        // Act
        DepartmentResponseDTO result =
                departmentService.restoreDepartment(2L);

        // Assert
        assertThat(result).isNotNull();
        assertThat(result.getStatus())
                .isEqualTo(DepartmentStatus.ACTIVE);

        verify(departmentRepository, times(1))
                .save(any(Department.class));
    }

    @Test
    @DisplayName("Should throw exception when restoring already active department")
    void shouldThrowExceptionWhenRestoringAlreadyActive() {

        // Arrange
        when(departmentRepository.findById(1L))
                .thenReturn(Optional.of(activeDepartment));

        when(messageService.get(
                "error.department.already.active"))
                .thenReturn("Department is already active.");

        // Act & Assert
        assertThatThrownBy(() ->
                departmentService.restoreDepartment(1L))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining(
                        "Department is already active.");

        verify(departmentRepository, never())
                .save(any(Department.class));
    }
}