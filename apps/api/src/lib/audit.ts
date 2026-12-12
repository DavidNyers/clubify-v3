import { db } from '../db/index.js';
import { auditLogs } from '../db/schema.js';

export async function logAudit(params: {
  userId?: number | null;
  action: string;
  entityType: string;
  entityId?: number | null;
  changes?: unknown;
  ipAddress?: string | null;
}) {
  try {
    await db.insert(auditLogs).values({
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      changes: params.changes ? JSON.stringify(params.changes) : null,
      ipAddress: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}
