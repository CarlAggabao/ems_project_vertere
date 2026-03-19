/* ============================================================
   EMS — Employee Page JavaScript
   employee.js
   Handles: List, Search, Filter, Pagination,
            Create, Edit, Archive, Restore
   ============================================================ */

/* ============================================================
   State Variables
   ============================================================ */
let currentEmpId    = null; // null = create mode, number = edit mode
let pendingArchiveId = null;
let pendingRestoreId = null;

// Pagination state — tracks current page
let currentPage  = 0;

const employeeMap = new Map();

/* ============================================================
   On Page Load
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    requireAuth();
    displayNavUsername();
    setMaxDobDate();

    // Load departments into dropdowns first
    // We need departments before rendering employees
    // so the filter dropdown is populated
    loadDepartments().then(() => {
        // Then fetch employees once departments are ready
        fetchEmployees();
    });

    // Debounced search — fires 300ms after user stops typing
    const debouncedFetch = debounce(() => {
        currentPage = 0; // reset to page 1 on new search
        fetchEmployees();
    }, CONFIG.DEBOUNCE_DELAY);

    document.getElementById('searchInput')
        .addEventListener('input', debouncedFetch);

    // Dropdowns reset to page 0 and refetch immediately
    document.getElementById('deptFilter')
        .addEventListener('change', () => {
            currentPage = 0;
            fetchEmployees();
        });

    document.getElementById('statusFilter')
        .addEventListener('change', () => {
            currentPage = 0;
            fetchEmployees();
        });
});

/* ============================================================
   Load Departments Into Dropdowns
   Populates both the filter dropdown and the form select
   ============================================================ */
async function loadDepartments() {
    try {
        // Fetch ACTIVE departments only for the filter and form
        // No point showing inactive depts in these dropdowns
//        const response = await fetch(
//            `${BASE_URL}/api/departments?status=ACTIVE`, {
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.departments}?status=ACTIVE`, { // ← updated
                headers: authHeaders()
            });

        if (handle403(response)) return;

        const departments = await response.json();

        // Populate filter dropdown (search bar)
        const deptFilter = document.getElementById('deptFilter');
        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            deptFilter.appendChild(option);
        });

        // Populate form select (create/edit modal)
        const deptSelect = document.getElementById('deptSelect');
        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            deptSelect.appendChild(option);
        });

    } catch (error) {
        console.error('Failed to load departments:', error);
    }
}

/* ============================================================
   Fetch & Render Employees
   ============================================================ */
async function fetchEmployees() {
    const keyword = document.getElementById('searchInput').value.trim();
    const deptId  = document.getElementById('deptFilter').value;
    const status  = document.getElementById('statusFilter').value;

    // Build query with pagination + filters
    const query = buildQuery({
        keyword,
        deptId,
        status,
        page: currentPage,
        size: CONFIG.PAGE_SIZE
    });

    try {
//        const response = await fetch(
//            `${BASE_URL}/api/employees${query}`, {
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.employees}${query}`, { // ← updated
                headers: authHeaders()
            });

        if (handle403(response)) return;

        // Response is a Page object — not a plain array!
        // It contains content array + pagination metadata
        const pageData = await response.json();

        renderTable(pageData.content);
        renderPagination(pageData);

    } catch (error) {
        console.error('Failed to fetch employees:', error);
        showTableError('Unable to load employees. Please try again.');
    }
}

/* ============================================================
   Render Table
   ============================================================ */
