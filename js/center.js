/**
 * center.js — Collection Center dashboard logic
 */

let currentUser = null;
const wasteTree = new WasteTree();

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  DB.seed();
  currentUser = DB.requireSession('center');
  if (!currentUser) return;

  // Fill header info
  document.getElementById('center-name-display').textContent = currentUser.centerName;
  document.getElementById('user-initials').textContent = currentUser.centerName.charAt(0).toUpperCase();
  document.getElementById('user-fullname').textContent = currentUser.centerName;
  document.getElementById('user-role-label').textContent = 'Collection Center';

  setupNav();
  showSection('dashboard');
  renderDashboard();
  buildWasteTypeOptions();
  buildTreeDisplay();
});

// ============================================================
// NAVIGATION
// ============================================================
function setupNav() {
  document.querySelectorAll('.nav-item[data-section]').forEach(item => {
    item.addEventListener('click', () => {
      const s = item.dataset.section;
      showSection(s);
    });
  });
}

function showSection(id) {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  document.getElementById('section-' + id)?.classList.add('active');
  document.querySelector(`.nav-item[data-section="${id}"]`)?.classList.add('active');
  document.getElementById('topbar-section-name').textContent = {
    dashboard: 'Dashboard',
    register: 'Register Waste',
    entries: 'My Entries',
    route: 'My Route',
    classify: 'Waste Classification',
  }[id] || id;

  if (id === 'dashboard') renderDashboard();
  if (id === 'entries') renderEntries();
  if (id === 'route') renderRoute();
}

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const entries = DB.getEntriesByCenter(currentUser.centerName);
  const totalWeight = entries.reduce((s, e) => s + parseFloat(e.weight || 0), 0);
  const pending  = entries.filter(e => e.status === 'Pending').length;
  const ready    = entries.filter(e => e.status === 'Ready').length;
  const received = entries.filter(e => e.status === 'Received').length;

  document.getElementById('stat-total').textContent   = entries.length;
  document.getElementById('stat-weight').textContent  = totalWeight.toFixed(1) + ' kg';
  document.getElementById('stat-pending').textContent = pending;
  document.getElementById('stat-ready').textContent   = ready + ' ready · ' + received + ' received';

  // Recent entries (last 5)
  const tbody = document.getElementById('recent-entries-tbody');
  const recent = [...entries].reverse().slice(0, 5);
  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-muted" style="text-align:center;padding:24px">No entries yet</td></tr>';
    return;
  }
  tbody.innerHTML = recent.map(e => `
    <tr>
      <td><span class="mono">#${e.id}</span></td>
      <td>${e.wasteType}</td>
      <td>${e.weight} kg</td>
      <td><span class="badge badge-${e.status.toLowerCase()}">${e.status}</span></td>
      <td style="font-size:11px;color:var(--text2)">${e.disposalMethod}</td>
    </tr>
  `).join('');
}

// ============================================================
// REGISTER WASTE
// ============================================================
function buildWasteTypeOptions() {
  const cats = wasteTree.getCategories();
  const sel = document.getElementById('waste-type-select');
  sel.innerHTML = '<option value="">Select waste type…</option>';
  cats.forEach(cat => {
    const optgroup = document.createElement('optgroup');
    optgroup.label = `${cat.icon} ${cat.name}`;
    cat.items.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item;
      opt.textContent = item;
      optgroup.appendChild(opt);
    });
    sel.appendChild(optgroup);
  });

  // Live classification preview
  sel.addEventListener('change', () => {
    const val = sel.value;
    const preview = document.getElementById('classify-preview');
    if (!val) { preview.style.display = 'none'; return; }
    const result = wasteTree.classify(val);
    preview.style.display = 'flex';
    preview.innerHTML = `
      <span style="font-size:1.5rem">${result.icon}</span>
      <div>
        <div style="font-family:var(--font-head);font-size:1rem;color:${result.color}">${result.method}</div>
        <div style="font-size:11px;color:var(--text2)">Category: ${result.category}</div>
      </div>
    `;
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('register-waste-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const wasteType = document.getElementById('waste-type-select').value;
    const weight    = parseFloat(document.getElementById('waste-weight').value);
    const quantity  = parseInt(document.getElementById('waste-qty').value);
    const notes     = document.getElementById('waste-notes').value.trim();

    if (!wasteType) { showToast('Select a waste type', 'error'); return; }
    if (!weight || weight <= 0) { showToast('Enter valid weight', 'error'); return; }
    if (!quantity || quantity <= 0) { showToast('Enter valid quantity', 'error'); return; }

    const result = wasteTree.classify(wasteType);
    const entry = {
      wasteType, weight, quantity, notes,
      sourceCenter: currentUser.centerName,
      status: 'Pending',
      category: result.category,
      disposalMethod: result.method,
      disposalIcon: result.icon,
    };
    const saved = DB.saveEntry(entry);
    showToast(`Entry #${saved.id} registered — ${result.method}`, 'success');
    form.reset();
    document.getElementById('classify-preview').style.display = 'none';
  });
});

