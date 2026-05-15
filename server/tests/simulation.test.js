const { runSimulation } = require('../src/services/simulationService');

const makeTask = (id, deps, priority, hours, status = 'Pending') => ({
  _id: id,
  title: `Task ${id}`,
  dependencies: deps,
  priority,
  estimatedHours: hours,
  status,
  createdAt: new Date(),
});

describe('Simulation Logic', () => {
  test('selects tasks that fit within available hours', () => {
    const tasks = [
      makeTask('A', [], 5, 2),
      makeTask('B', [], 4, 3),
      makeTask('C', [], 3, 4),
    ];
    const result = runSimulation(tasks, 5, []);
    const ids = result.selectedTasks.map(t => t.id);
    expect(result.hoursUsed).toBeLessThanOrEqual(5);
    expect(ids).toContain('A');
    expect(ids).toContain('B');
  });

  test('skips tasks that exceed remaining hours', () => {
    const tasks = [
      makeTask('A', [], 5, 3),
      makeTask('B', [], 4, 3),
    ];
    const result = runSimulation(tasks, 4, []);
    expect(result.selectedTasks.length).toBe(1);
    expect(result.skippedTasks.length).toBe(1);
  });

  test('excludes explicitly failed task IDs', () => {
    const tasks = [
      makeTask('A', [], 5, 2),
      makeTask('B', [], 4, 2),
    ];
    const result = runSimulation(tasks, 10, ['A']);
    const ids = result.selectedTasks.map(t => t.id);
    expect(ids).not.toContain('A');
  });

  test('blocks dependents of failed tasks', () => {
    const tasks = [
      makeTask('A', [], 5, 2),
      makeTask('B', ['A'], 4, 2),
    ];
    const result = runSimulation(tasks, 10, ['A']);
    const blockedIds = result.blockedTasks.map(t => t.id);
    expect(blockedIds).toContain('B');
  });

  test('computes correct totalPriorityScore', () => {
    const tasks = [
      makeTask('A', [], 5, 2),
      makeTask('B', [], 3, 2),
    ];
    const result = runSimulation(tasks, 10, []);
    expect(result.totalPriorityScore).toBe(8);
  });

  test('only selects Pending tasks with all deps Completed', () => {
    const tasks = [
      makeTask('A', [], 5, 2, 'Completed'),
      makeTask('B', ['A'], 4, 2, 'Pending'),
    ];
    const result = runSimulation(tasks, 10, []);
    const ids = result.selectedTasks.map(t => t.id);
    expect(ids).toContain('B');
    expect(ids).not.toContain('A');
  });
});