function renderTable(employees) {
    const tbody = document.getElementById('employeeTableBody');

    if (employees.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted"
                    style="padding: 2rem;">
                    No employees found.
                </td>
            </tr>`;
        return;
    }

    // Store each employee in the map by ID
    // This avoids embedding raw data in HTML attributes
    employees.forEach(emp => employeeMap.set(emp.id, emp));

    tbody.innerHTML = employees.map(emp => `
        <tr>
            <td class="text-mono text-sm">${emp.employeeCode}</td>
            <td>
                <div>${emp.firstName} ${emp.lastName}</div>
                ${emp.middleName
                    ? `<div class="text-xs text-muted">${emp.middleName}</div>`
                    : ''}
            </td>
            <td>${emp.department.name}</td>
            <td class="text-mono text-sm">${formatCurrency(emp.salary)}</td>
            <td>
                <span class="badge ${emp.status === 'ACTIVE'
                    ? 'badge-active'
                    : 'badge-inactive'}">
                    ${emp.status}
                </span>
            </td>
            <td>
                <div class="flex gap-sm">
                    <!-- Pass ID only — no raw data in HTML! -->
                    <button class="btn btn-secondary btn-sm"
                        onclick="openFormModal(${emp.id})">
                        Edit
                    </button>
                    ${emp.status === 'ACTIVE'
                        ? `<button class="btn btn-danger btn-sm"
                                onclick="openArchiveModal(${emp.id})">
                                Archive
                           </button>`
                        : `<button class="btn btn-success btn-sm"
                                onclick="openRestoreModal(${emp.id})">
                                Restore
                           </button>`
                    }
                </div>
            </td>
        </tr>
    `).join('');
}

/* ============================================================
   Render Pagination
   Builds page number buttons dynamically based on totalPages
   ============================================================ */
function renderPagination(pageData) {
    const pagination = document.getElementById('pagination');
    const info       = document.getElementById('paginationInfo');
    const controls   = document.getElementById('paginationControls');

    // Hide pagination if only one page
    if (pageData.totalPages <= 1) {
        pagination.style.display = 'none';
        return;
    }

    pagination.style.display = 'flex';

    // Info text e.g. "Showing 1-10 of 45 employees"
    const start = currentPage * CONFIG.PAGE_SIZE + 1;
    const end   = Math.min(start + CONFIG.PAGE_SIZE - 1, pageData.totalElements);
    info.textContent =
        `Showing ${start}–${end} of ${pageData.totalElements} employees`;

    // Build page buttons
    let buttonsHTML = '';

    // Previous button
    buttonsHTML += `
        <button class="page-btn"
            onclick="goToPage(${currentPage - 1})"
            ${currentPage === 0 ? 'disabled' : ''}>
            ←
        </button>`;

    // Page number buttons
    // Shows max 5 page buttons centered around current page
    const totalPages = pageData.totalPages;
    let startPage    = Math.max(0, currentPage - 2);
    let endPage      = Math.min(totalPages - 1, startPage + 4);

    // Adjust startPage if near the end
    if (endPage - startPage < 4) {
        startPage = Math.max(0, endPage - 4);
    }

    for (let i = startPage; i <= endPage; i++) {
        buttonsHTML += `
            <button class="page-btn ${i === currentPage ? 'active' : ''}"
                onclick="goToPage(${i})">
                ${i + 1}
            </button>`;
    }

    // Next button
    buttonsHTML += `
        <button class="page-btn"
            onclick="goToPage(${currentPage + 1})"
            ${currentPage >= totalPages - 1 ? 'disabled' : ''}>
            →
        </button>`;

    controls.innerHTML = buttonsHTML;
}

/** Navigate to a specific page */
function goToPage(page) {
    currentPage = page;
    fetchEmployees();
    // Scroll to top of table smoothly
    document.querySelector('.table-wrapper')
        .scrollIntoView({ behavior: 'smooth' });
}

/* ============================================================
   Create / Edit Modal
   ============================================================ */
//function openFormModal(emp) {
//    clearFormErrors();
//    hideFormAlert();
//
//    if (emp) {
//        // Edit mode — pre-fill all fields
//        document.getElementById('formModalTitle').textContent
//            = 'Edit Employee';
//        document.getElementById('firstNameInput').value  = emp.firstName;
//        document.getElementById('lastNameInput').value   = emp.lastName;
//        document.getElementById('middleNameInput').value = emp.middleName || '';
//        document.getElementById('dobInput').value        = emp.dateOfBirth;
//        document.getElementById('salaryInput').value     = emp.salary;
//        document.getElementById('deptSelect').value      = emp.department.id;
//        document.getElementById('formSubmitBtn').textContent = 'Save Changes';
//        currentEmpId = emp.id;
//    } else {
//        // Create mode — reset all fields
//        document.getElementById('formModalTitle').textContent
//            = 'New Employee';
//        document.getElementById('firstNameInput').value  = '';
//        document.getElementById('lastNameInput').value   = '';
//        document.getElementById('middleNameInput').value = '';
//        document.getElementById('dobInput').value        = '';
//        document.getElementById('salaryInput').value     = '';
//        document.getElementById('deptSelect').value      = '';
//        document.getElementById('formSubmitBtn').textContent = 'Create';
//        currentEmpId = null;
//    }
//
//    document.getElementById('formModal').classList.add('visible');
//    setTimeout(() =>
//        document.getElementById('firstNameInput').focus(), 100);
//
//    document.getElementById('formModal').classList.add('visible');
//
//        // Watch all required fields
//        // Middle name excluded — it's optional
//        setTimeout(() => {
//            watchFields('formSubmitBtn', [
//                'firstNameInput',
//                'lastNameInput',
//                'dobInput',
//                'salaryInput',
//                'deptSelect'
//            ]);
//        }, 50);
//
//        setTimeout(() =>
//            document.getElementById('firstNameInput').focus(), 100);
//}

function openFormModal(empId) {
    clearFormErrors();
    hideFormAlert();

    if (empId) {
        // Retrieve employee from map using ID
        const emp = employeeMap.get(empId);

        document.getElementById('formModalTitle').textContent
            = 'Edit Employee';
        document.getElementById('firstNameInput').value  = emp.firstName;
        document.getElementById('lastNameInput').value   = emp.lastName;
        document.getElementById('middleNameInput').value = emp.middleName || '';
        document.getElementById('dobInput').value        = emp.dateOfBirth;
        document.getElementById('salaryInput').value     = emp.salary;
        document.getElementById('deptSelect').value      = emp.department.id;
        document.getElementById('formSubmitBtn').textContent = 'Save Changes';
        currentEmpId = empId;
    } else {
        // Create mode
        document.getElementById('formModalTitle').textContent
            = 'New Employee';
        document.getElementById('firstNameInput').value  = '';
        document.getElementById('lastNameInput').value   = '';
        document.getElementById('middleNameInput').value = '';
        document.getElementById('dobInput').value        = '';
        document.getElementById('salaryInput').value     = '';
        document.getElementById('deptSelect').value      = '';
        document.getElementById('formSubmitBtn').textContent = 'Create';
        currentEmpId = null;
    }
        setTimeout(() =>
            document.getElementById('firstNameInput').focus(), 100);

        document.getElementById('formModal').classList.add('visible');

            // Watch all required fields
            // Middle name excluded — it's optional
            setTimeout(() => {
                watchFields('formSubmitBtn', [
                    'firstNameInput',
                    'lastNameInput',
                    'dobInput',
                    'salaryInput',
                    'deptSelect'
                ]);
            }, 50);

            setTimeout(() =>
                document.getElementById('firstNameInput').focus(), 100);
}

function closeFormModal() {
    document.getElementById('formModal').classList.remove('visible');
    currentEmpId = null;
}

function validateForm() {
    let valid = true;

    const firstName = document.getElementById('firstNameInput').value.trim();
    const lastName  = document.getElementById('lastNameInput').value.trim();
    const middleName = document.getElementById('middleNameInput').value.trim();
    const dob       = document.getElementById('dobInput').value;
    const salary    = document.getElementById('salaryInput').value;
    const deptId    = document.getElementById('deptSelect').value;

    const nameRegex = /^[a-zA-ZÀ-ÿ\s\-']+$/;

    // First name — required, min 2 chars
    if (!firstName) {
        showFieldError('firstNameInput', 'firstNameHint',
            'First name is required.');
        valid = false;
    } else if (firstName.length < 2) {
        showFieldError('firstNameInput', 'firstNameHint',
            'First name must be at least 2 characters.');
        valid = false;
    } else if (!nameRegex.test(firstName)) {
        showFieldError('firstNameInput', 'firstNameHint',
             'First name must contain letters only.');
         valid = false;
    } else {
        clearFieldError('firstNameInput', 'firstNameHint');
    }

    // Last name — required, min 2 chars
    if (!lastName) {
        showFieldError('lastNameInput', 'lastNameHint',
            'Last name is required.');
        valid = false;
    } else if (lastName.length < 2) {
        showFieldError('lastNameInput', 'lastNameHint',
            'Last name must be at least 2 characters.');
        valid = false;
    } else if (!nameRegex.test(lastName)) {
        showFieldError('lastNameInput', 'lastNameHint',
            'Last name must contain letters only.');
        valid = false;
    } else {
        clearFieldError('lastNameInput', 'lastNameHint');
    }

    if (middleName && middleName.length < 2) {
        showFieldError('middleNameInput', 'middleNameHint',
            'Middle name must be at least 2 characters.');
        valid = false;
    } else if (middleName && !nameRegex.test(middleName)) {
        showFieldError('middleNameInput', 'middleNameHint',
            'Middle name must contain letters only.');
        valid = false;
    } else {
        clearFieldError('middleNameInput', 'middleNameHint');
    }

    // Date of birth — required
    if (!dob) {
        showFieldError('dobInput', 'dobHint',
            'Date of birth is required.');
        valid = false;
    } else {
        clearFieldError('dobInput', 'dobHint');
    }

    // Salary — required, must be positive number
    if (!salary) {
        showFieldError('salaryInput', 'salaryHint',
            'Salary is required.');
        valid = false;
    } else if (parseFloat(salary) < CONFIG.MIN_SALARY) {
        showFieldError('salaryInput', 'salaryHint',
            'Salary must be at least ₱6500.00.');
        valid = false;
    } else if (parseFloat(salary) > CONFIG.MAX_SALARY) {
        showFieldError('salaryInput', 'salaryHint',
            'Salary cannot exceed ₱9,999,999.99.');
        valid = false;
    } else {
        clearFieldError('salaryInput', 'salaryHint');
    }

    // Department — required
    if (!deptId) {
        showFieldError('deptSelect', 'deptHint',
            'Please select a department.');
        valid = false;
    } else {
        clearFieldError('deptSelect', 'deptHint');
    }

    return valid;
}

/**
 * Show a specific error message on a field
 * More flexible than setInvalid() from utils.js
 * since we can pass a custom message
 */
function showFieldError(inputId, hintId, message) {
    const input = document.getElementById(inputId);
    const hint  = document.getElementById(hintId);
    if (input) input.classList.add('invalid');
    if (hint) {
        hint.textContent = message; // ← dynamic message!
        hint.classList.add('visible');
    }
}

function clearFormErrors() {
    ['firstNameInput', 'lastNameInput', 'dobInput',
     'salaryInput', 'deptSelect'].forEach(id => {
        document.getElementById(id).classList.remove('invalid');
    });
    ['firstNameHint', 'lastNameHint', 'dobHint',
     'salaryHint', 'deptHint'].forEach(id => {
        document.getElementById(id).classList.remove('visible');
    });
}

async function handleFormSubmit() {
    if (!validateForm()) return;

    const payload = {
        firstName:    document.getElementById('firstNameInput').value.trim(),
        lastName:     document.getElementById('lastNameInput').value.trim(),
        middleName:   document.getElementById('middleNameInput').value.trim()
                        || null,
        dateOfBirth:  document.getElementById('dobInput').value,
        salary:       parseFloat(document.getElementById('salaryInput').value),
        departmentId: parseInt(document.getElementById('deptSelect').value)
    };

    const btn = document.getElementById('formSubmitBtn');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Saving...';

    try {
        const isEdit = currentEmpId !== null;
//        const url    = isEdit
//            ? `${BASE_URL}/api/employees/${currentEmpId}`
//            : `${BASE_URL}/api/employees`;

        const url = isEdit
                ? `${API.employees}/${currentEmpId}` // ← updated
                : API.employees;
        const method = isEdit ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: authHeaders(),
            body: JSON.stringify(payload)
        });

        if (handle403(response)) return;

        const data = await response.json();

        if (response.ok) {
            closeFormModal();
            showPageAlert(
                isEdit
                    ? `Employee updated successfully.`
                    : `Employee ${data.employeeCode} created successfully.`,
                'success'
            );
            fetchEmployees();
        } else {
            showFormAlert(data.message || 'Something went wrong.', 'error');
        }

    } catch (error) {
        showFormAlert('Unable to connect to server.', 'error');
        console.error('Form submit error:', error);
    } finally {
        btn.disabled = false;
        btn.textContent = originalText;
    }
}

/* ============================================================
   Archive Modal
   ============================================================ */
function openArchiveModal(id) {
    // Retrieve name from map — safe for any special characters
    const emp = employeeMap.get(id);
    pendingArchiveId = id;
    document.getElementById('archiveEmpName').textContent
        = `${emp.firstName} ${emp.lastName}`;
    document.getElementById('archiveModal').classList.add('visible');
}

function closeArchiveModal() {
    document.getElementById('archiveModal').classList.remove('visible');
    pendingArchiveId = null;
}

async function confirmArchive() {
    if (!pendingArchiveId) return;

    const btn = document.getElementById('archiveConfirmBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Archiving...';

    try {
//        const response = await fetch(
//            `${BASE_URL}/api/employees/${pendingArchiveId}/archive`, {
//            method: 'PUT',
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.employees}/${pendingArchiveId}/archive`, { // ← updated
                method: 'PUT',
                headers: authHeaders()
            });

        if (handle403(response)) return;

        const data = await response.json();

        if (response.ok) {
            closeArchiveModal();
            showPageAlert('Employee archived successfully.', 'success');
            fetchEmployees();
        } else {
            closeArchiveModal();
            showPageAlert(data.message || 'Failed to archive.', 'error');
        }

    } catch (error) {
        showPageAlert('Unable to connect to server.', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Archive';
    }
}

