import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { History, ShieldCheck, UserCheck, X } from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase';
import { DEMO_AUDIT_SYNC_EVENT, readDemoAuditLogs } from '../demoData';
import type { AuditActionType, AuditLogEntry } from '../types';

interface AuditLogDrawerProps {
  clearanceId: string;
  studentName: string;
  rollNo: string;
  onClose: () => void;
}

export const AuditLogDrawer: React.FC<AuditLogDrawerProps> = ({
  clearanceId,
  studentName,
  rollNo,
  onClose,
}) => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      const loadLocal = () => {
        const filtered = readDemoAuditLogs()
          .filter((entry) => entry.clearanceId === clearanceId)
          .sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
        setLogs(filtered);
        setLoading(false);
      };

      loadLocal();
      window.addEventListener(DEMO_AUDIT_SYNC_EVENT, loadLocal);
      return () => window.removeEventListener(DEMO_AUDIT_SYNC_EVENT, loadLocal);
    }

    setLoading(true);
    const q = query(
      collection(db, 'audit_logs'),
      where('clearanceId', '==', clearanceId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => d.data() as AuditLogEntry)
          .sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
        setLogs(items);
        setLoading(false);
      },
      (error) => {
        console.error('Error loading request audit logs:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [clearanceId]);

  const getActionBadgeStyle = (action: AuditActionType) => {
    switch (action) {
      case 'APPROVED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'REJECTED':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'RE_REQUESTED':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'STAFF_PROVISIONED':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex justify-end">
      <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col">
        {/* Drawer Header */}
        <div className="p-5 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 erp-hero-mesh text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center text-indigo-200 shrink-0">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Live Audit Trail</h3>
              <p className="text-xs text-slate-300">
                {studentName} ({rollNo}) · <span className="font-mono">{clearanceId}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 flex items-center gap-2 text-xs font-semibold text-emerald-800">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          Append-only tamper-proof ledger (edits &amp; deletes blocked by RLS)
        </div>

        {/* Timeline Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="text-sm text-slate-500 text-center py-10">
              Loading audit timeline...
            </p>
          ) : logs.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-sm font-semibold text-slate-700">
                No audit events recorded for this ID yet
              </p>
              <p className="text-xs text-slate-500">
                Every approval, rejection, proof upload, and re-request is recorded here automatically.
              </p>
            </div>
          ) : (
            <div className="relative border-l-2 border-slate-200 ml-2.5 pl-5 space-y-5">
              {logs.map((entry) => (
                <div key={entry.id} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-indigo-600 ring-4 ring-white" />
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getActionBadgeStyle(
                          entry.actionType
                        )}`}
                      >
                        {entry.actionType}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>

                    <p className="text-xs font-bold text-slate-900">
                      {entry.department}
                    </p>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {entry.remarkDetails}
                    </p>

                    <div className="pt-1.5 border-t border-slate-200/70 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                      <span>
                        <strong>{entry.actorName}</strong> ({entry.actorStaffId}) ·{' '}
                        {entry.actorEmail}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
