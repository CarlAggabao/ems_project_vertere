/* ============================================================
   EMS — Utility Functions
   utils.js
   Shared helpers used across all pages
   ============================================================ */

/**
 * Debounce — delays function execution until user stops typing
 * @param {Function} fn     - function to debounce
 * @param {number} delay    - milliseconds to wait (default 300ms)
 * @returns {Function}      - debounced version of fn
 *
 * How it works:
 * Every time the user types, we clear the previous timer and
 * start a new one. The function only fires if the user STOPS
 * typing for the full delay duration.
 *
 * Usage:
 * const debouncedSearch = debounce(() => fetchDepartments(), 300);
 * searchInput.addEventListener('input', debouncedSearch);
 */
function debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}

/**
 * Build a query string from an object of params
 * Skips null, undefined, and empty string values automatically
 * @param {Object} params
 * @returns {string} e.g. "?keyword=john&status=ACTIVE"
 *
 * Usage:
 * buildQuery({ keyword: 'john', status: 'ACTIVE', deptId: null })
 * → "?keyword=john&status=ACTIVE"
 */
function buildQuery(params) {
    const query = Object.entries(params)
        .filter(([_, value]) => value !== null
            && value !== undefined
            && value !== '')
        .map(([key, value]) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&');
    return query ? `?${query}` : '';
}

/**
 * Get standard auth headers for API calls
 * Always use this for protected endpoints
 * @returns {Object} headers object with Authorization
 */
function authHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
    };
}

/**
 * Handle 403 responses globally
 * Clears session and redirects to login if token expired
 * @param {Response} response
 * @returns {boolean} true if handled (403), false if not
 */
function handle403(response) {
    if (response.status === 403) {
        clearSession();
        window.location.href = 'login.html';
        return true;
    }
    return false;
}

/**
 * Display username in navbar
 * Call this on every protected page
 */
function displayNavUsername() {
    const username = localStorage.getItem('username');
    const el = document.getElementById('navUsername');
    if (el && username) el.textContent = username;
}

function formatCurrency(value) {
    if (value === null || value === undefined) return '—';
    return new Intl.NumberFormat('en-PH', {
        style: 'currency',
        currency: 'PHP',
        minimumFractionDigits: 2
    }).format(value);
}