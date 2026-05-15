const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  title: { type: String, required: true },
  description: { type: String },
  priority: { type: Number, min: 1, max: 5, default: 3 },
  estimatedHours: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Pending', 'Running', 'Completed', 'Failed', 'Blocked'],
    default: 'Pending'
  },
  dependencies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
  resourceTag: { type: String },
  maxRetries: { type: Number, default: 3 },
  retryCount: { type: Number, default: 0 },
  versionNumber: { type: Number, default: 1 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);