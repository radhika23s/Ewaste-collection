/**
 * auth.js — Authentication utilities
 */

function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warn: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function generateId() {
  return 'u' + Date.now() + Math.random().toString(36).substring(2, 6);
}

function initAuthPage() {
  DB.seed();
  const session = DB.getSession();
  if (session) {
    window.location.href = session.role === 'depot' ? 'depot.html' : 'center.html';
    return;
  }

  // Tab switching
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.target).classList.add('active');
    });
  });

  // Login form
  document.getElementById('login-form').addEventListener('submit', e => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    const user = DB.findUser(username);
    if (!user || user.password !== password) {
      showToast('Invalid username or password', 'error');
      return;
    }
    DB.setSession(user);
    showToast('Login successful! Redirecting…', 'success');
    setTimeout(() => {
      window.location.href = user.role === 'depot' ? 'depot.html' : 'center.html';
    }, 800);
  });

  // Register form
  document.getElementById('register-form').addEventListener('submit', e => {
    e.preventDefault();
    const username   = document.getElementById('reg-username').value.trim();
    const email      = document.getElementById('reg-email').value.trim();
    const centerName = document.getElementById('reg-center').value.trim();
    const password   = document.getElementById('reg-password').value;
    const confirm    = document.getElementById('reg-confirm').value;

    if (!username || !email || !centerName || !password) {
      showToast('All fields are required', 'error'); return;
    }
    if (password !== confirm) {
      showToast('Passwords do not match', 'error'); return;
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters', 'error'); return;
    }
    if (DB.usernameExists(username)) {
      showToast('Username already taken', 'error'); return;
    }

    const user = {
      id: generateId(), username, email, centerName,
      password, role: 'center',
      createdAt: new Date().toISOString(),
    };
    DB.saveUser(user);
    DB.setSession(user);
    showToast('Account created! Welcome aboard 🌱', 'success');
    setTimeout(() => { window.location.href = 'center.html'; }, 900);
  });
}

function logout() {
  DB.clearSession();
  window.location.href = 'index.html';
}
