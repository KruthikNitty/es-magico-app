const router = require('express').Router();
const Task = require('../models/Task');
const TaskVersion = require('../models/TaskVersion');
const Project = require('../models/Project');
const auth = require('../middleware/auth');
const audit = require('../services/auditService');
const { hasCycle } = require('../utils/cycleDetection');
const { computeExecution } = require('../services/executionService');
const { runSimulation } = require('../services/simulationService');
const { broadcast } = require('../websocket/wsHandler');
const { triggerWebhook } = require('../services/webhookService');

// Middleware — check user is member of project
const isMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.projectId);
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const member = project.members.map(m => m.toString()).includes(req.user.id);
    if (!member) return res.status(403).json({ error: 'Access denied' });

    req.project = project;
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ─── TASK CRUD ────────────────────────────────────────────────

// POST /api/projects/:projectId/tasks
router.post('/:projectId/tasks', auth, isMember, async (req, res) => {
  try {
    const {
      title, description, priority, estimatedHours,
      dependencies, resourceTag, maxRetries
    } = req.body;

    if (!title || !estimatedHours)
      return res.status(400).json({ error: 'title and estimatedHours required' });

    // Cycle detection
    const allTasks = await Task.find({ project: req.params.projectId });

    if (dependencies?.length) {
      const tempId = 'new_task_placeholder';
      const fakeTask = { _id: tempId, dependencies: [] };
      const cycle = hasCycle(tempId, dependencies, [...allTasks, fakeTask]);
      if (cycle)
        return res.status(400).json({ error: 'Cyclic dependency detected' });
    }

    const task = await Task.create({
      project: req.params.projectId,
      title, description,
      priority: priority || 3,
      estimatedHours,
      dependencies: dependencies || [],
      resourceTag,
      maxRetries: maxRetries || 3,
      createdBy: req.user.id,
    });

    // Save initial version
    await TaskVersion.create({
      task: task._id,
      versionNumber: 1,
      snapshot: task.toObject(),
      updatedBy: req.user.id,
    });

    await audit.log(req.user.id, 'task_created', 'Task', task._id, { title });

    broadcast(req.params.projectId, { type: 'task_created', task });

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/:projectId/tasks
router.get('/:projectId/tasks', auth, isMember, async (req, res) => {
  try {
    const tasks = await Task.find({ project: req.params.projectId })
      .populate('dependencies', 'title status')
      .populate('createdBy', 'name');
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/:projectId/tasks/:taskId
router.get('/:projectId/tasks/:taskId', auth, isMember, async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.taskId,
      project: req.params.projectId
    }).populate('dependencies', 'title status');

    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/projects/:projectId/tasks/:taskId
router.patch('/:projectId/tasks/:taskId', auth, isMember, async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.taskId,
      project: req.params.projectId
    });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const { versionNumber, dependencies, status, ...updates } = req.body;

    // ── Optimistic concurrency check ──
    if (versionNumber === undefined)
      return res.status(400).json({ error: 'versionNumber required for updates' });

    if (task.versionNumber !== versionNumber) {
      return res.status(409).json({
        error: 'Version conflict — task was updated by someone else',
        currentVersion: task.versionNumber,
        latestTask: task,
      });
    }

    // ── Dependency cycle check ──
    if (dependencies !== undefined) {
      const allTasks = await Task.find({ project: req.params.projectId });
      if (hasCycle(task._id.toString(), dependencies, allTasks)) {
        await audit.log(req.user.id, 'dependency_rejected', 'Task', task._id, { dependencies });
        return res.status(400).json({ error: 'Cyclic dependency detected' });
      }
      task.dependencies = dependencies;
    }

    // ── Status transition rules ──
    if (status && status !== task.status) {
      if (status === 'Running') {
        // All deps must be Completed
        const deps = await Task.find({ _id: { $in: task.dependencies } });
        const allDone = deps.every(d => d.status === 'Completed');
        if (!allDone)
          return res.status(400).json({ error: 'All dependencies must be Completed before Running' });

        // No running task with same resourceTag
        if (task.resourceTag) {
          const conflict = await Task.findOne({
            project: req.params.projectId,
            resourceTag: task.resourceTag,
            status: 'Running',
            _id: { $ne: task._id }
          });
          if (conflict)
            return res.status(400).json({
              error: `Resource conflict: task "${conflict.title}" is already using resourceTag "${task.resourceTag}"`
            });
        }
      }

      // Retry logic
      if (status === 'Running' && task.status === 'Failed') {
        if (task.retryCount >= task.maxRetries)
          return res.status(400).json({ error: 'Max retries reached' });
        task.retryCount += 1;
        await audit.log(req.user.id, 'task_retry', 'Task', task._id, {
          retryCount: task.retryCount
        });
        broadcast(req.params.projectId, { type: 'retry_attempted', taskId: task._id });
      }

      task.status = status;
      await audit.log(req.user.id, 'task_status_changed', 'Task', task._id, {
        from: task.status, to: status
      });

      // Trigger webhook on completion
      if (status === 'Completed' && req.project.webhookUrl) {
        triggerWebhook(req.project, task);
      }
    }

    // Apply remaining updates
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) task[key] = updates[key];
    });

    task.versionNumber += 1;
    await task.save();

    // Save version snapshot
    await TaskVersion.create({
      task: task._id,
      versionNumber: task.versionNumber,
      snapshot: task.toObject(),
      updatedBy: req.user.id,
    });

    await audit.log(req.user.id, 'task_updated', 'Task', task._id, {
      versionNumber: task.versionNumber
    });

    broadcast(req.params.projectId, { type: 'task_updated', task });

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/projects/:projectId/tasks/:taskId
router.delete('/:projectId/tasks/:taskId', auth, isMember, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.taskId,
      project: req.params.projectId
    });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Remove this task from other tasks' dependencies
    await Task.updateMany(
      { project: req.params.projectId },
      { $pull: { dependencies: task._id } }
    );

    await audit.log(req.user.id, 'task_deleted', 'Task', task._id, { title: task.title });
    broadcast(req.params.projectId, { type: 'task_deleted', taskId: task._id });

    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/projects/:projectId/tasks/:taskId/history
router.get('/:projectId/tasks/:taskId/history', auth, isMember, async (req, res) => {
  try {
    const history = await TaskVersion.find({ task: req.params.taskId })
      .sort({ versionNumber: 1 })
      .populate('updatedBy', 'name');
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── EXECUTION PLAN ──────────────────────────────────────────

// POST /api/projects/:projectId/compute-execution
router.post('/:projectId/compute-execution', auth, isMember, async (req, res) => {
  try {
    const tasks = await Task.find({ project: req.params.projectId });
    const result = computeExecution(tasks);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── SIMULATION ──────────────────────────────────────────────

// POST /api/projects/:projectId/simulate
router.post('/:projectId/simulate', auth, isMember, async (req, res) => {
  try {
    const { availableHours, failedTaskIds = [] } = req.body;
    if (!availableHours)
      return res.status(400).json({ error: 'availableHours required' });

    const tasks = await Task.find({ project: req.params.projectId });
    const result = runSimulation(tasks, availableHours, failedTaskIds);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;   // ← THIS was missing