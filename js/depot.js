/**
 * depot.js — Depot Admin dashboard logic
 */

let currentUser = null;
const wasteTree  = new WasteTree();
let graphViz     = null;
let routeViz     = null;

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  DB.seed();
  currentUser = DB.requireSession('depot');
  if (!currentUser) return;

  document.getElementById('user-initials').textContent = 'D';
  document.getElementById('user-fullname').textContent = currentUser.centerName;
  document.getElementById('user-role-label').textContent = 'Depot Admin';

  graphViz = new GraphVisualizer('graph-svg');
  routeViz = new GraphVisualizer('route-graph-svg');

  setupNav();
  showSection('dashboard');
  renderDashboard();
  loadGraphUI();

  // Modal close buttons
  document.querySelectorAll('.modal-close, [data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeAllModals());
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => { if (e.target === overlay) closeAllModals(); });
  });

  // Graph form listeners
  setupGraphForms();
});

// ============================================================
// NAV
// ============================================================
function setupNav() {
  document.querySelectorAll('.nav-item[data-section]').forEach(item => {
    item.addEventListener('click', () => showSection(item.dataset.section));
  });
}

function showSection(id) {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
  document.getElementById('section-' + id)?.classList.add('active');
  document.querySelector(`.nav-item[data-section="${id}"]`)?.classList.add('active');
  document.getElementById('topbar-section-name').textContent = {
    dashboard: 'Dashboard',
    graph: 'Graph Configuration',
    route: 'Route Optimization',
    waste: 'Waste Management',
    report: 'Reports & Analytics',
    users: 'Registered Users',
  }[id] || id;

  if (id === 'dashboard') renderDashboard();
  if (id === 'graph')     renderGraphSection();
  if (id === 'route')     renderRouteSection();
  if (id === 'waste')     renderWasteSection();
  if (id === 'report')    renderReport();
  if (id === 'users')     renderUsers();
}

// ============================================================
// DASHBOARD
// ============================================================
function renderDashboard() {
  const entries = DB.getEntries();
  const pending  = entries.filter(e => e.status === 'Pending').length;
  const ready    = entries.filter(e => e.status === 'Ready').length;
  const received = entries.filter(e => e.status === 'Received').length;
  const disposed = entries.filter(e => e.status === 'Disposed').length;
  const totalW   = entries.reduce((s, e) => s + parseFloat(e.weight || 0), 0);

  document.getElementById('dash-total').textContent    = entries.length;
  document.getElementById('dash-ready').textContent    = ready;
  document.getElementById('dash-received').textContent = received;
  document.getElementById('dash-disposed').textContent = disposed;

  // Progress bar
  const pct = entries.length ? Math.round((disposed / entries.length) * 100) : 0;
  const progBar = document.getElementById('disposal-progress');
  if (progBar) { progBar.style.width = pct + '%'; }
  const progLabel = document.getElementById('disposal-pct');
  if (progLabel) progLabel.textContent = pct + '% disposed';

  // Recent all entries
  const tbody = document.getElementById('dash-entries-tbody');
  const recent = [...entries].reverse().slice(0, 8);
  if (!tbody) return;
  if (recent.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text3)">No entries yet</td></tr>';
    return;
  }
  tbody.innerHTML = recent.map(e => `
    <tr>
      <td class="mono text-primary">#${e.id}</td>
      <td>${e.sourceCenter}</td>
      <td>${e.wasteType}</td>
      <td>${e.weight} kg</td>
      <td><span class="badge badge-${e.status.toLowerCase()}">${e.status}</span></td>
      <td style="font-size:11px;color:var(--text2)">${e.disposalMethod}</td>
    </tr>
  `).join('');
}

