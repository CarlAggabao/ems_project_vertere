package com.carl.onlineems.entity;

import com.carl.onlineems.entity.abs.Person;
import com.carl.onlineems.enums.EmployeeStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "employees")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Employee extends Person {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_code", unique = true, updatable = false)
    private String employeeCode;

//    @Column(name = "first_name",nullable = false)
//    private String firstName;
//
//    @Column(name = "middle_name")
//    private String middleName;
//
//    @Column(name = "last_name",nullable = false)
//    private String lastName;
//
//    @Column(name = "birth_date", nullable = false)
//    private LocalDate dateOfBirth;

    @ManyToOne
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @Column(nullable = false)
    private BigDecimal salary;

    @Enumerated(EnumType.STRING)
    @Column(name = "employee_status", nullable = false)
    @Builder.Default
    private EmployeeStatus status = EmployeeStatus.ACTIVE;

    @Override
    public String getDisplayName() {
        return getMiddleName() != null
                ? getFirstName() + " " + getMiddleName() + " " + getLastName()
                : getFirstName() + " " + getLastName();
    }
}
