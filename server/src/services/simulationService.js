const runSimulation = (tasks, availableHours, failedTaskIds = []) => {
  const failedSet = new Set(failedTaskIds.map(id => id.toString()));

  const taskMap = {};
  tasks.forEach(t => taskMap[t._id.toString()] = t);

  // Mark explicitly failed + propagate blocked
  const blockedIds = new Set();
  tasks.forEach(t => {
    if (t.status === 'Blocked' || t.status === 'Failed' || failedSet.has(t._id.toString())) {
      blockedIds.add(t._id.toString());
    }
  });

  let changed = true;
  while (changed) {
    changed = false;
    for (const task of tasks) {
      if (blockedIds.has(task._id.toString())) continue;
      const depBlocked = task.dependencies.some(d => blockedIds.has(d.toString()));
      if (depBlocked) { blockedIds.add(task._id.toString()); changed = true; }
    }
  }

  // Eligible: Pending, not blocked, all deps Completed
  const eligible = tasks.filter(t => {
    if (t.status !== 'Pending') return false;
    if (blockedIds.has(t._id.toString())) return false;
    return t.dependencies.every(dep => {
      const d = taskMap[dep.toString()];
      return d && d.status === 'Completed';
    });
  });

  // Sort: priority desc, estimatedHours asc, createdAt asc
  eligible.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.estimatedHours !== b.estimatedHours) return a.estimatedHours - b.estimatedHours;
    return new Date(a.createdAt) - new Date(b.createdAt);
  });

  const selectedTasks = [];
  const skippedTasks = [];
  let hoursUsed = 0;

  for (const task of eligible) {
    if (hoursUsed + task.estimatedHours <= availableHours) {
      selectedTasks.push(task);
      hoursUsed += task.estimatedHours;
    } else {
      skippedTasks.push(task);
    }
  }

  const blockedTasks = tasks.filter(t => blockedIds.has(t._id.toString()));
  const totalPriorityScore = selectedTasks.reduce((sum, t) => sum + t.priority, 0);

  return {
    executionOrder: selectedTasks.map(t => t.title),
    selectedTasks: selectedTasks.map(t => ({
      id: t._id, title: t.title,
      priority: t.priority, estimatedHours: t.estimatedHours
    })),
    blockedTasks: blockedTasks.map(t => ({ id: t._id, title: t.title })),
    skippedTasks: skippedTasks.map(t => ({ id: t._id, title: t.title, estimatedHours: t.estimatedHours })),
    totalPriorityScore,
    hoursUsed,
  };
};

module.exports = { runSimulation };