// ============================================================
// GRAPH CONFIGURATION
// ============================================================
function setupGraphForms() {
  // Add Node
  document.getElementById('form-add-node')?.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('node-name').value.trim();
    const isDepot = document.getElementById('node-is-depot').checked;
    if (!name) { showToast('Node name is required', 'error'); return; }

    const config = DB.getGraph();
    if (config.nodes.includes(name)) { showToast('Node already exists', 'warn'); return; }

    config.nodes.push(name);
    if (isDepot) config.depot = name;
    DB.saveGraph(config);

    showToast(`Node "${name}" added${isDepot ? ' as Depot' : ''}`, 'success');
    document.getElementById('node-name').value = '';
    document.getElementById('node-is-depot').checked = false;
    renderGraphSection();
  });

  // Add Edge
  document.getElementById('form-add-edge')?.addEventListener('submit', e => {
    e.preventDefault();
    const u = document.getElementById('edge-u').value;
    const v = document.getElementById('edge-v').value;
    const w = parseInt(document.getElementById('edge-w').value);

    if (!u || !v) { showToast('Select both nodes', 'error'); return; }
    if (u === v)  { showToast('Cannot connect node to itself', 'error'); return; }
    if (!w || w <= 0) { showToast('Distance must be > 0', 'error'); return; }

    const config = DB.getGraph();
    // Check duplicate edge
    const dup = config.edges.find(e => (e.u === u && e.v === v) || (e.u === v && e.v === u));
    if (dup) { showToast('Edge already exists between these nodes', 'warn'); return; }

    config.edges.push({ u, v, w });
    DB.saveGraph(config);
    showToast(`Edge ${u} ↔ ${v} (${w} km) added`, 'success');
    document.getElementById('edge-w').value = '';
    renderGraphSection();
  });
}

function renderGraphSection() {
  const config = DB.getGraph();
  const g = new Graph();
  g.load(config);

  // Update count displays
  const nc = document.getElementById('node-count-display');
  const ec = document.getElementById('edge-count-display');
  if (nc) nc.textContent = config.nodes.length;
  if (ec) ec.textContent = config.edges.length;

  // Draw graph
  setTimeout(() => graphViz.render(config), 50);

  // Node list
  const nodeListEl = document.getElementById('node-list');
  if (nodeListEl) {
    nodeListEl.innerHTML = config.nodes.length === 0
      ? '<span style="color:var(--text3);font-size:12px">No nodes yet</span>'
      : config.nodes.map(n => `
          <div class="edge-item" style="${n === config.depot ? 'border-color:rgba(167,139,250,0.4)' : ''}">
            <span>${n === config.depot ? '🏭 ' : '📦 '}<strong>${n}</strong>${n === config.depot ? ' <span class="tag" style="border-color:#a78bfa;color:#a78bfa;margin-left:6px">Depot</span>' : ''}</span>
            <button class="btn btn-danger btn-sm" onclick="removeNode('${n}')">Remove</button>
          </div>
        `).join('');
  }

  // Edge list
  const edgeListEl = document.getElementById('edge-list');
  if (edgeListEl) {
    edgeListEl.innerHTML = config.edges.length === 0
      ? '<span style="color:var(--text3);font-size:12px">No edges yet</span>'
      : config.edges.map((e, i) => `
          <div class="edge-item">
            <span class="mono" style="font-size:12px">${e.u} ↔ ${e.v} &nbsp;·&nbsp; <span class="text-primary">${e.w} km</span></span>
            <button class="btn btn-danger btn-sm" onclick="removeEdge(${i})">Remove</button>
          </div>
        `).join('');
  }

  // Populate edge node selectors
  ['edge-u', 'edge-v'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="">Select node…</option>' +
      config.nodes.map(n => `<option value="${n}" ${n === prev ? 'selected' : ''}>${n}</option>`).join('');
  });

  // Connectivity status
  const connEl = document.getElementById('connectivity-status');
  if (connEl && config.depot && config.nodes.length > 1) {
    const connected = g.isConnected(config.depot);
    connEl.className = `alert ${connected ? 'alert-success' : 'alert-danger'}`;
    connEl.innerHTML = connected
      ? '✅ BFS Check: Graph is fully connected — all centers are reachable from depot.'
      : '❌ BFS Check: Graph is NOT fully connected — some centers cannot be reached.';
    connEl.style.display = 'flex';
  } else if (connEl) {
    connEl.style.display = 'none';
  }

  // Depot status badge
  const depotBadge = document.getElementById('depot-badge');
  if (depotBadge) {
    depotBadge.textContent = config.depot ? `Depot: ${config.depot}` : 'No depot set';
    depotBadge.className = config.depot ? 'badge badge-received' : 'badge badge-pending';
  }
}

