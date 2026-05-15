// Computes a valid deterministic execution order
const computeExecution = (tasks) => {
  const taskMap = {};
  tasks.forEach(t => taskMap[t._id.toString()] = t);

  const blockedIds = new Set(
    tasks
      .filter(t => t.status === 'Blocked' || t.status === 'Failed')
      .map(t => t._id.toString())
  );

  // Propagate blocked: any task depending on a blocked/failed task is also blocked
  let changed = true;
  while (changed) {
    changed = false;
    for (const task of tasks) {
      if (blockedIds.has(task._id.toString())) continue;
      const depBlocked = task.dependencies.some(d => blockedIds.has(d.toString()));
      if (depBlocked) {
        blockedIds.add(task._id.toString());
        changed = true;
      }
    }
  }

  // Eligible tasks: Pending or Running, not blocked
  const eligible = tasks.filter(t =>
    (t.status === 'Pending' || t.status === 'Running') &&
    !blockedIds.has(t._id.toString())
  );

  // Topological sort (Kahn's algorithm)
  const inDegree = {};
  const adjList = {};

  eligible.forEach(t => {
    inDegree[t._id.toString()] = 0;
    adjList[t._id.toString()] = [];
  });

  const eligibleIds = new Set(eligible.map(t => t._id.toString()));

  eligible.forEach(t => {
    t.dependencies.forEach(dep => {
      const depId = dep.toString();
      if (eligibleIds.has(depId)) {
        inDegree[t._id.toString()]++;
        adjList[depId].push(t._id.toString());
      }
    });
  });

  // Sort by priority desc, estimatedHours asc, createdAt asc
  const sorted = eligible.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.estimatedHours !== b.estimatedHours) return a.estimatedHours - b.estimatedHours;
    return new Date(a.createdAt) - new Date(b.createdAt);
  });

  const queue = sorted.filter(t => inDegree[t._id.toString()] === 0);
  const executionOrder = [];

  while (queue.length) {
    const task = queue.shift();
    executionOrder.push(task);
    for (const neighborId of adjList[task._id.toString()]) {
      inDegree[neighborId]--;
      if (inDegree[neighborId] === 0) {
        const neighbor = taskMap[neighborId];
        queue.push(neighbor);
        // Re-sort queue to maintain priority order
        queue.sort((a, b) => {
          if (b.priority !== a.priority) return b.priority - a.priority;
          if (a.estimatedHours !== b.estimatedHours) return a.estimatedHours - b.estimatedHours;
          return new Date(a.createdAt) - new Date(b.createdAt);
        });
      }
    }
  }

  const blockedTasks = tasks.filter(t => blockedIds.has(t._id.toString()));

  return {
    executionOrder: executionOrder.map(t => ({
      id: t._id, title: t.title,
      priority: t.priority, estimatedHours: t.estimatedHours,
      status: t.status, resourceTag: t.resourceTag
    })),
    blockedTasks: blockedTasks.map(t => ({ id: t._id, title: t.title, status: t.status })),
    totalTasks: tasks.length,
  };
};

module.exports = { computeExecution };