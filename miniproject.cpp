#include <iostream>
#include <vector>
#include <map>
#include <queue>
#include <limits.h>
using namespace std;

//////////////////////////////////////
// 🌐 GRAPH CLASS
//////////////////////////////////////

class Graph {
private:
    map<string, vector<pair<string, int>>> adjacencyList;

public:
    void addNode(const string& node) {
        if (adjacencyList.find(node) == adjacencyList.end())
            adjacencyList[node] = {};
    }

    void addEdge(const string& u, const string& v, int w) {
        if (w <= 0) {
            cout << "Invalid distance!\n";
            return;
        }
        adjacencyList[u].push_back({v, w});
        adjacencyList[v].push_back({u, w});
    }

    bool isConnected(const string& start) {
        map<string, bool> visited;
        queue<string> q;

        q.push(start);
        visited[start] = true;

        while (!q.empty()) {
            string curr = q.front();
            q.pop();

            for (auto nbr : adjacencyList[curr]) {
                if (!visited[nbr.first]) {
                    visited[nbr.first] = true;
                    q.push(nbr.first);
                }
            }
        }

        for (auto node : adjacencyList)
            if (!visited[node.first])
                return false;

        return true;
    }

    string findNearest(string current, map<string, bool>& visited, int& dist) {
        int minDist = INT_MAX;
        string next = "";

        for (auto nbr : adjacencyList[current]) {
            if (!visited[nbr.first] && nbr.second < minDist) {
                minDist = nbr.second;
                next = nbr.first;
            }
        }

        dist = minDist;
        return next;
    }

    pair<vector<string>, int> optimizeRoute(string start, string depot) {
        vector<string> route;
        map<string, bool> visited;

        if (adjacencyList.find(start) == adjacencyList.end()) {
            cout << "Invalid start node!\n";
            return {route, 0};
        }

        string current = start;
        int total = 0;

        route.push_back(current);
        visited[current] = true;

        while (current != depot) {
            int dist;
            string next = findNearest(current, visited, dist);

            if (next == "" || next == depot)
                break;

            route.push_back(next);
            total += dist;
            visited[next] = true;
            current = next;
        }

        // Move to depot once
        if (current != depot) {
            for (auto nbr : adjacencyList[current]) {
                if (nbr.first == depot) {
                    route.push_back(depot);
                    total += nbr.second;
                    break;
                }
            }
        }

        return {route, total};
    }
};

//////////////////////////////////////
// 🌳 TREE CLASS (UPDATED)
//////////////////////////////////////

struct TreeNode {
    string data;
    vector<TreeNode*> children;

    TreeNode(string val) {
        data = val;
    }
};

class Tree {
private:
    TreeNode* root;

    bool traverseTree(TreeNode* node, string waste, string category) {
        if (!node) return false;

        if (node->children.empty() && node->data == waste) {

            cout << "Category: " << category << " → ";

            if (category == "Small Electronics")
                cout << "Recycle\n";
            else if (category == "Large Electronics")
                cout << "Special Handling\n";
            else if (category == "Hazardous Electronics")
                cout << "Hazard Disposal\n";
            else if (category == "IT Equipment")
                cout << "Data Destruction & Recycling\n";
            else if (category == "Household Appliances")
                cout << "Reuse / Scrap Processing\n";
            else if (category == "Medical Devices")
                cout << "Safe Medical Disposal\n";
            else if (category == "Lighting Equipment")
                cout << "Eco-friendly Disposal\n";

            return true;
        }

        for (auto child : node->children) {
            if (traverseTree(child, waste, node->data))
                return true;
        }

        return false;
    }

public:
    Tree() {
        root = new TreeNode("E-Waste");

        TreeNode* small = new TreeNode("Small Electronics");
        TreeNode* large = new TreeNode("Large Electronics");
        TreeNode* hazardous = new TreeNode("Hazardous Electronics");
        TreeNode* it = new TreeNode("IT Equipment");
        TreeNode* home = new TreeNode("Household Appliances");
        TreeNode* medical = new TreeNode("Medical Devices");
        TreeNode* lighting = new TreeNode("Lighting Equipment");

        root->children = {small, large, hazardous, it, home, medical, lighting};

        small->children = {
            new TreeNode("Mobile"),
            new TreeNode("Tablet"),
            new TreeNode("Charger"),
            new TreeNode("Earphones"),
            new TreeNode("Smartwatch")
        };

        large->children = {
            new TreeNode("TV"),
            new TreeNode("Refrigerator"),
            new TreeNode("WashingMachine")
        };

        hazardous->children = {
            new TreeNode("Battery"),
            new TreeNode("Circuit"),
            new TreeNode("FluorescentLamp")
        };

        it->children = {
            new TreeNode("Laptop"),
            new TreeNode("Desktop"),
            new TreeNode("Printer"),
            new TreeNode("Keyboard"),
            new TreeNode("Mouse")
        };

        home->children = {
            new TreeNode("Microwave"),
            new TreeNode("Fan"),
            new TreeNode("AirConditioner"),
            new TreeNode("Heater")
        };

        medical->children = {
            new TreeNode("Thermometer"),
            new TreeNode("BPMonitor"),
            new TreeNode("Glucometer")
        };

        lighting->children = {
            new TreeNode("LED"),
            new TreeNode("TubeLight"),
            new TreeNode("Bulb")
        };
    }

    void classify(string waste) {
        if (!traverseTree(root, waste, "E-Waste"))
            cout << "Unknown Waste → Manual Sorting\n";
    }
};

//////////////////////////////////////
// 🖥️ UI CLASS
//////////////////////////////////////

class UI {
public:
    void displayResults(vector<string> route, int total, bool connected) {
        cout << "\nConnectivity Status: "
             << (connected ? "Connected" : "Not Connected") << endl;

        cout << "Optimized Route: ";
        for (int i = 0; i < route.size(); i++) {
            cout << route[i];
            if (i != route.size() - 1)
                cout << " -> ";
        }

        cout << "\nTotal Distance: " << total << endl;
    }
};

//////////////////////////////////////
// 🚀 MAIN FUNCTION
//////////////////////////////////////

int main() {
    Graph g;
    Tree t;
    UI ui;

    int n, e;
    string node, u, v, depot;

    cout << "\n--- E-Waste Collection System ---\n";

    cout << "Enter number of collection centers: ";
    cin >> n;

    if (n <= 0) {
        cout << "No centers available!\n";
        return 0;
    }

    cout << "Enter names of collection centers:\n";
    for (int i = 0; i < n; i++) {
        cin >> node;
        g.addNode(node);
    }

    cout << "Enter depot name: ";
    cin >> depot;
    g.addNode(depot);

    cout << "Enter number of connections: ";
    cin >> e;

    cout << "Enter edges (source destination distance):\n";
    for (int i = 0; i < e; i++) {
        int w;
        cin >> u >> v >> w;
        g.addEdge(u, v, w);
    }

    bool connected = g.isConnected(depot);

    string start;
    cout << "Enter starting center: ";
    cin >> start;

    auto result = g.optimizeRoute(start, depot);

    ui.displayResults(result.first, result.second, connected);

    int wCount;
    cout << "\nEnter number of waste items: ";
    cin >> wCount;

    string waste;
    for (int i = 0; i < wCount; i++) {
        cout << "Enter waste type: ";
        cin >> waste;
        t.classify(waste);
    }

    return 0;
}