function removeNode(name) {
  const config = DB.getGraph();
  config.nodes = config.nodes.filter(n => n !== name);
  config.edges = config.edges.filter(e => e.u !== name && e.v !== name);
  if (config.depot === name) config.depot = '';
  DB.saveGraph(config);
  showToast(`Node "${name}" removed`, 'info');
  renderGraphSection();
}

function removeEdge(index) {
  const config = DB.getGraph();
  config.edges.splice(index, 1);
  DB.saveGraph(config);
  showToast('Edge removed', 'info');
  renderGraphSection();
}

function clearGraph() {
  if (!confirm('Clear the entire graph? This cannot be undone.')) return;
  DB.saveGraph({ nodes: [], edges: [], depot: '' });
  showToast('Graph cleared', 'warn');
  renderGraphSection();
}

function loadSampleGraph() {
  const sample = {
    depot: 'Depot',
    nodes: ['CenterA', 'CenterB', 'CenterC', 'CenterD', 'Depot'],
    edges: [
      { u: 'CenterA', v: 'CenterB', w: 5  },
      { u: 'CenterA', v: 'CenterC', w: 8  },
      { u: 'CenterB', v: 'CenterD', w: 7  },
      { u: 'CenterC', v: 'CenterD', w: 3  },
      { u: 'CenterD', v: 'Depot',   w: 6  },
      { u: 'CenterB', v: 'Depot',   w: 12 },
    ],
  };
  DB.saveGraph(sample);
  showToast('Sample graph loaded!', 'success');
  renderGraphSection();
}

function loadGraphUI() {
  renderGraphSection();
}

// ============================================================
// ROUTE OPTIMIZATION
// ============================================================
function renderRouteSection() {
  const config = DB.getGraph();
  const sel = document.getElementById('route-start-select');
  if (!sel) return;

  const nonDepot = config.nodes.filter(n => n !== config.depot);
  sel.innerHTML = '<option value="">Select starting center…</option>' +
    nonDepot.map(n => `<option value="${n}">${n}</option>`).join('');

  document.getElementById('route-output').innerHTML = '';

  // Render current graph on route page
  if (routeViz) setTimeout(() => routeViz.render(config), 50);
}