/* ============================================================
   Restore Modal
   ============================================================ */
function openRestoreModal(id) {
    const emp = employeeMap.get(id);
    pendingRestoreId = id;
    document.getElementById('restoreEmpName').textContent
        = `${emp.firstName} ${emp.lastName}`;
    document.getElementById('restoreModal').classList.add('visible');
}

function closeRestoreModal() {
    document.getElementById('restoreModal').classList.remove('visible');
    pendingRestoreId = null;
}

async function confirmRestore() {
    if (!pendingRestoreId) return;

    const btn = document.getElementById('restoreConfirmBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Restoring...';

    try {
//        const response = await fetch(
//            `${BASE_URL}/api/employees/${pendingRestoreId}/restore`, {
//            method: 'PUT',
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.employees}/${pendingRestoreId}/restore`, { // ← updated
                method: 'PUT',
                headers: authHeaders()
            });

        if (handle403(response)) return;

        const data = await response.json();

        if (response.ok) {
            closeRestoreModal();
            showPageAlert('Employee restored successfully.', 'success');
            fetchEmployees();
        } else {
            closeRestoreModal();
            showPageAlert(data.message || 'Failed to restore.', 'error');
        }

    } catch (error) {
        showPageAlert('Unable to connect to server.', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Restore';
    }
}

/* ============================================================
   Alert Helpers
   ============================================================ */
function showPageAlert(message, type) {
    const alert = document.getElementById('alert');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
    setTimeout(() => { alert.className = 'alert'; }, CONFIG.ALERT_TIMEOUT);
}

function showFormAlert(message, type) {
    const alert = document.getElementById('formAlert');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
}

function hideFormAlert() {
    document.getElementById('formAlert').className = 'alert';
}

function showTableError(message) {
    document.getElementById('employeeTableBody').innerHTML = `
        <tr>
            <td colspan="6" class="text-center"
                style="padding: 2rem; color: var(--error);">
                ${message}
            </td>
        </tr>`;
}

/* ============================================================
   Close Modals On Overlay Click & Escape Key
   ============================================================ */
document.addEventListener('click', (e) => {
    if (e.target.id === 'formModal')    closeFormModal();
    if (e.target.id === 'archiveModal') closeArchiveModal();
    if (e.target.id === 'restoreModal') closeRestoreModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeFormModal();
    closeArchiveModal();
    closeRestoreModal();
});

/**
 * Sets the max allowed date on the DOB input
 * to exactly 18 years ago from today
 */
function setMaxDobDate() {
    const today = new Date();

    // Subtract 18 years
    today.setFullYear(today.getFullYear() - CONFIG.MIN_AGE);

    // Format as YYYY-MM-DD (required by date input)
    const maxDate = today.toISOString().split('T')[0];
    document.getElementById('dobInput').setAttribute('max', maxDate);
}