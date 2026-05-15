const { computeExecution } = require('../src/services/executionService');

const makeTask = (id, deps, priority, hours, status = 'Pending', createdAt = new Date()) => ({
  _id: id,
  title: `Task ${id}`,
  dependencies: deps,
  priority,
  estimatedHours: hours,
  status,
  resourceTag: null,
  createdAt,
});

describe('Execution Planning', () => {
  test('returns tasks in priority order when no deps', () => {
    const tasks = [
      makeTask('A', [], 1, 2),
      makeTask('B', [], 5, 2),
      makeTask('C', [], 3, 2),
    ];
    const { executionOrder } = computeExecution(tasks);
    expect(executionOrder[0].id).toBe('B');
    expect(executionOrder[1].id).toBe('C');
    expect(executionOrder[2].id).toBe('A');
  });

  test('respects dependencies — dep must come before dependent', () => {
    const tasks = [
      makeTask('A', [], 3, 2),
      makeTask('B', ['A'], 5, 1),
    ];
    const { executionOrder } = computeExecution(tasks);
    const ids = executionOrder.map(t => t.id);
    expect(ids.indexOf('A')).toBeLessThan(ids.indexOf('B'));
  });

  test('excludes blocked tasks from execution order', () => {
    const tasks = [
      makeTask('A', [], 3, 2, 'Blocked'),
      makeTask('B', [], 4, 1, 'Pending'),
    ];
    const { executionOrder, blockedTasks } = computeExecution(tasks);
    expect(executionOrder.map(t => t.id)).not.toContain('A');
    expect(blockedTasks.map(t => t.id)).toContain('A');
  });

  test('propagates blocked status to dependents', () => {
    const tasks = [
      makeTask('A', [], 3, 2, 'Failed'),
      makeTask('B', ['A'], 5, 1, 'Pending'),
    ];
    const { executionOrder, blockedTasks } = computeExecution(tasks);
    const blockedIds = blockedTasks.map(t => t.id);
    expect(blockedIds).toContain('A');
    expect(blockedIds).toContain('B');
    expect(executionOrder.length).toBe(0);
  });

  test('sorts by estimatedHours asc when priority is equal', () => {
    const tasks = [
      makeTask('A', [], 3, 5),
      makeTask('B', [], 3, 2),
      makeTask('C', [], 3, 8),
    ];
    const { executionOrder } = computeExecution(tasks);
    expect(executionOrder[0].id).toBe('B');
    expect(executionOrder[2].id).toBe('C');
  });
});