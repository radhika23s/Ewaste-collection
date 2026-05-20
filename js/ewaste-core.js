/**
 * ewaste-core.js
 * Graph class: Adjacency list, BFS, Nearest Neighbor Greedy
 * Tree class:  E-Waste classification hierarchy
 */

// ============================================================
// GRAPH CLASS
// ============================================================
class Graph {
  constructor() {
    this.adj = {}; // { node: [{to, weight}] }
  }

  load(config) {
    this.adj = {};
    config.nodes.forEach(n => this.addNode(n));
    config.edges.forEach(e => this._addEdgeInternal(e.u, e.v, e.w));
  }

  addNode(name) {
    if (!this.adj[name]) this.adj[name] = [];
  }

  _addEdgeInternal(u, v, w) {
    if (!this.adj[u] || !this.adj[v]) return;
    this.adj[u].push({ to: v, weight: w });
    this.adj[v].push({ to: u, weight: w });
  }

  nodeExists(name) {
    return !!this.adj[name];
  }

  getNodes() {
    return Object.keys(this.adj);
  }

  getEdges() {
    const seen = new Set();
    const edges = [];
    for (const [u, nbrs] of Object.entries(this.adj)) {
      for (const { to: v, weight: w } of nbrs) {
        const key = [u, v].sort().join('|');
        if (!seen.has(key)) {
          seen.add(key);
          edges.push({ u, v, w });
        }
      }
    }
    return edges;
  }

  // BFS connectivity check from depot
  isConnected(depot) {
    const nodes = this.getNodes();
    if (nodes.length === 0) return false;
    if (!this.adj[depot]) return false;

    const visited = new Set();
    const queue = [depot];
    visited.add(depot);

    while (queue.length > 0) {
      const curr = queue.shift();
      for (const { to } of this.adj[curr]) {
        if (!visited.has(to)) {
          visited.add(to);
          queue.push(to);
        }
      }
    }
    return nodes.every(n => visited.has(n));
  }

  // Find nearest unvisited neighbor of current
  _findNearest(current, visited) {
    let minDist = Infinity;
    let next = null;
    for (const { to, weight } of this.adj[current] || []) {
      if (!visited.has(to) && weight < minDist) {
        minDist = weight;
        next = to;
      }
    }
    return { node: next, dist: minDist };
  }

  /**
   * Nearest Neighbor Greedy Route Optimization
   * - Start at 'start'
   * - Repeatedly visit nearest unvisited node (excluding depot)
   * - End at depot
   * - O(V²) time, O(V+E) space
   */
  optimizeRoute(start, depot) {
    const steps = []; // [{from, to, dist}]
    const route = [start];
    const visited = new Set([depot]); // depot reserved for last
    visited.add(start);

    let current = start;
    let totalDist = 0;

    if (!this.adj[start]) return { route: [], totalDist: 0, steps: [], error: 'Start node not found' };
    if (!this.adj[depot]) return { route: [], totalDist: 0, steps: [], error: 'Depot not found' };

    // Visit all non-depot nodes greedily
    while (true) {
      const { node: next, dist } = this._findNearest(current, visited);
      if (!next) break;
      steps.push({ from: current, to: next, dist, type: 'center' });
      route.push(next);
      totalDist += dist;
      visited.add(next);
      current = next;
    }

    // Final move to depot
    const depotEdge = (this.adj[current] || []).find(e => e.to === depot);
    if (depotEdge) {
      steps.push({ from: current, to: depot, dist: depotEdge.weight, type: 'depot' });
      route.push(depot);
      totalDist += depotEdge.weight;
    } else {
      // Try to find depot via any path (direct hop)
      steps.push({ from: current, to: depot, dist: 0, type: 'depot', noEdge: true });
      route.push(depot);
    }

    return { route, totalDist, steps };
  }
}


// ============================================================
// TREE CLASS — E-Waste Classification
// ============================================================
class WasteTree {
  constructor() {
    this.root = this._build();
  }

  _node(name, children = []) {
    return { name, children };
  }

