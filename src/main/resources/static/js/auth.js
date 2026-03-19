/* ============================================================
   Utility Functions
   ============================================================ */

/**
 * Show an alert message on the page
 * @param {string} message
 * @param {'error'|'success'|'warning'} type
 */
function showAlert(message, type) {
    const alert = document.getElementById('alert');
    if (!alert) return;
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
}

/** Hide the alert */
function hideAlert() {
    const alert = document.getElementById('alert');
    if (!alert) return;
    alert.className = 'alert';
}

/**
 * Set loading state on a button
 * @param {string} btnId
 * @param {boolean} isLoading
 * @param {string} defaultText
 */
function setLoading(btnId, isLoading, defaultText) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = isLoading;
    btn.innerHTML = isLoading
        ? `<span class="spinner"></span>${defaultText}`
        : defaultText;
}

/**
 * Toggle password visibility
 * @param {string} inputId
 * @param {string} btnId
 */
function togglePassword(inputId, btnId) {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(btnId);
    if (!input || !btn) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.textContent = isHidden ? 'hide' : 'show';
}

/**
 * Clear invalid state from an input
 * @param {HTMLElement} input
 */
function clearInvalid(input) {
    input.classList.remove('invalid');
}

/**
 * Mark a field as invalid and show its hint
 * @param {string} inputId
 * @param {string} hintId
 */
function setInvalid(inputId, hintId) {
    const input = document.getElementById(inputId);
    const hint = document.getElementById(hintId);
    if (input) input.classList.add('invalid');
    if (hint) hint.classList.add('visible');
}

/**
 * Clear invalid state and hide hint
 * @param {string} inputId
 * @param {string} hintId
 */
function clearFieldError(inputId, hintId) {
    const input = document.getElementById(inputId);
    const hint = document.getElementById(hintId);
    if (input) input.classList.remove('invalid');
    if (hint) hint.classList.remove('visible');
}

/* ============================================================
   Token Helpers
   ============================================================ */

/** Save token and username to localStorage */
function saveSession(token, username) {
    localStorage.setItem('token', token);
    localStorage.setItem('username', username);
}

/** Clear session from localStorage (logout) */
function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    localStorage.removeItem('role');
}

/** Get stored token */
function getToken() {
    return localStorage.getItem('token');
}

/** Redirect to login if no token found */
function requireAuth() {
    if (!getToken()) {
        window.location.href = 'index.html';
    }
}

/* ============================================================
   Password Strength Checker
   ============================================================ */

/**
 * Update password strength indicator
 * @param {string} password
 */
function checkStrength(password) {
    const fill = document.getElementById('strengthFill');
    const label = document.getElementById('strengthLabel');
    if (!fill || !label) return;

    if (!password) {
        fill.style.width = '0%';
        label.textContent = '';
        return;
    }

    let score = 0;
    if (password.length >= 8)          score++;
    if (/[A-Z]/.test(password))        score++;
    if (/[0-9]/.test(password))        score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    const levels = [
        { width: '25%',  color: '#e74c3c', text: 'Weak' },
        { width: '50%',  color: '#e67e22', text: 'Fair' },
        { width: '75%',  color: '#f1c40f', text: 'Good' },
        { width: '100%', color: '#27ae60', text: 'Strong' },
    ];

    const level = levels[score - 1] || levels[0];
    fill.style.width      = level.width;
    fill.style.background = level.color;
    label.textContent     = level.text;
    label.style.color     = level.color;
}

/* ============================================================
   Login
   ============================================================ */
