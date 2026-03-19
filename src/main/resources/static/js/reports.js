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

// Store fetched report data for PDF use
// Avoids scraping rendered HTML which causes formatting bugs
let deptReportData = [];
let ageReportData  = [];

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

    // Watch dept select for export button state
        document.getElementById('deptSelect')
            .addEventListener('change', () => {
                // Directly evaluate — no dispatching events!
                document.getElementById('exportBtn').disabled =
                    document.getElementById('deptSelect').value === '';
            });

        // Age tab export always enabled on load
        // since it needs no filter
        if (activeTab === 'age') {
            document.getElementById('exportBtn').disabled = false;
        }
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

    // Re-evaluate export button on tab switch
        const exportBtn = document.getElementById('exportBtn');
        if (tab === 'age') {
            // Age tab — always enabled
            exportBtn.disabled = false;
        } else {
            // Dept tab — only enabled if dept selected
            exportBtn.disabled =
                !document.getElementById('deptSelect').value;
        }
}

/* ============================================================
   Load Departments Into Select Dropdown
   ============================================================ */
async function loadDepartments() {
    try {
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
//        const response = await fetch(
//            `${BASE_URL}/api/reports/employees-by-department?deptId=${deptId}`,
//            { headers: authHeaders() }
//        );

        const response = await fetch(
                `${API.reportByDept}?deptId=${deptId}`, { // ← updated
                headers: authHeaders()
            });

        if (handle403(response)) return;

        const employees = await response.json();
        deptReportData = employees; // ← store AFTER response is defined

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
//        const response = await fetch(
//            `${BASE_URL}/api/reports/employees-by-age?sort=${sort}`, {
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.reportByAge}?sort=${sort}`, { // ← updated
                headers: authHeaders()
            });

        if (handle403(response)) return;

        const employees = await response.json();
        ageReportData = employees; // ← store for PDF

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
//function exportPDF() {
//    // Set document title so the PDF filename is meaningful
//    const originalTitle = document.title;
//
//    if (activeTab === 'dept') {
//        const deptName = document.getElementById('deptSelect')
//            .options[document.getElementById('deptSelect').selectedIndex].text;
//
//        // Prevent printing if no department selected
//        if (!document.getElementById('deptSelect').value) {
//            showAlert(
//                'Please select a department before exporting.', 'error');
//            return;
//        }
//
//        document.title = `EMS Report — ${deptName} Department`;
//    } else {
//        const sort = document.getElementById('sortSelect').value;
//        document.title = `EMS Report — Employees by Age (${
//            sort === 'asc' ? 'Oldest First' : 'Youngest First'})`;
//    }
//
//    // Trigger browser print
//    window.print();
//
//    // Restore original title after print dialog closes
//    setTimeout(() => { document.title = originalTitle; }, 1000);
//}

/* ============================================================
   PDF Export — jsPDF with AutoTable
   Generates a proper PDF document with headers and tables
   ============================================================ */
function exportPDF() {

//    // Validate dept selection before export
//    if (activeTab === 'dept' &&
//        !document.getElementById('deptSelect').value) {
//        showAlert('Please select a department before exporting.', 'error');
//        return;
//    }

    // Initialize jsPDF — 'p' = portrait, 'mm' = millimeters, 'a4' = page size
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');

    // Page dimensions
    const pageWidth  = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin     = 15;

    // ── Header Bar ──────────────────────────────────────────
    // Dark header background across the top
    doc.setFillColor(26, 25, 22); // --text-primary color
    doc.rect(0, 0, pageWidth, 25, 'F');

    // EMS title in header
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('EMS — Employee Management System', margin, 16);

    // ── Report Title ─────────────────────────────────────────
    doc.setTextColor(26, 25, 22);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');

    let reportTitle = '';
    let reportMeta  = '';
    let tableColumns = [];
    let tableRows    = [];

    if (activeTab === 'dept') {
        const deptName = document.getElementById('deptSelect')
            .options[document.getElementById('deptSelect')
            .selectedIndex].text;
        const meta = document.getElementById('deptReportMeta').textContent;

        reportTitle  = `${deptName} Department Report`;
        reportMeta   = meta;
        tableColumns = ['Code', 'Name', 'Date of Birth', 'Salary', 'Status'];

        // Build rows from stored data — not from DOM!
        tableRows = deptReportData.map(emp => [
            emp.employeeCode,
            buildFullName(emp),           // ← clean name helper
            formatDate(emp.dateOfBirth),
            formatCurrencyRaw(emp.salary), // ← plain number format
            emp.status
        ]);

    } else {
        const meta = document.getElementById('ageReportMeta').textContent;

        reportTitle  = 'Employee Age Report';
        reportMeta   = meta;
        tableColumns = ['Code', 'Name', 'Department',
                        'Date of Birth', 'Age', 'Salary', 'Status'];

        // Build rows from stored data — not from DOM!
        tableRows = ageReportData.map(emp => [
            emp.employeeCode,
            buildFullName(emp),           // ← clean name helper
            emp.department.name,
            formatDate(emp.dateOfBirth),
            `${calculateAge(emp.dateOfBirth)} yrs`,
            formatCurrencyRaw(emp.salary), // ← plain number format
            emp.status
        ]);
    }

    // Draw report title
    doc.text(reportTitle, margin, 38);

    // ── Meta Info ─────────────────────────────────────────────
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(122, 118, 112); // --text-secondary color
    doc.text(reportMeta, margin, 46);

    // Generated date
    const generatedDate = new Date().toLocaleDateString('en-PH', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
    doc.text(`Generated: ${generatedDate}`, margin, 52);

    // ── Table ─────────────────────────────────────────────────
    doc.autoTable({
        head: [tableColumns],
        body: tableRows,
        startY: 58,          // start below the header section
        margin: { left: margin, right: margin },
        styles: {
            fontSize: 9,
            cellPadding: 3,
            textColor: [26, 25, 22],
        },
        headStyles: {
            fillColor: [26, 25, 22],  // dark header
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 9,
        },
        alternateRowStyles: {
            fillColor: [245, 244, 240], // --bg color for alternating rows
        },
        // Highlight INACTIVE status rows subtly
        didParseCell: function(data) {
            if (data.section === 'body') {
                const lastCell = data.row.cells[data.row.cells.length - 1];
                if (lastCell && lastCell.raw === 'INACTIVE') {
                    data.cell.styles.textColor = [192, 57, 43]; // --error color
                }
            }
        }
    });

    // ── Footer ────────────────────────────────────────────────
    // Page numbers at the bottom of each page
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(122, 118, 112);
        doc.text(
            `Page ${i} of ${totalPages}`,
            pageWidth - margin,
            pageHeight - 8,
            { align: 'right' }
        );
        doc.text(
            'EMS — Confidential',
            margin,
            pageHeight - 8
        );
    }

    // ── Save ─────────────────────────────────────────────────
    // Generate filename based on report type and date
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = activeTab === 'dept'
        ? `EMS_Department_Report_${dateStr}.pdf`
        : `EMS_Age_Report_${dateStr}.pdf`;

    doc.save(filename);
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

/**
 * Builds full name cleanly for PDF
 * Handles optional middle name gracefully
 * e.g. "John Michael Doe" or "John Doe"
 */
function buildFullName(emp) {
    return emp.middleName
        ? `${emp.firstName} ${emp.middleName} ${emp.lastName}`
        : `${emp.firstName} ${emp.lastName}`;
}

/**
 * Format currency for PDF — plain text, no HTML entities
 * Uses same Intl.NumberFormat but returns clean string
 * e.g. 65000 → "₱65,000.00"
 */
function formatCurrencyRaw(value) {
    if (value === null || value === undefined) return '—';
    // Use 'code' style instead of 'currency symbol'
    // PHP 65,000.00 instead of ₱65,000.00
    return 'PHP ' + new Intl.NumberFormat('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(value);
}