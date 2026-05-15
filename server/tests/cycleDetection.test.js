const { hasCycle } = require('../src/utils/cycleDetection');

describe('Cycle Detection', () => {
  const mockTasks = [
    { _id: 'A', dependencies: [] },
    { _id: 'B', dependencies: ['A'] },
    { _id: 'C', dependencies: ['B'] },
  ];

  test('no cycle — straight chain A→B→C', () => {
    expect(hasCycle('D', ['C'], mockTasks)).toBe(false);
  });

  test('direct cycle — A depends on itself', () => {
    expect(hasCycle('A', ['A'], mockTasks)).toBe(true);
  });

  test('indirect cycle — C→B→A, adding A depends on C', () => {
    expect(hasCycle('A', ['C'], mockTasks)).toBe(true);
  });

  test('no cycle — independent task', () => {
    expect(hasCycle('D', ['A'], mockTasks)).toBe(false);
  });
});