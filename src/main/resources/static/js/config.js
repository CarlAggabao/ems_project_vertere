/* ============================================================
   EMS — Application Configuration
   config.js

   PURPOSE:
   Single source of truth for all configuration values.
   Change values here and they apply across the entire app.

   ENVIRONMENTS:
   For production, update BASE_URL to your server address.
   e.g. 'https://ems.yourcompany.com'
   ============================================================ */

/* ============================================================
   Server Configuration
   Controls where API requests are sent
   ============================================================ */
const BASE_URL = 'http://localhost:8081';

/* ============================================================
   API Endpoints
   All backend routes defined in one place
   Grouped by feature for readability

   Usage:
   fetch(API.login, { method: 'POST', ... })
   fetch(API.employees, { method: 'GET', ... })
   fetch(`${API.employees}/${id}`, { method: 'PUT', ... })
   ============================================================ */
const API = {

    // ── Auth ──────────────────────────────────────────────
    login:    `${BASE_URL}/api/auth/login`,
    register: `${BASE_URL}/api/auth/register`,

    // ── Dashboard ─────────────────────────────────────────
    stats:    `${BASE_URL}/api/dashboard/stats`,

    // ── Employees ─────────────────────────────────────────
    // Base URL — append /${id} for specific employee
    // e.g. `${API.employees}/1` → GET/PUT /api/employees/1
    employees: `${BASE_URL}/api/employees`,

    // ── Departments ───────────────────────────────────────
    departments: `${BASE_URL}/api/departments`,

    // ── Reports ───────────────────────────────────────────
    reportByDept: `${BASE_URL}/api/reports/employees-by-department`,
    reportByAge:  `${BASE_URL}/api/reports/employees-by-age`,
};

/* ============================================================
   Application Constants
   App-wide values that may need tuning per environment
   or business requirement change

   Why here?
   - PAGE_SIZE: change once, applies to all paginated pages
   - DEBOUNCE_DELAY: tune search responsiveness globally
   - ALERT_TIMEOUT: consistent UX across all pages
   - Salary/Age limits: business rules in one place
   ============================================================ */
const CONFIG = {

    // ── Pagination ────────────────────────────────────────
    PAGE_SIZE: 5,           // records shown per page

    // ── Search ────────────────────────────────────────────
    DEBOUNCE_DELAY: 300,    // ms user must stop typing before search fires

    // ── UI ────────────────────────────────────────────────
    ALERT_TIMEOUT: 4000,    // ms before page alerts auto-hide

    // ── Business Rules ────────────────────────────────────
    MIN_AGE:    18,         // minimum employee age
    MIN_SALARY: 6500,       // minimum allowed salary (₱)
    MAX_SALARY: 9999999.99, // maximum allowed salary (₱)
};

/* ============================================================
   App Metadata
   Useful for display and future versioning
   ============================================================ */
const APP = {
    name:    'EMS — Employee Management System',
    version: '1.0.0',
};