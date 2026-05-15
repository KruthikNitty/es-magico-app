// Returns true if adding newDeps to taskId creates a cycle
const hasCycle = (taskId, newDeps, allTasks) => {
  // Build adjacency map: taskId -> its dependencies
  const graph = {};
  for (const task of allTasks) {
    graph[task._id.toString()] = task.dependencies.map(d => d.toString());
  }
  // Override with proposed new deps
  graph[taskId.toString()] = newDeps.map(d => d.toString());

  // DFS from taskId — if we can reach taskId again, cycle exists
  const visited = new Set();

  const dfs = (current) => {
    if (current === taskId.toString()) return true;
    if (visited.has(current)) return false;
    visited.add(current);
    for (const neighbor of graph[current] || []) {
      if (dfs(neighbor)) return true;
    }
    return false;
  };

  for (const dep of newDeps.map(d => d.toString())) {
    visited.clear();
    if (dfs(dep)) return true;
  }
  return false;
};

module.exports = { hasCycle };