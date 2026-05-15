const AuditLog = require('../models/AuditLog');

const log = async (actor, action, entity, entityId, metadata = {}) => {
  try {
    await AuditLog.create({ actor, action, entity, entityId, metadata });
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
};

module.exports = { log };