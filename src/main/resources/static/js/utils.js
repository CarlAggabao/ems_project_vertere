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

/**
 * Blocks numeric key presses on name fields
 * Used with onkeypress attribute
 * @param {KeyboardEvent} event
 * @returns {boolean} false = block the key, true = allow
 */
function blockNumbers(event) {
    const char = String.fromCharCode(event.which);
    // Allow: letters, spaces, hyphens, apostrophes, accented chars
    return /^[a-zA-ZÀ-ÿ\s\-']$/.test(char);
}

/**
 * Blocks negative sign and 'e' from number inputs
 * 'e' is blocked because browsers allow scientific
 * notation in number inputs e.g. "1e5" = 100000
 * which bypasses our validation
 * @param {KeyboardEvent} event
 */
function blockNegative(event) {
    return event.key !== '-' && event.key !== 'e' && event.key !== 'E';
}

/**
 * Watches multiple fields and enables/disables a button
 * based on whether ALL required fields have values
 *
 * @param {string} btnId - button to enable/disable
 * @param {string[]} fieldIds - fields to watch
 * @param {Function} [extraCheck] - optional extra condition
 *
 * Usage:
 * watchFields('submitBtn', ['username', 'password']);
 */
function watchFields(btnId, fieldIds, extraCheck = null) {
    const btn = document.getElementById(btnId);
    if (!btn) return;

    function evaluate() {
        // Check all fields have non-empty values
        const allFilled = fieldIds.every(id => {
            const el = document.getElementById(id);
            return el && el.value.trim() !== '';
        });

        // Run extra check if provided
        const extraPassed = extraCheck ? extraCheck() : true;

        btn.disabled = !(allFilled && extraPassed);
    }

    // Watch each field for changes
    fieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;

        // input fires on typing
        // change fires on select/dropdown changes
        el.addEventListener('input', evaluate);
        el.addEventListener('change', evaluate);
    });

    // Run once on setup to set initial state
    evaluate();
}

/**
 * Parse JWT token payload
 * JWT = header.payload.signature
 * Payload is Base64 encoded — readable without secret key
 * This is safe — we're only READING public claims, not verifying
 *
 * @param {string} token
 * @returns {Object} decoded payload
 */
function parseToken(token) {
    try {
        // Split token by '.' → take middle part → Base64 decode
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload;
    } catch (error) {
        console.error('Failed to parse token:', error);
        return null;
    }
}

/** Get stored role from localStorage */
function getRole() {
    return localStorage.getItem('role');
}

/** Check if current user is admin */
function isAdmin() {
    return getRole() === 'ROLE_ADMIN';
}