  _build() {
    return this._node('E-Waste', [
      this._node('Small Electronics', [
        this._node('Mobile'), this._node('Tablet'),
        this._node('Charger'), this._node('Earphones'),
        this._node('Smartwatch'),
      ]),
      this._node('Large Electronics', [
        this._node('TV'), this._node('Refrigerator'),
        this._node('WashingMachine'),
      ]),
      this._node('Hazardous Electronics', [
        this._node('Battery'), this._node('Circuit'),
        this._node('FluorescentLamp'),
      ]),
      this._node('IT Equipment', [
        this._node('Laptop'), this._node('Desktop'),
        this._node('Printer'), this._node('Keyboard'),
        this._node('Mouse'),
      ]),
      this._node('Household Appliances', [
        this._node('Microwave'), this._node('Fan'),
        this._node('AirConditioner'), this._node('Heater'),
      ]),
      this._node('Medical Devices', [
        this._node('Thermometer'), this._node('BPMonitor'),
        this._node('Glucometer'),
      ]),
      this._node('Lighting Equipment', [
        this._node('LED'), this._node('TubeLight'),
        this._node('Bulb'),
      ]),
    ]);
  }

  _categoryMethod(cat) {
    const map = {
      'Small Electronics':     { method: 'Recycle',                       icon: '♻️', color: '#22c55e' },
      'Large Electronics':     { method: 'Special Handling',              icon: '🔧', color: '#22d3ee' },
      'Hazardous Electronics': { method: 'Hazard Disposal',               icon: '☣️', color: '#f43f5e' },
      'IT Equipment':          { method: 'Data Destruction & Recycling',  icon: '💾', color: '#a78bfa' },
      'Household Appliances':  { method: 'Reuse / Scrap Processing',      icon: '🏭', color: '#f59e0b' },
      'Medical Devices':       { method: 'Safe Medical Disposal',         icon: '🏥', color: '#34d399' },
      'Lighting Equipment':    { method: 'Eco-friendly Disposal',         icon: '💡', color: '#fbbf24' },
    };
    return map[cat] || { method: 'Manual Sorting', icon: '❓', color: '#6b7280' };
  }

  // DFS search — returns {category, method, icon, color} or null
  _search(node, target, parentCat) {
    const cat = node.children.length > 0 ? node.name : parentCat;
    if (node.children.length === 0 && node.name === target) {
      return { category: parentCat, ...this._categoryMethod(parentCat) };
    }
    for (const child of node.children) {
      const res = this._search(child, target, cat);
      if (res) return res;
    }
    return null;
  }

  classify(wasteType) {
    const result = this._search(this.root, wasteType, null);
    return result || { category: 'Unknown', method: 'Manual Sorting', icon: '❓', color: '#6b7280' };
  }

  getTree() {
    return this.root;
  }

  // Return flat list of all leaf (waste item) names
  getAllItems() {
    const items = [];
    const walk = node => {
      if (node.children.length === 0) { items.push(node.name); return; }
      node.children.forEach(walk);
    };
    this.root.children.forEach(walk);
    return items;
  }

  getCategories() {
    return this.root.children.map(c => ({
      name: c.name,
      items: c.children.map(i => i.name),
      ...this._categoryMethod(c.name),
    }));
  }
}


// ============================================================
// GRAPH VISUALIZER — SVG-based rendering
// ============================================================
class GraphVisualizer {
  constructor(svgId) {
    this.svg = document.getElementById(svgId);
  }

