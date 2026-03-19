/* ============================================================
   EMS — Department Page JavaScript
   department.js
   Handles: List, Search, Filter, Create, Edit, Archive, Restore
   ============================================================ */

// Tracks which department is currently being edited or actioned
// null = create mode, number = edit mode
let currentDeptId = null;

// Tracks which department is pending archive/restore confirmation
let pendingArchiveId = null;
let pendingRestoreId = null;

const departmentMap = new Map();

/* ============================================================
   On Page Load
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    // Guard — redirect to login if no token
    requireAuth();

    // Display logged in username
    displayNavUsername();

    // Hide new department button for non-admins
    if (!isAdmin()) {
        const newDeptBtn = document.getElementById('newDeptBtn');
        if (newDeptBtn) newDeptBtn.style.display = 'none';
    }

    // Initial fetch — load all departments
    fetchDepartments();

    // Wire up search input with debounce
    // User must stop typing for 300ms before API is called
    const debouncedFetch = debounce(() => fetchDepartments(), CONFIG.DEBOUNCE_DELAY);
    document.getElementById('searchInput')
        .addEventListener('input', debouncedFetch);

    // Wire up status filter — also debounced for consistency
    document.getElementById('statusFilter')
        .addEventListener('change', debouncedFetch);
});

/* ============================================================
   Fetch & Render Departments
   ============================================================ */
async function fetchDepartments() {
    // Read current filter values from the DOM
    const keyword = document.getElementById('searchInput').value.trim();
    const status = document.getElementById('statusFilter').value;

    // Build query string — empty values are automatically skipped
    // e.g. { keyword: 'eng', status: '' } → "?keyword=eng"
    const query = buildQuery({ name: keyword, status });

    try {
//        const response = await fetch(
//            `${BASE_URL}/api/departments${query}`, {
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.departments}${query}`, { // ← was BASE_URL + '/api/departments'
                headers: authHeaders()
            });

        // Handle token expiry
        if (handle403(response)) return;

        const departments = await response.json();

        // Render the table rows
        renderTable(departments);

    } catch (error) {
        console.error('Failed to fetch departments:', error);
        showTableError('Unable to load departments. Please try again.');
    }
}

/* ============================================================
   Render Table
   ============================================================ */
function renderTable(departments) {
    const tbody = document.getElementById('departmentTableBody');

    if (departments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted"
                    style="padding: 2rem;">
                    No departments found.
                </td>
            </tr>`;
        return;
    }

    // Store each department in the map by ID
    departments.forEach(dept => departmentMap.set(dept.id, dept));

    tbody.innerHTML = departments.map(dept => `
        <tr>
            <td class="text-mono text-sm">${dept.id}</td>
            <td>${dept.name}</td>
            <td>
                <span class="badge ${dept.status === 'ACTIVE'
                    ? 'badge-active'
                    : 'badge-inactive'}">
                    ${dept.status}
                </span>
            </td>
            <td>
                <div class="flex gap-sm">
                    ${isAdmin() ? `
                        <button class="btn btn-secondary btn-sm"
                            onclick="openFormModal(${dept.id})">
                            Edit
                        </button>
                        ${dept.status === 'ACTIVE'
                            ? `<button class="btn btn-danger btn-sm"
                                    onclick="openArchiveModal(${dept.id})">
                                    Archive
                               </button>`
                            : `<button class="btn btn-success btn-sm"
                                    onclick="openRestoreModal(${dept.id})">
                                    Restore
                               </button>`
                        }
                    ` : `<span class="text-muted text-sm">View only</span>`}
                </div>
            </td>
        </tr>
    `).join('');
}

/* ============================================================
   Create / Edit Modal
   ============================================================ */

/**
 * Opens the form modal in either create or edit mode
 * @param {Object|null} dept - null for create, dept object for edit
 */
//function openFormModal(dept) {
//    // Reset form state first
//    clearFieldError('deptNameInput', 'deptNameHint');
//    hideFormAlert();
//
//    if (dept) {
//        // Edit mode — pre-fill the form with existing data
//        document.getElementById('formModalTitle').textContent
//            = 'Edit Department';
//        document.getElementById('deptNameInput').value = dept.name;
//        document.getElementById('formSubmitBtn').textContent = 'Save Changes';
//        currentDeptId = dept.id; // remember which dept we're editing
//    } else {
//        // Create mode — empty form
//        document.getElementById('formModalTitle').textContent
//            = 'New Department';
//        document.getElementById('deptNameInput').value = '';
//        document.getElementById('formSubmitBtn').textContent = 'Create';
//        currentDeptId = null; // null signals create mode
//    }
//
//    // Show the modal
//    document.getElementById('formModal').classList.add('visible');
//
//    // Focus the input for better UX
//    setTimeout(() =>
//        document.getElementById('deptNameInput').focus(), 100);
//
//    document.getElementById('formModal').classList.add('visible');
//
//        // Watch dept name field — enable submit only when filled
//        // Small timeout ensures the modal is visible before watching
//        setTimeout(() => {
//            watchFields('formSubmitBtn', ['deptNameInput']);
//        }, 50);
//
//        setTimeout(() =>
//            document.getElementById('deptNameInput').focus(), 100);
//}