// ============================================================
// MY ENTRIES
// ============================================================
function renderEntries(filter = 'all') {
  let entries = DB.getEntriesByCenter(currentUser.centerName);
  if (filter !== 'all') entries = entries.filter(e => e.status.toLowerCase() === filter);
  entries = [...entries].reverse();

  const tbody = document.getElementById('entries-tbody');
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:32px;color:var(--text3)">No entries found</td></tr>';
    return;
  }
  tbody.innerHTML = entries.map(e => `
    <tr>
      <td><span class="mono text-primary">#${e.id}</span></td>
      <td>${e.wasteType}</td>
      <td>${e.weight} kg</td>
      <td>${e.quantity}</td>
      <td><span class="badge badge-${e.status.toLowerCase()}">${e.status}</span></td>
      <td style="font-size:11px">${e.disposalMethod}</td>
      <td>
        ${e.status === 'Pending'
          ? `<button class="btn btn-outline btn-sm" onclick="markReady(${e.id})">Mark Ready</button>`
          : `<span style="color:var(--text3);font-size:11px">—</span>`
        }
      </td>
    </tr>
  `).join('');
}

function markReady(id) {
  DB.updateEntry(id, { status: 'Ready' });
  showToast(`Entry #${id} marked as Ready for Pickup ✅`, 'success');
  renderEntries();
  renderDashboard();
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderEntries(btn.dataset.filter);
    });
  });
});

// ============================================================
// ROUTE VIEW
// ============================================================
function renderRoute() {
  const config = DB.getGraph();
  const routeBox = document.getElementById('route-result');
  const bfsBox   = document.getElementById('bfs-result');

  if (!config || config.nodes.length === 0) {
    routeBox.innerHTML = `<div class="alert alert-info">⚠️ Graph not configured yet. Ask depot admin to set it up first.</div>`;
    bfsBox.innerHTML = '';
    return;
  }

  const g = new Graph();
  g.load(config);

  // BFS check
  const connected = g.isConnected(config.depot);
  bfsBox.innerHTML = `
    <div class="alert ${connected ? 'alert-success' : 'alert-danger'}">
      ${connected
        ? '✅ BFS Check: All collection centers are reachable from depot.'
        : '❌ BFS Check: Some nodes are NOT reachable. Graph may be disconnected.'}
    </div>
  `;

  // Check if current center is in graph
  const centerInGraph = config.nodes.includes(currentUser.centerName);
  if (!centerInGraph) {
    routeBox.innerHTML = `<div class="alert alert-warn">⚠️ Your center (${currentUser.centerName}) is not registered in the current graph. Contact depot admin.</div>`;
    return;
  }

  const result = g.optimizeRoute(currentUser.centerName, config.depot);

  if (!result.route.length) {
    routeBox.innerHTML = `<div class="alert alert-danger">Could not compute route. ${result.error || ''}</div>`;
    return;
  }

  const pathHtml = result.route.map((node, i) => {
    const isDepot = node === config.depot;
    return `
      ${i > 0 ? '<span class="route-arrow">→</span>' : ''}
      <span class="route-node ${isDepot ? 'depot-node' : ''}">${isDepot ? '🏭 ' : '📦 '}${node}</span>
    `;
  }).join('');

  routeBox.innerHTML = `
    <div style="margin-bottom:16px">
      <div style="font-family:var(--font-mono);font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--text2);margin-bottom:6px">Nearest Neighbor Greedy Algorithm · O(V²)</div>
      <div class="route-path">${pathHtml}</div>
    </div>
    <div class="stats-grid" style="grid-template-columns:repeat(3,1fr)">
      <div class="stat-card">
        <div class="stat-label">Total Distance</div>
        <div class="stat-value" style="font-size:1.5rem">${result.totalDist}</div>
        <div class="stat-sub">kilometers</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Stops</div>
        <div class="stat-value" style="font-size:1.5rem">${result.route.length}</div>
        <div class="stat-sub">including depot</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Algorithm</div>
        <div class="stat-value" style="font-size:1rem">Greedy</div>
        <div class="stat-sub">nearest neighbor</div>
      </div>
    </div>
    <div style="margin-top:16px">
      <table>
        <thead><tr><th>Step</th><th>From</th><th>To</th><th>Distance (km)</th></tr></thead>
        <tbody>
          ${result.steps.map((s, i) => `
            <tr>
              <td class="mono">${i + 1}</td>
              <td>${s.from}</td>
              <td>${s.to === config.depot ? '🏭 ' : ''}${s.to}</td>
              <td class="mono text-primary">${s.noEdge ? '<span class="text-warn">No direct edge</span>' : s.dist + ' km'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ============================================================
// TREE DISPLAY
// ============================================================
function buildTreeDisplay() {
  const cats = wasteTree.getCategories();
  const container = document.getElementById('tree-display');
  if (!container) return;

  container.innerHTML = cats.map(cat => `
    <div class="card" style="margin-bottom:12px">
      <div class="card-header">
        <div class="card-header-left">
          <div class="card-header-icon" style="font-size:18px">${cat.icon}</div>
          <div>
            <div class="card-title">${cat.name}</div>
            <div class="card-subtitle" style="color:${cat.color}">${cat.method}</div>
          </div>
        </div>
        <div style="font-family:var(--font-mono);font-size:11px;color:var(--text2)">${cat.items.length} items</div>
      </div>
      <div class="card-body">
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${cat.items.map(item => `<span class="tag" style="border-color:${cat.color}30;color:${cat.color}">${item}</span>`).join('')}
        </div>
      </div>
    </div>
  `).join('');
}