function runRouteOptimization() {
  const config = DB.getGraph();
  const start  = document.getElementById('route-start-select').value;

  if (!config.depot) { showToast('No depot configured', 'error'); return; }
  if (!start)        { showToast('Select a starting center', 'error'); return; }

  const g = new Graph();
  g.load(config);

  const connected = g.isConnected(config.depot);
  const result    = g.optimizeRoute(start, config.depot);

  // Animate on graph
  if (routeViz) routeViz.animateRoute(result.route, config);
  else if (graphViz) graphViz.animateRoute(result.route, config);

  const pathHtml = result.route.map((node, i) => {
    const isDepot = node === config.depot;
    return `
      ${i > 0 ? '<span class="route-arrow">→</span>' : ''}
      <span class="route-node ${isDepot ? 'depot-node' : ''}">${isDepot ? '🏭 ' : '📦 '}${node}</span>
    `;
  }).join('');

  document.getElementById('route-output').innerHTML = `
    <div class="alert ${connected ? 'alert-success' : 'alert-danger'}" style="margin-bottom:16px">
      ${connected ? '✅ BFS: Graph is connected' : '⚠️ BFS: Graph may not be fully connected'}
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <div class="card-header-left">
          <div class="card-header-icon">🗺️</div>
          <div class="card-title">Optimized Collection Route</div>
        </div>
        <span class="tag">Nearest Neighbor Greedy · O(V²)</span>
      </div>
      <div class="card-body">
        <div class="route-path" style="margin-bottom:16px">${pathHtml}</div>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Total Distance</div>
            <div class="stat-value">${result.totalDist}</div>
            <div class="stat-sub">kilometers</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Total Stops</div>
            <div class="stat-value">${result.route.length}</div>
            <div class="stat-sub">centers + depot</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Start Node</div>
            <div class="stat-value" style="font-size:1rem">${start}</div>
            <div class="stat-sub">collection center</div>
          </div>
        </div>
        <div style="margin-top:16px">
          <div class="card-title" style="margin-bottom:10px;font-size:0.95rem">Step-by-Step Route</div>
          <table>
            <thead><tr><th>Step</th><th>From</th><th>To</th><th>Distance (km)</th><th>Type</th></tr></thead>
            <tbody>
              ${result.steps.map((s, i) => `
                <tr>
                  <td class="mono">${i + 1}</td>
                  <td>${s.from}</td>
                  <td>${s.to === config.depot ? '🏭 ' : '📦 '}${s.to}</td>
                  <td class="mono text-primary">${s.noEdge ? '<span class="text-warn">—</span>' : s.dist}</td>
                  <td><span class="badge ${s.type === 'depot' ? 'badge-received' : 'badge-ready'}">${s.type}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ============================================================
// WASTE MANAGEMENT
// ============================================================
function renderWasteSection(filter = 'all') {
  let entries = DB.getEntries();
  if (filter !== 'all') entries = entries.filter(e => e.status.toLowerCase() === filter);
  entries = [...entries].reverse();

  const tbody = document.getElementById('waste-tbody');
  if (!tbody) return;
  if (entries.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text3)">No entries found</td></tr>';
    return;
  }
  tbody.innerHTML = entries.map(e => `
    <tr>
      <td class="mono text-primary">#${e.id}</td>
      <td>${e.sourceCenter}</td>
      <td>${e.wasteType}</td>
      <td>${e.weight} kg</td>
      <td>${e.quantity}</td>
      <td><span class="badge badge-${e.status.toLowerCase()}">${e.status}</span></td>
      <td style="font-size:11px">${e.disposalMethod}</td>
      <td>
        ${e.status === 'Ready'     ? `<button class="btn btn-outline btn-sm" onclick="receiveEntry(${e.id})">Receive</button>` : ''}
        ${e.status === 'Received'  ? `<button class="btn btn-warn btn-sm" onclick="disposeEntry(${e.id})">Dispose</button>` : ''}
        ${e.status === 'Disposed' || e.status === 'Pending' ? '<span style="color:var(--text3);font-size:11px">—</span>' : ''}
      </td>
    </tr>
  `).join('');
}

function receiveEntry(id) {
  DB.updateEntry(id, { status: 'Received', receivedAt: new Date().toISOString() });
  showToast(`Entry #${id} received at depot`, 'success');
  renderWasteSection();
  renderDashboard();
}

function disposeEntry(id) {
  const entry = DB.getEntries().find(e => e.id === id);
  if (!entry) return;
  DB.updateEntry(id, { status: 'Disposed', disposedAt: new Date().toISOString() });
  showToast(`Entry #${id} disposed — ${entry.disposalMethod}`, 'success');
  renderWasteSection();
  renderDashboard();
}

function receiveAllReady() {
  const ready = DB.getEntries().filter(e => e.status === 'Ready');
  if (ready.length === 0) { showToast('No ready entries to receive', 'warn'); return; }
  ready.forEach(e => DB.updateEntry(e.id, { status: 'Received', receivedAt: new Date().toISOString() }));
  showToast(`${ready.length} entries marked as Received`, 'success');
  renderWasteSection();
  renderDashboard();
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.waste-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.waste-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderWasteSection(btn.dataset.filter);
    });
  });
});

