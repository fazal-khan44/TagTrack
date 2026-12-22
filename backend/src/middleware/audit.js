import { AuditLog } from '../models/AuditLog.js';

export async function logAudit({
  shopId = null,
  actorId = null,
  actorRole = 'SYSTEM',
  action,
  entityType,
  entityId = '',
  metadata = {},
  ip = '',
}) {
  try {
    await AuditLog.create({
      shopId,
      actorId,
      actorRole,
      action,
      entityType,
      entityId: String(entityId || ''),
      metadata,
      ip,
    });
  } catch (err) {
    console.error('[AUDIT_LOG_ERROR]', err.message);
  }
}
