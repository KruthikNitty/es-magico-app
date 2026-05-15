const mongoose = require('mongoose');
const crypto = require('crypto');

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  inviteToken: { type: String },
  inviteTokenExpiry: { type: Date },
  webhookUrl: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);