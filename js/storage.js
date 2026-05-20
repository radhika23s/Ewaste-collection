/**
 * storage.js — localStorage data layer
 * All persistent data goes through this module.
 */

const DB = {
  KEYS: {
    USERS:      'ewaste_users',
    ENTRIES:    'ewaste_entries',
    GRAPH:      'ewaste_graph',
    SESSION:    'ewaste_session',
    COUNTER:    'ewaste_counter',
  },

  // ---- Seed default depot admin + demo centers ----
  seed() {
    if (this.getUsers().length === 0) {
      const defaults = [
        { id: 'u0', username: 'depot',   password: 'admin123', role: 'depot',  centerName: 'Central Depot',  email: 'depot@ewaste.com',   createdAt: new Date().toISOString() },
        { id: 'u1', username: 'center1', password: 'pass123',  role: 'center', centerName: 'MG Road Center', email: 'mgroad@ewaste.com',  createdAt: new Date().toISOString() },
        { id: 'u2', username: 'center2', password: 'pass123',  role: 'center', centerName: 'Park Street',    email: 'park@ewaste.com',    createdAt: new Date().toISOString() },
        { id: 'u3', username: 'center3', password: 'pass123',  role: 'center', centerName: 'City Mall',      email: 'mall@ewaste.com',    createdAt: new Date().toISOString() },
      ];
      localStorage.setItem(this.KEYS.USERS, JSON.stringify(defaults));
    }
    if (!localStorage.getItem(this.KEYS.COUNTER)) {
      localStorage.setItem(this.KEYS.COUNTER, '1');
    }
  },

  // ---- Users ----
  getUsers() {
    return JSON.parse(localStorage.getItem(this.KEYS.USERS) || '[]');
  },
  saveUser(user) {
    const users = this.getUsers();
    users.push(user);
    localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
  },
  findUser(username) {
    return this.getUsers().find(u => u.username === username);
  },
  usernameExists(username) {
    return this.getUsers().some(u => u.username === username);
  },

  // ---- Session ----
  getSession() {
    const s = localStorage.getItem(this.KEYS.SESSION);
    return s ? JSON.parse(s) : null;
  },
  setSession(user) {
    localStorage.setItem(this.KEYS.SESSION, JSON.stringify(user));
  },
  clearSession() {
    localStorage.removeItem(this.KEYS.SESSION);
  },
  requireSession(role) {
    const user = this.getSession();
    if (!user) { window.location.href = 'index.html'; return null; }
    if (role && user.role !== role) { window.location.href = 'index.html'; return null; }
    return user;
  },

  // ---- Waste Entries ----
  getEntries() {
    return JSON.parse(localStorage.getItem(this.KEYS.ENTRIES) || '[]');
  },
  getEntriesByCenter(centerName) {
    return this.getEntries().filter(e => e.sourceCenter === centerName);
  },
  saveEntry(entry) {
    const entries = this.getEntries();
    entry.id = this.nextId();
    entry.createdAt = new Date().toISOString();
    entries.push(entry);
    localStorage.setItem(this.KEYS.ENTRIES, JSON.stringify(entries));
    return entry;
  },
  updateEntry(id, updates) {
    const entries = this.getEntries();
    const idx = entries.findIndex(e => e.id === id);
    if (idx !== -1) {
      entries[idx] = { ...entries[idx], ...updates };
      localStorage.setItem(this.KEYS.ENTRIES, JSON.stringify(entries));
      return entries[idx];
    }
    return null;
  },
  nextId() {
    const n = parseInt(localStorage.getItem(this.KEYS.COUNTER) || '1');
    localStorage.setItem(this.KEYS.COUNTER, String(n + 1));
    return n;
  },

  // ---- Graph Config ----
  getGraph() {
    const s = localStorage.getItem(this.KEYS.GRAPH);
    return s ? JSON.parse(s) : { nodes: [], edges: [], depot: '' };
  },
  saveGraph(config) {
    localStorage.setItem(this.KEYS.GRAPH, JSON.stringify(config));
  },
};
