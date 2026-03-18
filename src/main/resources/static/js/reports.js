/* ============================================================
   EMS — Reports Page JavaScript
   reports.js
   Handles: Tab switching, By Department report,
            By Age report, PDF export via window.print()
   ============================================================ */

/* ============================================================
   State
   ============================================================ */

// Tracks which tab is currently active
// 'dept' or 'age'
let activeTab = 'dept';

/* ============================================================
   On Page Load
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    requireAuth();
    displayNavUsername();

    // Load departments into the dept select dropdown
    loadDepartments();

    // Load age report immediately since it needs no filter
    fetchByAge();
});

/* ============================================================
   Tab Switching
   Hides the inactive panel and shows the active one
   Updates button styles to reflect current tab
   ============================================================ */
function switchTab(tab) {
    activeTab = tab;

    // Update tab button styles
    document.getElementById('tabDept')
        .classList.toggle('active', tab === 'dept');
    document.getElementById('tabAge')
        .classList.toggle('active', tab === 'age');

    // Show/hide panels
    document.getElementById('panelDept').style.display
        = tab === 'dept' ? 'block' : 'none';
    document.getElementById('panelAge').style.display
        = tab === 'age' ? 'block' : 'none';
}

/* ============================================================
   Load Departments Into Select Dropdown
   ============================================================ */
async function loadDepartments() {
    try {
        const response = await fetch(
            `${BASE_URL}/api/departments?status=ACTIVE`, {
            headers: authHeaders()
        });

        if (handle403(response)) return;

        const departments = await response.json();
        const select = document.getElementById('deptSelect');

        departments.forEach(dept => {
            const option = document.createElement('option');
            option.value = dept.id;
            option.textContent = dept.name;
            select.appendChild(option);
        });

    } catch (error) {
        console.error('Failed to load departments:', error);
    }
}

/* ============================================================
   Report 1 — By Department
   Fetches when user selects a department from the dropdown
   ============================================================ */
async function fetchByDepartment() {
    const deptId   = document.getElementById('deptSelect').value;
    const deptName = document.getElementById('deptSelect')
        .options[document.getElementById('deptSelect').selectedIndex].text;

    // If no department selected, hide table and show empty state
    if (!deptId) {
        document.getElementById('deptTableWrapper').style.display  = 'none';
        document.getElementById('deptReportHeader').style.display  = 'none';
        document.getElementById('deptEmptyState').style.display    = 'block';
        return;
    }

    try {
        const response = await fetch(
            `${BASE_URL}/api/reports/employees-by-department?deptId=${deptId}`,
            { headers: authHeaders() }
        );

        if (handle403(response)) return;

        const employees = await response.json();

        // Update report header with department name and count
        document.getElementById('deptReportTitle').textContent
            = `${deptName} Department`;
        document.getElementById('deptReportMeta').textContent
            = `${employees.length} active employee${employees.length !== 1
                ? 's' : ''} found`;

        // Show header and table, hide empty state
        document.getElementById('deptReportHeader').style.display = 'block';
        document.getElementById('deptTableWrapper').style.display = 'block';
        document.getElementById('deptEmptyState').style.display   = 'none';

        // Render table rows
        renderDeptTable(employees);

    } catch (error) {
        console.error('Failed to fetch department report:', error);
        showAlert('Unable to load report. Please try again.', 'error');
    }
}

function renderDeptTable(employees) {
    const tbody = document.getElementById('deptTableBody');

    if (employees.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted"
                    style="padding: 2rem;">
                    No active employees in this department.
                </td>
            </tr>`;
        return;
    }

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
            <td class="text-mono text-sm">${formatDate(emp.dateOfBirth)}</td>
            <td class="text-mono text-sm">${formatCurrency(emp.salary)}</td>
            <td>
                <span class="badge ${emp.status === 'ACTIVE'
                    ? 'badge-active' : 'badge-inactive'}">
                    ${emp.status}
                </span>
            </td>
        </tr>
    `).join('');
}

/* ============================================================
   Report 2 — By Age
   Fetches when page loads and when sort order changes
   ============================================================ */
async function fetchByAge() {
    const sort = document.getElementById('sortSelect').value;

    try {
        const response = await fetch(
            `${BASE_URL}/api/reports/employees-by-age?sort=${sort}`, {
            headers: authHeaders()
        });

        if (handle403(response)) return;

        const employees = await response.json();

        // Update meta info
        document.getElementById('ageReportMeta').textContent
            = `${employees.length} active employee${employees.length !== 1
                ? 's' : ''} — ${sort === 'asc'
                    ? 'oldest first' : 'youngest first'}`;

        renderAgeTable(employees);

    } catch (error) {
        console.error('Failed to fetch age report:', error);
        showAlert('Unable to load report. Please try again.', 'error');
    }
}

function renderAgeTable(employees) {
    const tbody = document.getElementById('ageTableBody');

    if (employees.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted"
                    style="padding: 2rem;">
                    No active employees found.
                </td>
            </tr>`;
        return;
    }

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
            <td class="text-mono text-sm">${formatDate(emp.dateOfBirth)}</td>
            <td class="text-mono text-sm">${calculateAge(emp.dateOfBirth)} yrs</td>
            <td class="text-mono text-sm">${formatCurrency(emp.salary)}</td>
            <td>
                <span class="badge ${emp.status === 'ACTIVE'
                    ? 'badge-active' : 'badge-inactive'}">
                    ${emp.status}
                </span>
            </td>
        </tr>
    `).join('');
}

/* ============================================================
   PDF Export — Option A (Browser Print)
   Triggers browser print dialog
   User can save as PDF from there
   CSS @media print rules control the print layout
   ============================================================ */
function exportPDF() {
    // Set document title so the PDF filename is meaningful
    const originalTitle = document.title;

    if (activeTab === 'dept') {
        const deptName = document.getElementById('deptSelect')
            .options[document.getElementById('deptSelect').selectedIndex].text;

        // Prevent printing if no department selected
        if (!document.getElementById('deptSelect').value) {
            showAlert(
                'Please select a department before exporting.', 'error');
            return;
        }

        document.title = `EMS Report — ${deptName} Department`;
    } else {
        const sort = document.getElementById('sortSelect').value;
        document.title = `EMS Report — Employees by Age (${
            sort === 'asc' ? 'Oldest First' : 'Youngest First'})`;
    }

    // Trigger browser print
    window.print();

    // Restore original title after print dialog closes
    setTimeout(() => { document.title = originalTitle; }, 1000);
}

/* ============================================================
   Helpers
   ============================================================ */

/**
 * Format a date string for display
 * e.g. "1990-05-15" → "May 15, 1990"
 */
function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-PH', {
        year:  'numeric',
        month: 'long',
        day:   'numeric'
    });
}

/**
 * Calculate age from date of birth
 * @param {string} dateStr - YYYY-MM-DD format
 * @returns {number} age in years
 */
function calculateAge(dateStr) {
    if (!dateStr) return '—';
    const dob   = new Date(dateStr);
    const today = new Date();
    let age     = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();

    // Subtract 1 if birthday hasn't occurred yet this year
    if (monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
    }

    return age;
}

/**
 * Show page alert with auto-hide
 */
function showAlert(message, type) {
    const alert = document.getElementById('alert');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
    setTimeout(() => { alert.className = 'alert'; }, 4000);
}