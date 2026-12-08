import React, { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { Download, History, Search, ShieldCheck } from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase';
import { DEMO_AUDIT_SYNC_EVENT, readDemoAuditLogs } from '../demoData';
import type { AuditActionType, AuditLogEntry } from '../types';

interface SystemAuditLogPanelProps {
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const SystemAuditLogPanel: React.FC<SystemAuditLogPanelProps> = ({
  onShowToast,
}) => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<'All' | AuditActionType>('All');

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      const loadLocal = () => {
        const sorted = readDemoAuditLogs().sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setLogs(sorted);
        setLoading(false);
      };
      loadLocal();
      window.addEventListener(DEMO_AUDIT_SYNC_EVENT, loadLocal);
      return () => window.removeEventListener(DEMO_AUDIT_SYNC_EVENT, loadLocal);
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, 'audit_logs'),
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
        console.error('Error listening to audit_logs:', error);
        onShowToast('Failed to load System Audit Logs.', 'error');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [onShowToast]);

  const filteredLogs = logs.filter((entry) => {
    const matchesAction =
      actionFilter === 'All' || entry.actionType === actionFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      entry.actorName.toLowerCase().includes(q) ||
      entry.actorEmail.toLowerCase().includes(q) ||
      entry.actorStaffId.toLowerCase().includes(q) ||
      entry.targetStudentName.toLowerCase().includes(q) ||
      entry.targetRollNo.toLowerCase().includes(q) ||
      entry.clearanceId.toLowerCase().includes(q) ||
      entry.department.toLowerCase().includes(q) ||
      entry.remarkDetails.toLowerCase().includes(q);
    return matchesAction && matchesQuery;
  });

  const handleExportAuditCsv = () => {
    if (filteredLogs.length === 0) {
      onShowToast('No audit log entries match your current filter.', 'info');
      return;
    }

    const esc = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
    const headers = [
      'Timestamp',
      'Action Type',
      'Actor Name',
      'Actor Role',
      'Actor ID',
      'Actor Email',
      'Department',
      'Target Name',
      'Target Roll/Staff ID',
      'Clearance ID',
      'Remark / Details',
    ];

    const rows = filteredLogs.map((entry) =>
      [
        new Date(entry.timestamp).toLocaleString(),
        entry.actionType,
        entry.actorName,
        entry.actorRole,
        entry.actorStaffId,
        entry.actorEmail,
        entry.department,
        entry.targetStudentName,
        entry.targetRollNo,
        entry.clearanceId,
        entry.remarkDetails,
      ]
        .map(esc)
        .join(',')
    );

    const csv = `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `university-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onShowToast(`Exported ${filteredLogs.length} audit log record(s) to CSV.`, 'success');
  };

  const getBadgeStyle = (action: AuditActionType) => {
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
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="erp-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-slate-950 text-indigo-300 flex items-center justify-center shrink-0">
            <History className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900">
                Master System Audit Log
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="h-3 w-3" />
                Immutable Append-Only
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Tamper-proof ledger tracking every approval, rejection, proof upload, and staff change
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportAuditCsv}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-4 py-2.5 transition-colors shrink-0"
        >
          <Download className="h-4 w-4" />
          Export Audit CSV
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="erp-card rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by actor, student name, roll no, staff ID, clearance ID, or remark..."
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as 'All' | AuditActionType)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="All">All Actions ({logs.length})</option>
          <option value="CREATED">CREATED</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="RE_REQUESTED">RE_REQUESTED</option>
          <option value="STAFF_PROVISIONED">STAFF_PROVISIONED</option>
        </select>
      </div>

      {/* Master Audit Table */}
      <div className="erp-card rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading master audit logs...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No audit log entries match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                  <th className="py-3 px-4 font-semibold">Actor (Who)</th>
                  <th className="py-3 px-4 font-semibold">Target &amp; ID</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Details / Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredLogs.map((entry) => (
                  <tr key={entry.id} className="even:bg-slate-50/40 hover:bg-indigo-50/35 transition-colors duration-150">
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${getBadgeStyle(
                          entry.actionType
                        )}`}
                      >
                        {entry.actionType}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{entry.actorName}</p>
                      <p className="text-[11px] text-slate-500">
                        {entry.actorRole.toUpperCase()} · {entry.actorStaffId}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">
                        {entry.targetStudentName} ({entry.targetRollNo})
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {entry.clearanceId}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                      {entry.department}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs">
                      {entry.remarkDetails}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
