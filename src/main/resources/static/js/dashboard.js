/* ============================================================
   EMS — Dashboard JavaScript
   dashboard.js
   Handles: Stats fetching, username display, last updated time
   ============================================================ */

/* ============================================================
   On Page Load
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    // Redirect to login if no token found
    requireAuth();

    // Display logged in username from localStorage
    const username = localStorage.getItem('username');
    const navUsername = document.getElementById('navUsername');
    if (navUsername && username) {
        navUsername.textContent = username;
    }

    // Fetch dashboard stats
    fetchStats();

    // Show last updated timestamp
    updateTimestamp();
});

/* ============================================================
   Fetch Dashboard Stats
   ============================================================ */
async function fetchStats() {
    try {
//        const response = await fetch(`${BASE_URL}/api/dashboard/stats`, {
//            method: 'GET',
//            headers: {
//                'Content-Type': 'application/json',
//                // Attach JWT token from localStorage for authentication
//                'Authorization': `Bearer ${getToken()}`
//            }
//        });

        const response = await fetch(API.stats, { // ← was BASE_URL + '/api/dashboard/stats'
                method: 'GET',
                headers: authHeaders()
            });

        // If token expired or invalid — redirect to login
        if (response.status === 403) {
            clearSession();
            window.location.href = 'index.html';
            return;
        }

        const data = await response.json();

        // Populate stat cards
        document.getElementById('totalEmployees').textContent
            = data.totalActiveEmployees;

        document.getElementById('totalDepartments').textContent
            = data.totalActiveDepartments;

        // Format salary as currency
        document.getElementById('averageSalary').textContent
            = formatCurrency(data.averageSalary);

        // Format age with 1 decimal place
        document.getElementById('averageAge').textContent
            = `${data.averageAge} yrs`;

    } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);

        // Show dashes on error so page doesn't look broken
        ['totalEmployees', 'totalDepartments', 'averageSalary', 'averageAge']
            .forEach(id => {
                document.getElementById(id).textContent = '—';
            });
    }
}

/* ============================================================
   Helpers
   ============================================================ */

/** Show last updated timestamp */
function updateTimestamp() {
    const el = document.getElementById('lastUpdated');
    if (!el) return;
    const now = new Date();
    el.textContent = `Last updated: ${now.toLocaleTimeString()}`;
}