  render(graphConfig) {
    if (!this.svg) return;
    const nodes = graphConfig.nodes || [];
    const edges = graphConfig.edges || [];
    const depot = graphConfig.depot;
    const svg = this.svg;

    const W = svg.parentElement.clientWidth || 600;
    const H = 340;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '';

    if (nodes.length === 0) {
      svg.innerHTML = `<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="#4a7060" font-family="IBM Plex Mono" font-size="13">No graph configured yet</text>`;
      return;
    }

    // Circular layout — depot in center, others around
    const cx = W / 2, cy = H / 2;
    const radius = Math.min(W, H) * 0.35;
    const nonDepot = nodes.filter(n => n !== depot);
    const positions = {};

    if (depot) {
      positions[depot] = { x: cx, y: cy };
    }
    nonDepot.forEach((n, i) => {
      const angle = (2 * Math.PI * i) / nonDepot.length - Math.PI / 2;
      positions[n] = {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      };
    });

    // Draw edges
    const edgeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    edges.forEach(e => {
      const p1 = positions[e.u], p2 = positions[e.v];
      if (!p1 || !p2) return;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', p1.x); line.setAttribute('y1', p1.y);
      line.setAttribute('x2', p2.x); line.setAttribute('y2', p2.y);
      line.setAttribute('stroke', '#1e3d2a');
      line.setAttribute('stroke-width', '2');
      edgeGroup.appendChild(line);

      // Weight label
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      lbl.setAttribute('x', mx); lbl.setAttribute('y', my - 4);
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('fill', '#4a7060');
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-family', 'IBM Plex Mono');
      lbl.textContent = e.w + 'km';
      edgeGroup.appendChild(lbl);
    });
    svg.appendChild(edgeGroup);

    // Draw nodes
    const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    nodes.forEach(n => {
      const pos = positions[n];
      if (!pos) return;
      const isDepot = n === depot;

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'graph-node');

      // Outer glow ring
      const glow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      glow.setAttribute('cx', pos.x); glow.setAttribute('cy', pos.y);
      glow.setAttribute('r', isDepot ? 28 : 22);
      glow.setAttribute('fill', isDepot ? 'rgba(167,139,250,0.1)' : 'rgba(0,232,122,0.06)');
      glow.setAttribute('stroke', isDepot ? '#a78bfa' : '#1e3d2a');
      glow.setAttribute('stroke-width', '1');
      g.appendChild(glow);

      // Node circle
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', pos.x); circle.setAttribute('cy', pos.y);
      circle.setAttribute('r', isDepot ? 22 : 16);
      circle.setAttribute('fill', isDepot ? '#1a0f3a' : '#0a2e1a');
      circle.setAttribute('stroke', isDepot ? '#a78bfa' : '#00e87a');
      circle.setAttribute('stroke-width', '2');
      g.appendChild(circle);

      // Icon inside node
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      icon.setAttribute('x', pos.x); icon.setAttribute('y', pos.y + 5);
      icon.setAttribute('text-anchor', 'middle');
      icon.setAttribute('font-size', isDepot ? '14' : '11');
      icon.textContent = isDepot ? '🏭' : '📦';
      g.appendChild(icon);

      // Label
      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('x', pos.x);
      label.setAttribute('y', pos.y + (isDepot ? 40 : 32));
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', isDepot ? '#a78bfa' : '#00e87a');
      label.setAttribute('font-size', '10');
      label.setAttribute('font-family', 'IBM Plex Mono');
      label.setAttribute('font-weight', '500');
      // Truncate long names
      label.textContent = n.length > 10 ? n.substring(0, 10) + '…' : n;
      g.appendChild(label);

      nodeGroup.appendChild(g);
    });
    svg.appendChild(nodeGroup);
  }

  // Animate the route on the graph
  animateRoute(route, graphConfig) {
    const nodes = graphConfig.nodes || [];
    const edges = graphConfig.edges || [];
    const depot = graphConfig.depot;

    const W = this.svg.parentElement.clientWidth || 600;
    const H = 340;
    const cx = W / 2, cy = H / 2;
    const radius = Math.min(W, H) * 0.35;
    const nonDepot = nodes.filter(n => n !== depot);
    const positions = {};
    if (depot) positions[depot] = { x: cx, y: cy };
    nonDepot.forEach((n, i) => {
      const angle = (2 * Math.PI * i) / nonDepot.length - Math.PI / 2;
      positions[n] = { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
    });

    // Re-render first
    this.render(graphConfig);

    // Overlay route edges in green
    const svg = this.svg;
    for (let i = 0; i < route.length - 1; i++) {
      const p1 = positions[route[i]], p2 = positions[route[i + 1]];
      if (!p1 || !p2) continue;
      setTimeout(() => {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', p1.x); line.setAttribute('y1', p1.y);
        line.setAttribute('x2', p2.x); line.setAttribute('y2', p2.y);
        line.setAttribute('stroke', '#00e87a');
        line.setAttribute('stroke-width', '3');
        line.setAttribute('stroke-dasharray', '6,3');
        svg.appendChild(line);
      }, i * 300);
    }
  }
}