function openFormModal(deptId) {
    clearFieldError('deptNameInput', 'deptNameHint');
    hideFormAlert();

    if (deptId) {
        // Retrieve department from map using ID
        const dept = departmentMap.get(deptId);

        document.getElementById('formModalTitle').textContent
            = 'Edit Department';
        document.getElementById('deptNameInput').value = dept.name;
        document.getElementById('formSubmitBtn').textContent = 'Save Changes';
        currentDeptId = deptId;
    } else {
        document.getElementById('formModalTitle').textContent
            = 'New Department';
        document.getElementById('deptNameInput').value = '';
        document.getElementById('formSubmitBtn').textContent = 'Create';
        currentDeptId = null;
    }

    document.getElementById('formModal').classList.add('visible');
    // Watch dept name field — enable submit only when filled
                // Small timeout ensures the modal is visible before watching
                setTimeout(() =>
                      document.getElementById('deptNameInput').focus(), 100);
                setTimeout(() => {
                    watchFields('formSubmitBtn', ['deptNameInput']);
                }, 50);
    setTimeout(() =>
        document.getElementById('deptNameInput').focus(), 100);
}

function closeFormModal() {
    document.getElementById('formModal').classList.remove('visible');
    currentDeptId = null;
}

/**
 * Handles both create and edit submission
 * Decides which API call to make based on currentDeptId
 */
async function handleFormSubmit() {
    const name = document.getElementById('deptNameInput').value.trim();

    // Frontend validation
    if (!name) {
        setInvalid('deptNameInput', 'deptNameHint');
        return;
    }

    const btn = document.getElementById('formSubmitBtn');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Saving...';

    try {
        // currentDeptId = null → POST (create)
        // currentDeptId = number → PUT (update)
        const isEdit = currentDeptId !== null;
//        const url = isEdit
//            ? `${BASE_URL}/api/departments/${currentDeptId}`
//            : `${BASE_URL}/api/departments`;

        const url = isEdit
                ? `${API.departments}/${currentDeptId}` // ← was BASE_URL + '/api/departments/' + id
                : API.departments;
        const method = isEdit ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: authHeaders(),
            body: JSON.stringify({ name })
        });

        if (handle403(response)) return;

        const data = await response.json();

        if (response.ok) {
            closeFormModal();
            showPageAlert(
                isEdit
                    ? `Department updated successfully.`
                    : `Department "${data.name}" created successfully.`,
                'success'
            );
            // Refresh the table to show latest data
            fetchDepartments();
        } else {
            // Show error inside the modal (e.g. duplicate name)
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
    // Retrieve name from map — no raw data in HTML!
    const dept = departmentMap.get(id);
    pendingArchiveId = id;
    document.getElementById('archiveDeptName').textContent = dept.name;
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
//            `${BASE_URL}/api/departments/${pendingArchiveId}/archive`, {
//            method: 'PUT',
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.departments}/${pendingArchiveId}/archive`, { // ← updated
                method: 'PUT',
                headers: authHeaders()
            });

        if (handle403(response)) return;

        const data = await response.json();

        if (response.ok) {
            closeArchiveModal();
            showPageAlert('Department archived successfully.', 'success');
            fetchDepartments();
        } else {
            closeArchiveModal();
            showPageAlert(data.message || 'Failed to archive.', 'error');
        }

    } catch (error) {
        showPageAlert('Unable to connect to server.', 'error');
        console.error('Archive error:', error);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Archive';
    }
}

/* ============================================================
   Restore Modal
   ============================================================ */
function openRestoreModal(id) {
    const dept = departmentMap.get(id);
    pendingRestoreId = id;
    document.getElementById('restoreDeptName').textContent = dept.name;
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
//            `${BASE_URL}/api/departments/${pendingRestoreId}/restore`, {
//            method: 'PUT',
//            headers: authHeaders()
//        });

        const response = await fetch(
                `${API.departments}/${pendingRestoreId}/restore`, { // ← updated
                method: 'PUT',
                headers: authHeaders()
            });

        if (handle403(response)) return;

        const data = await response.json();

        if (response.ok) {
            closeRestoreModal();
            showPageAlert('Department restored successfully.', 'success');
            fetchDepartments();
        } else {
            closeRestoreModal();
            showPageAlert(data.message || 'Failed to restore.', 'error');
        }

    } catch (error) {
        showPageAlert('Unable to connect to server.', 'error');
        console.error('Restore error:', error);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Restore';
    }
}

/* ============================================================
   Alert Helpers
   ============================================================ */

/** Show alert on the main page (outside modals) */
function showPageAlert(message, type) {
    const alert = document.getElementById('alert');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;

    // Auto-hide after 4 seconds
    setTimeout(() => {
        alert.className = 'alert';
    }, CONFIG.ALERT_TIMEOUT);
}

/** Show alert inside the form modal */
function showFormAlert(message, type) {
    const alert = document.getElementById('formAlert');
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
}

function hideFormAlert() {
    document.getElementById('formAlert').className = 'alert';
}

/** Show error message inside the table */
function showTableError(message) {
    document.getElementById('departmentTableBody').innerHTML = `
        <tr>
            <td colspan="4" class="text-center" style="padding: 2rem; color: var(--error);">
                ${message}
            </td>
        </tr>`;
}

/* ============================================================
   Close Modals On Overlay Click
   ============================================================ */
document.addEventListener('click', (e) => {
    if (e.target.id === 'formModal')    closeFormModal();
    if (e.target.id === 'archiveModal') closeArchiveModal();
    if (e.target.id === 'restoreModal') closeRestoreModal();
});

/* ============================================================
   Close Modals On Escape Key
   ============================================================ */
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeFormModal();
    closeArchiveModal();
    closeRestoreModal();
});