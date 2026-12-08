import { doc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { appendDemoAuditLog } from './demoData';
import type { AuditActionType, AuditLogEntry, User } from './types';

interface LogAuditParams {
  actor: User;
  actionType: AuditActionType;
  targetStudentName: string;
  targetRollNo: string;
  clearanceId: string;
  department: string;
  remarkDetails: string;
}

/**
 * Writes an immutable audit log entry to Firestore `audit_logs`
 * (or localStorage when running in Local Demo Mode).
 */
export async function logAuditAction(params: LogAuditParams): Promise<void> {
  const id = `audit-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const entry: AuditLogEntry = {
    id,
    timestamp: new Date().toISOString(),
    actorName: params.actor.name,
    actorRole: params.actor.role,
    actorEmail: params.actor.email,
    actorStaffId:
      params.actor.staffId || params.actor.rollNo || params.actor.uid.slice(0, 8),
    actionType: params.actionType,
    targetStudentName: params.targetStudentName,
    targetRollNo: params.targetRollNo,
    clearanceId: params.clearanceId,
    department: params.department,
    remarkDetails: params.remarkDetails,
  };

  try {
    if (!isFirebaseConfigured || !db) {
      appendDemoAuditLog(entry);
      return;
    }
    await setDoc(doc(db, 'audit_logs', id), entry);
  } catch (error) {
    // Non-blocking warning so primary workflow remains responsive while surfacing console trace
    console.error('Failed to append audit_logs entry:', error);
  }
}