// ============================================================
// REPORTS
// ============================================================
function renderReport() {
  const entries = DB.getEntries();
  const config  = DB.getGraph();

  // Summary stats
  const totalW   = entries.reduce((s, e) => s + parseFloat(e.weight || 0), 0);
  const totalQ   = entries.reduce((s, e) => s + parseInt(e.quantity || 0), 0);
  const disposed = entries.filter(e => e.status === 'Disposed').length;

  document.getElementById('rep-total').textContent    = entries.length;
  document.getElementById('rep-weight').textContent   = totalW.toFixed(1) + ' kg';
  document.getElementById('rep-qty').textContent      = totalQ;
  document.getElementById('rep-disposed').textContent = disposed;

  // By center
  const centerMap = {};
  entries.forEach(e => {
    if (!centerMap[e.sourceCenter]) centerMap[e.sourceCenter] = { count: 0, weight: 0 };
    centerMap[e.sourceCenter].count++;
    centerMap[e.sourceCenter].weight += parseFloat(e.weight || 0);
  });

  const centerTable = document.getElementById('center-breakdown');
  if (centerTable) {
    centerTable.innerHTML = Object.entries(centerMap).length === 0
      ? '<tr><td colspan="3" style="text-align:center;color:var(--text3)">No data</td></tr>'
      : Object.entries(centerMap).map(([center, d]) => `
          <tr>
            <td>${center}</td>
            <td class="mono text-primary">${d.count}</td>
            <td class="mono">${d.weight.toFixed(1)} kg</td>
          </tr>
        `).join('');
  }

  // By disposal method
  const methodMap = {};
  entries.forEach(e => {
    methodMap[e.disposalMethod] = (methodMap[e.disposalMethod] || 0) + 1;
  });

  const methodTable = document.getElementById('method-breakdown');
  if (methodTable) {
    methodTable.innerHTML = Object.entries(methodMap).length === 0
      ? '<tr><td colspan="2" style="text-align:center;color:var(--text3)">No data</td></tr>'
      : Object.entries(methodMap).map(([method, count]) => `
          <tr>
            <td style="font-size:12px">${method}</td>
            <td class="mono text-primary">${count}</td>
          </tr>
        `).join('');
  }

  // Status breakdown
  const statuses = ['Pending', 'Ready', 'Received', 'Disposed'];
  const statusBar = document.getElementById('status-breakdown');
  if (statusBar && entries.length > 0) {
    statusBar.innerHTML = statuses.map(s => {
      const count = entries.filter(e => e.status === s).length;
      const pct   = Math.round((count / entries.length) * 100);
      const colors = { Pending: 'var(--warn)', Ready: 'var(--info)', Received: 'var(--primary)', Disposed: '#a78bfa' };
      return `
        <div style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px">
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--text2)">${s}</span>
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--text)">${count} (${pct}%)</span>
          </div>
          <div style="height:6px;background:var(--card2);border-radius:3px;overflow:hidden">
            <div style="height:100%;width:${pct}%;background:${colors[s]};border-radius:3px;transition:width .5s"></div>
          </div>
        </div>
      `;
    }).join('');
  } else if (statusBar) {
    statusBar.innerHTML = '<p style="color:var(--text3);font-size:12px">No data yet</p>';
  }

  // Graph summary
  const graphSummary = document.getElementById('graph-summary');
  if (graphSummary) {
    graphSummary.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Nodes</div><div class="stat-value">${config.nodes.length}</div></div>
        <div class="stat-card"><div class="stat-label">Edges</div><div class="stat-value">${config.edges.length}</div></div>
        <div class="stat-card"><div class="stat-label">Depot</div><div class="stat-value" style="font-size:1rem">${config.depot || 'Not set'}</div></div>
      </div>
    `;
  }
}

// ============================================================
// USERS
// ============================================================
function renderUsers() {
  const users = DB.getUsers().filter(u => u.role === 'center');
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  if (users.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:32px;color:var(--text3)">No center users yet</td></tr>';
    return;
  }
  tbody.innerHTML = users.map(u => {
    const entries = DB.getEntriesByCenter(u.centerName);
    return `
      <tr>
        <td>${u.username}</td>
        <td>${u.centerName}</td>
        <td>${u.email || '—'}</td>
        <td class="mono text-primary">${entries.length}</td>
      </tr>
    `;
  }).join('');
}

// ============================================================
// MODAL UTILS
// ============================================================
function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}
function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
}
