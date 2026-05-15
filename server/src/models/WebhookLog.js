const mongoose = require('mongoose');

const webhookLogSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
  url: String,
  status: { type: String, enum: ['success', 'failed'], default: 'failed' },
  attempts: { type: Number, default: 0 },
  lastError: String,
}, { timestamps: true });

module.exports = mongoose.model('WebhookLog', webhookLogSchema);