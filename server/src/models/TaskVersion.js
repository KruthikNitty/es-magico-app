const mongoose = require('mongoose');

const taskVersionSchema = new mongoose.Schema({
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', required: true },
  versionNumber: Number,
  snapshot: { type: mongoose.Schema.Types.Mixed }, // full task data at that version
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('TaskVersion', taskVersionSchema);