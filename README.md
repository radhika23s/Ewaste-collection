# ♻️ EWasteOS — E-Waste Collection & Disposal Optimization System

EWasteOS is a smart logistics and management application designed to automate, optimize, and streamline electronic waste disposal networks. Built using core algorithmic data structures, the platform manages regional collection points, optimizes transit routes to minimize costs, and categorizes incoming hardware to ensure proper ecological compliance.

This project was developed as an **Advanced Data Structures Mini Project** at *Pimpri Chinchwad College of Engineering (PCCOE)*.

---

## 🚀 Key Features

- **Graph-Based Logistics Network:** Maps collection centers and central depots as nodes connected by weighted routing channels (undirected, scalar road metrics).
- **Network Connectivity Validation:** Employs a **Breadth-First Search (BFS)** sweep algorithm to guarantee that all created nodes are actively linked to the network before calculating trips.
- **Greedy Route Optimization:** Implements a **Nearest Neighbor (NN) Greedy Pathing Algorithm** to map optimized milk-runs from collection centers back to the Central Depot, maintaining an average performance scale of $O(V^2)$.
- **Hierarchical E-Waste Tree Classification:** Leverages a **General Tree Structure** paired with structural **Depth-First Search (DFS)** routines to auto-sort user items down to specialized leaf rules (e.g., Smart Electronics, Batteries, Circuit Boards) and assign distinct processing methodologies like Scrap Metal Recovery or Hazardous Waste Isolation.
- **Dual Portal Framework:** Features full cross-platform access configurations split between **Collection Centers** (registering items, pulling local path guidelines) and **Depot Administrators** (configuring graph properties, checking system connectivity, viewing aggregated metrics).

---

## 🛠️ Architecture & Tech Stack

### Frameworks & Languages
- **Core Algorithms Back-End:** C++ (Standard Template Library map, vector, queue, limit abstractions)
- **Web Interface:** HTML5, CSS3 (Modern custom dark-mode token variables), Vanilla JavaScript (ES6+ Module Layers)
- **Data Persistence:** Local browser sandbox storage mapping (`localStorage`)

### Key Operations & Complexities
- **Graph Storage (Adjacency Lists):** Time Complexity: $O(V + E)$ | Space Complexity: $O(V + E)$
- **Route Optimizer (Greedy Loop):** Time Complexity: $O(n^2)$
- **Tree Filtering (DFS Traversal):** Time Complexity: $O(n)$ | Space Complexity: $O(h)$

---

## 📁 Repository Map

```text
├── miniproject.cpp         # C++ algorithmic prototype implementation
├── index.html              # System Login & Center user signup portal
├── center.html             # Dedicated Collection Center operation dashboard
├── depot.html              # Master Depot Administrator control panel
├── css/
│   └── style.css           # Global application styling rules & design tokens
└── js/
    ├── auth.js             # Session controls, validations, and account routing
    ├── storage.js          # Persistent data translation layer (Local DB seed)
    ├── center.js           # Collection Center UI binding & route loading
    ├── depot.js            # Admin panel dynamic graph configuration mappings
    └── ewaste-core.js      # Main JavaScript Graph and Tree class architectures