async function handleLogin() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    hideAlert();

    // Validation
    if (!username || !password) {
        showAlert('Please fill in all fields.', 'error');
        return;
    }

    setLoading('loginBtn', true, 'Signing in...');

    try {
//        const response = await fetch(`${BASE_URL}/api/auth/login`, {
//            method: 'POST',
//            headers: { 'Content-Type': 'application/json' },
//            body: JSON.stringify({ username, password })
//        });

        const response = await fetch(API.login, { // ← was BASE_URL + '/api/auth/login'
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

        const data = await response.json();

        if (response.ok) {
            // Decode token to extract role and username
            const payload = parseToken(data.token);

            // Store token
            localStorage.setItem('token', data.token);

            // Extract username from 'sub' claim
            localStorage.setItem('username', payload.sub);

            // Extract role from 'role' claim
            localStorage.setItem('role', payload.role);
            showAlert('Login successful! Redirecting...', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            showAlert('Invalid username or password.', 'error');
        }
    } catch (error) {
        showAlert('Unable to connect to server. Please try again.', 'error');
        console.error('Login error:', error);
    } finally {
        setLoading('loginBtn', false, 'Sign in');
    }
}

/* ============================================================
   Register
   ============================================================ */
async function handleRegister() {
    const username        = document.getElementById('username').value.trim();
    const password        = document.getElementById('password').value.trim();
    const confirmPassword = document.getElementById('confirmPassword').value.trim();

    hideAlert();
    let hasError = false;

    // Validate username with specific message
        const usernameError = validateUsername(username);
        if (usernameError) {
            document.getElementById('username').classList.add('invalid');
            document.getElementById('usernameHint').textContent = usernameError;
            document.getElementById('usernameHint').classList.add('visible');
            hasError = true;
        } else {
            clearFieldError('username', 'usernameHint');
        }

        // Validate password with specific message
        const passwordError = validatePassword(password);
        if (passwordError) {
            document.getElementById('password').classList.add('invalid');
            document.getElementById('passwordHint').textContent = passwordError;
            document.getElementById('passwordHint').classList.add('visible');
            hasError = true;
        } else {
            clearFieldError('password', 'passwordHint');
        }

        // Validate confirm password with specific message
        const confirmError = validateConfirmPassword(password, confirmPassword);
        if (confirmError) {
            document.getElementById('confirmPassword').classList.add('invalid');
            document.getElementById('confirmHint').textContent = confirmError;
            document.getElementById('confirmHint').classList.add('visible');
            hasError = true;
        } else {
            clearFieldError('confirmPassword', 'confirmHint');
        }

    if (hasError) return;

    setLoading('registerBtn', true, 'Creating account...');

    try {
//        const response = await fetch(`${BASE_URL}/api/auth/register`, {
//            method: 'POST',
//            headers: { 'Content-Type': 'application/json' },
//            body: JSON.stringify({ username, password })
//        });

        const response = await fetch(API.register, { // ← was BASE_URL + '/api/auth/register'
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

        const data = await response.json();

        if (response.ok) {
            showAlert('Account created successfully! Redirecting to login...', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        } else {
            showAlert(data.message || 'Username already exists.', 'error');
        }
    } catch (error) {
        showAlert('Unable to connect to server. Please try again.', 'error');
        console.error('Register error:', error);
    } finally {
        setLoading('registerBtn', false, 'Create account');
    }
}

/* ============================================================
   Validation Helpers
   ============================================================ */

/**
 * Validate username
 * Rules: required, min 3 characters, no spaces
 */
function validateUsername(username) {
    if (!username) return 'Username is required.';
    if (username.length < 3)
        return 'Username must be at least 3 characters.';
    if (/\s/.test(username))
        return 'Username cannot contain spaces.';
    return null; // null = valid
}

/**
 * Validate password strength
 * Rules: min 8 chars, 1 uppercase, 1 number
 */
function validatePassword(password) {
    if (!password)
        return 'Password is required.';
    if (password.length < 8)
        return 'Password must be at least 8 characters.';
    if (!/[A-Z]/.test(password))
        return 'Password must contain at least 1 uppercase letter.';
    if (!/[0-9]/.test(password))
        return 'Password must contain at least 1 number.';
    return null; // null = valid
}

/**
 * Validate confirm password
 */
function validateConfirmPassword(password, confirmPassword) {
    if (!confirmPassword)
        return 'Please confirm your password.';
    if (password !== confirmPassword)
        return 'Passwords do not match.';
    return null;
}

/* ============================================================
   Logout
   ============================================================ */
function handleLogout() {
    clearSession();
    window.location.href = 'index.html';
}

/* ============================================================
   Enter Key Support
   ============================================================ */
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;

    if (document.getElementById('loginBtn'))    handleLogin();
    if (document.getElementById('registerBtn')) handleRegister();
});

// At the bottom of auth.js
document.addEventListener('DOMContentLoaded', () => {

    // Register page — watch username, password, confirmPassword
    if (document.getElementById('registerBtn')) {
        watchFields('registerBtn',
            ['username', 'password', 'confirmPassword']);
    }

    // Login page — watch username and password
    if (document.getElementById('loginBtn')) {
        watchFields('loginBtn', ['username', 'password']);
    }
});