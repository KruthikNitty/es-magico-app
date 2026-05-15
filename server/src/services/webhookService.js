const axios = require('axios');
const WebhookLog = require('../models/WebhookLog');

const triggerWebhook = async (project, task, attempt = 1) => {
  if (!project.webhookUrl) return;

  const log = await WebhookLog.create({
    project: project._id,
    task: task._id,
    url: project.webhookUrl,
    attempts: attempt,
  });

  try {
    await axios.post(project.webhookUrl, {
      event: 'task_completed',
      projectId: project._id,
      task: {
        id: task._id,
        title: task.title,
        status: task.status,
        completedAt: new Date(),
      }
    }, { timeout: 5000 });

    log.status = 'success';
    await log.save();
  } catch (err) {
    log.lastError = err.message;
    log.attempts = attempt;
    await log.save();

    // Retry up to 3 times with delay
    if (attempt < 3) {
      setTimeout(() => triggerWebhook(project, task, attempt + 1), attempt * 2000);
    }
  }
};

module.exports = { triggerWebhook };