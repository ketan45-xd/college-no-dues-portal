import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowUpDown,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Crown,
  Database,
  Download,
  History,
  Mail,
  Receipt,
  Search,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase';
import { logAuditAction } from '../auditService';
import {
  DEMO_SYNC_EVENT,
  getBulk15DemoRequests,
  getSampleSeedRequests,
  readDemoRequests,
  writeDemoRequests,
} from '../demoData';
import {
  ALL_DEPARTMENT_KEYS,
  DEPARTMENTS,
  getDepartmentLabel,
  type ApprovalStatus,
  type ClearanceRequest,
  type DepartmentKey,
  type User,
} from '../types';
import { EmailReminderModal } from './EmailReminderModal';
import { ReceiptViewerModal } from './ProofUploadModal';
import { AuditLogDrawer } from './AuditLogDrawer';
import { StaffMasterPanel } from './StaffMasterPanel';
import { SystemAuditLogPanel } from './SystemAuditLogPanel';

interface AdminDashboardProps {
  user: User;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

type SortOption = 'newest' | 'oldest' | 'rollAsc' | 'statusPendingFirst';
type ConsoleTab = 'queue' | 'staff_master' | 'audit_log';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onShowToast,
}) => {
  const isSuperAdmin = user.role === 'super_admin';
  const hasExecutiveTabs = user.role === 'hod' || isSuperAdmin;
  const departmentKey: DepartmentKey =
    user.role === 'student' || user.role === 'super_admin' ? 'hod' : user.role;
  const departmentName = isSuperAdmin
    ? 'University Executive Overview'
    : getDepartmentLabel(departmentKey);

  const [activeTab, setActiveTab] = useState<ConsoleTab>('queue');
  const [requests, setRequests] = useState<ClearanceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApprovalStatus>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [seedingMode, setSeedingMode] = useState<'none' | 'sample' | 'bulk'>('none');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Modals & Drawers
  const [rejectTarget, setRejectTarget] = useState<ClearanceRequest | null>(null);
  const [rejectRemark, setRejectRemark] = useState('');
  const [emailTarget, setEmailTarget] = useState<ClearanceRequest | null>(null);
  const [auditTarget, setAuditTarget] = useState<ClearanceRequest | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<{
    req: ClearanceRequest;
    deptKey: DepartmentKey;
  } | null>(null);

  useEffect(() => {
    setActiveTab('queue');
  }, [user.role]);

  // Real-time Firestore listener (or Local Demo Mode listener)
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      const loadLocal = () => {
        setRequests(readDemoRequests());
        setLoading(false);
      };
      loadLocal();
      window.addEventListener(DEMO_SYNC_EVENT, loadLocal);
      return () => window.removeEventListener(DEMO_SYNC_EVENT, loadLocal);
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, 'clearanceRequests'),
      (snapshot) => {
        const list: ClearanceRequest[] = snapshot.docs.map((docSnap) => ({
          ...(docSnap.data() as ClearanceRequest),
          id: docSnap.id,
        }));
        setRequests(list);
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to clearanceRequests:', error);
        onShowToast('Failed to load real-time student requests from Firestore.', 'error');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [onShowToast]);

  /** Helper to seed 4 sample or 15 bulk demo students. */
  const seedRequests = async (
    itemsToSeed: ClearanceRequest[],
    mode: 'sample' | 'bulk',
    successMessage: string
  ) => {
    setSeedingMode(mode);
    try {
      if (!isFirebaseConfigured || !db) {
        const existing = readDemoRequests();
        const existingIds = new Set(existing.map((r) => r.id));
        const merged = [
          ...existing,
          ...itemsToSeed.filter((sample) => !existingIds.has(sample.id)),
        ];
        writeDemoRequests(merged);
      } else {
        await Promise.all(
          itemsToSeed.map((sample) =>
            setDoc(doc(db!, 'clearanceRequests', sample.id), sample, {
              merge: true,
            })
          )
        );
      }
      onShowToast(successMessage, 'success');
    } catch (error) {
      const firebaseError = error as { code?: string; message?: string };
      console.error('Error seeding demo data:', {
        code: firebaseError?.code,
        message: firebaseError?.message,
        error,
      });
      onShowToast(
        `Failed to seed sample data: ${
          firebaseError?.message || 'Check Firestore permissions.'
        }`,
        'error'
      );
    } finally {
      setSeedingMode('none');
    }
  };

  /** Computes an overall status for Super Admin executive view across targeted departments. */
  const getEffectiveStatus = (req: ClearanceRequest): ApprovalStatus => {
    if (!isSuperAdmin) {
      return req.departments[departmentKey]?.status || 'Pending';
    }
    const targets =
      req.targetDepartments?.length > 0 ? req.targetDepartments : ALL_DEPARTMENT_KEYS;
    const statuses = targets.map((k) => req.departments[k]?.status || 'Pending');
    if (statuses.includes('Rejected')) return 'Rejected';
    if (statuses.every((s) => s === 'Approved')) return 'Approved';
    return 'Pending';
  };

  /** Approves a student's clearance for this admin's department. */
  const handleApprove = async (studentRequest: ClearanceRequest) => {
    if (isSuperAdmin) return;
    setUpdatingId(studentRequest.id);

    const existing = studentRequest.departments[departmentKey];
    const updatedDept = {
      status: 'Approved' as ApprovalStatus,
      remark: `Cleared by ${departmentName}.`,
      updatedAt: new Date().toISOString(),
      updatedBy: user.name,
      updatedByRole: user.role,
      ...(existing?.proofImage ? { proofImage: existing.proofImage } : {}),
      ...(existing?.transactionId ? { transactionId: existing.transactionId } : {}),
      ...(existing?.proofUploadedAt
        ? { proofUploadedAt: existing.proofUploadedAt }
        : {}),
    };

    try {
      if (!isFirebaseConfigured || !db) {
        const all = readDemoRequests();
        const updated = all.map((item) =>
          item.id === studentRequest.id
            ? {
                ...item,
                departments: {
                  ...item.departments,
                  [departmentKey]: updatedDept,
                },
              }
            : item
        );
        writeDemoRequests(updated);
      } else {
        await updateDoc(doc(db, 'clearanceRequests', studentRequest.id), {
          [`departments.${departmentKey}`]: updatedDept,
        });
      }

      await logAuditAction({
        actor: user,
        actionType: 'APPROVED',
        targetStudentName: studentRequest.studentName,
        targetRollNo: studentRequest.rollNo,
        clearanceId: studentRequest.clearanceId,
        department: departmentName,
        remarkDetails: updatedDept.remark,
      });

      onShowToast(
        `Approved ${studentRequest.studentName} (${studentRequest.rollNo}).`,
        'success'
      );
    } catch (error) {
      console.error('Error approving clearance:', error);
      onShowToast('Failed to approve request. Please try again.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const openRejectModal = (studentRequest: ClearanceRequest) => {
    setRejectTarget(studentRequest);
    setRejectRemark('');
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || isSuperAdmin) return;

    const trimmedRemark = rejectRemark.trim();
    if (!trimmedRemark) {
      onShowToast('Please enter a short remark explaining why dues are pending.', 'error');
      return;
    }

    setUpdatingId(rejectTarget.id);
    const existing = rejectTarget.departments[departmentKey];
    const updatedDept = {
      status: 'Rejected' as ApprovalStatus,
      remark: trimmedRemark,
      updatedAt: new Date().toISOString(),
      updatedBy: user.name,
      updatedByRole: user.role,
      ...(existing?.proofImage ? { proofImage: existing.proofImage } : {}),
      ...(existing?.transactionId ? { transactionId: existing.transactionId } : {}),
      ...(existing?.proofUploadedAt
        ? { proofUploadedAt: existing.proofUploadedAt }
        : {}),
    };

    try {
      if (!isFirebaseConfigured || !db) {
        const all = readDemoRequests();
        const updated = all.map((item) =>
          item.id === rejectTarget.id
            ? {
                ...item,
                departments: {
                  ...item.departments,
                  [departmentKey]: updatedDept,
                },
              }
            : item
        );
        writeDemoRequests(updated);
      } else {
        await updateDoc(doc(db, 'clearanceRequests', rejectTarget.id), {
          [`departments.${departmentKey}`]: updatedDept,
        });
      }

      await logAuditAction({
        actor: user,
        actionType: 'REJECTED',
        targetStudentName: rejectTarget.studentName,
        targetRollNo: rejectTarget.rollNo,
        clearanceId: rejectTarget.clearanceId,
        department: departmentName,
        remarkDetails: trimmedRemark,
      });

      onShowToast(
        `Rejected ${rejectTarget.studentName} (${rejectTarget.rollNo}) with remark.`,
        'info'
      );
      setRejectTarget(null);
      setRejectRemark('');
    } catch (error) {
      console.error('Error rejecting clearance:', error);
      onShowToast('Failed to reject request. Please try again.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  // Department-Specific Routing Filter (Super Admin sees all; Admins/Faculty see ONLY routed requests)
  const departmentRequests = isSuperAdmin
    ? requests
    : requests.filter((req) => {
        if (!req.targetDepartments || req.targetDepartments.length === 0) {
          return true;
        }
        return req.targetDepartments.includes(departmentKey);
      });

  const totalCount = departmentRequests.length;
  const pendingCount = departmentRequests.filter(
    (r) => getEffectiveStatus(r) === 'Pending'
  ).length;
  const approvedCount = departmentRequests.filter(
    (r) => getEffectiveStatus(r) === 'Approved'
  ).length;
  const rejectedCount = departmentRequests.filter(
    (r) => getEffectiveStatus(r) === 'Rejected'
  ).length;

  const filteredRequests = departmentRequests.filter((req) => {
    const status = getEffectiveStatus(req);
    const matchesStatus = statusFilter === 'All' || status === statusFilter;
    const queryText = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !queryText ||
      req.studentName.toLowerCase().includes(queryText) ||
      req.rollNo.toLowerCase().includes(queryText) ||
      (req.studentEmail || '').toLowerCase().includes(queryText);
    return matchesStatus && matchesSearch;
  });

  const sortedRequests = [...filteredRequests].sort((a, b) => {
    if (sortBy === 'oldest') {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    if (sortBy === 'rollAsc') {
      return a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true });
    }
    if (sortBy === 'statusPendingFirst') {
      const rank: Record<ApprovalStatus, number> = {
        Pending: 0,
        Rejected: 1,
        Approved: 2,
      };
      const statusA = getEffectiveStatus(a);
      const statusB = getEffectiveStatus(b);
      if (rank[statusA] !== rank[statusB]) {
        return rank[statusA] - rank[statusB];
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  /** Exports currently visible/filtered & sorted rows to an Excel-compatible .csv file. */
  const handleExportCsv = () => {
    if (sortedRequests.length === 0) {
      onShowToast('No records match the current filter to export', 'info');
      return;
    }

    try {
      const escapeCsvCell = (value: unknown) => {
        const str = String(value ?? '').replace(/"/g, '""');
        return `"${str}"`;
      };

      const headers = [
        'Clearance ID',
        'Student Name',
        'Roll Number',
        'Email',
        'Course',
        'Department',
        'Status',
        'Admin Remark',
        'Last Updated',
      ];

      const rows = sortedRequests.map((req) => {
        const status = getEffectiveStatus(req);
        const dept = req.departments?.[departmentKey];
        const targetCount = req.targetDepartments?.length || ALL_DEPARTMENT_KEYS.length;
        const remark = isSuperAdmin
          ? `Type: ${req.requestType === 'leave_noc' ? 'Leave/NOC' : 'No-Dues'} (${targetCount} depts)`
          : dept?.remark || '';
        const lastUpdated = isSuperAdmin
          ? req.createdAt
            ? new Date(req.createdAt).toLocaleString()
            : ''
          : dept?.updatedAt
          ? new Date(dept.updatedAt).toLocaleString()
          : 'Not reviewed yet';

        return [
          req.clearanceId || req.id,
          req.studentName || '',
          req.rollNo || '',
          req.studentEmail || '',
          req.course || '',
          departmentName,
          status,
          remark,
          lastUpdated,
        ]
          .map(escapeCsvCell)
          .join(',');
      });

      const csvContent = [
        headers.map(escapeCsvCell).join(','),
        ...rows,
      ].join('\r\n');

      const blob = new Blob(['\uFEFF' + csvContent], {
        type: 'text/csv;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `NoDues_Report_${new Date().toISOString().slice(0, 10)}.csv`
      );
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Delay revoking object URL so all browsers finish reading the blob before cleanup
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      onShowToast(
        `Exported ${sortedRequests.length} record${
          sortedRequests.length === 1 ? '' : 's'
        } to Excel (.csv)!`,
        'success'
      );
    } catch (error) {
      console.error('Error exporting CSV:', error);
      onShowToast('Failed to generate CSV file. Please try again.', 'error');
    }
  };

  /** Finds first department with an uploaded receipt for a request (used in Super Admin view or Dept view). */
  const findProofDepartment = (req: ClearanceRequest): DepartmentKey | null => {
    if (!isSuperAdmin) {
      const d = req.departments[departmentKey];
      return d?.proofImage || d?.transactionId ? departmentKey : null;
    }
    const found = ALL_DEPARTMENT_KEYS.find(
      (k) => req.departments[k]?.proofImage || req.departments[k]?.transactionId
    );
    return found || null;
  };

  const renderBadge = (status: ApprovalStatus) => {
    switch (status) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/90">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]" />
            Cleared
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200/90">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]" />
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/90">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.75)]" />
            Pending
          </span>
        );
    }
  };

  const suggestionRemarks: Record<DepartmentKey, string[]> = {
    library: [
      'Pending library fine of ₹50',
      '1 textbook not returned yet',
      'Library card not surrendered',
    ],
    accounts: [
      'Pending exam fee balance of ₹1,200',
      'Hostel mess bill pending',
      'Tuition receipt verification needed',
    ],
    lab: [
      'Microcontroller lab kit not returned',
      'Lab breakage fee of ₹150 pending',
      'Project hardware sign-off incomplete',
    ],
    gfm: [
      'Parent consent note required for leave',
      'Mentor logbook sign-off incomplete',
      'Pending semester feedback form',
    ],
    class_teacher: [
      'Attendance below 75% — submit medical/event proof',
      'Term work assignment pending',
      'Class roll verification needed',
    ],
    hod: [
      'Final project report hardcopy pending',
      'Waiting for prior department clearances',
      'Attendance regularization pending',
    ],
  };

  const statusTabs: Array<{
    key: 'All' | ApprovalStatus;
    label: string;
    count: number;
  }> = [
    { key: 'All', label: 'All', count: totalCount },
    { key: 'Pending', label: 'Pending', count: pendingCount },
    { key: 'Approved', label: 'Approved', count: approvedCount },
    { key: 'Rejected', label: 'Rejected', count: rejectedCount },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 erp-hero-mesh text-white p-6 shadow-erp-lg border border-slate-800/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-indigo-500/25 border border-indigo-400/30 text-indigo-200">
              {isSuperAdmin ? <Crown className="h-3.5 w-3.5 text-amber-300" /> : null}
              {isSuperAdmin ? 'Principal / Registrar Suite' : 'Department & Faculty Console'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white/10 backdrop-blur-md border border-white/15 text-slate-200 tabular-nums">
              {pendingCount} Pending · {approvedCount} Cleared
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {departmentName}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            Signed in as <strong>{user.name}</strong>{' '}
            <span className="font-mono text-indigo-200">
              ({user.staffId || user.role.toUpperCase()})
            </span>{' '}
            ·{' '}
            {isSuperAdmin
              ? 'Full university oversight across all departments'
              : `Showing only requests routed to ${departmentName}`}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={seedingMode !== 'none'}
            onClick={() =>
              seedRequests(
                getSampleSeedRequests(),
                'sample',
                'Seeded 4 sample student requests!'
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md hover:bg-white/20 text-white text-xs sm:text-sm font-semibold px-3.5 py-2.5 transition-all duration-200 disabled:opacity-60"
          >
            <Database className="h-4 w-4 text-indigo-200" />
            {seedingMode === 'sample' ? 'Seeding...' : 'Seed Sample Data'}
          </button>

          <button
            type="button"
            disabled={seedingMode !== 'none'}
            onClick={() =>
              seedRequests(
                getBulk15DemoRequests(),
                'bulk',
                'Seeded 15 demo students for high-volume sorting & filtering!'
              )
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 shadow-sm transition-all duration-200 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4 text-amber-200" />
            {seedingMode === 'bulk' ? 'Seeding 15...' : 'Seed 15 Demo Students'}
          </button>
        </div>
      </div>

      {/* HOD & Super Admin Console Navigation Tabs */}
      {hasExecutiveTabs && (
        <div className="bg-white rounded-2xl border border-slate-200 p-1.5 inline-flex flex-wrap gap-1 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'queue'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {isSuperAdmin ? 'All Clearance Requests' : 'HOD Clearance Queue'}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('staff_master')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'staff_master'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Staff &amp; Department Master
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('audit_log')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'audit_log'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            System Audit Log
          </button>
        </div>
      )}

      {activeTab === 'staff_master' && hasExecutiveTabs ? (
        <StaffMasterPanel currentUser={user} onShowToast={onShowToast} />
      ) : activeTab === 'audit_log' && hasExecutiveTabs ? (
        <SystemAuditLogPanel onShowToast={onShowToast} />
      ) : (
        /* Clearance Queue Tab */
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="erp-card rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-erp-lg hover:border-slate-300">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>{isSuperAdmin ? 'Total Applications' : 'Routed Requests'}</span>
                <Users className="h-4 w-4 text-slate-400" />
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{totalCount}</p>
            </div>
            <div className="erp-card rounded-2xl border-amber-200/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-erp-lg hover:border-amber-300">
              <div className="flex items-center justify-between text-amber-700 text-xs font-medium">
                <span>Pending Review</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <p className="text-2xl font-extrabold text-amber-900 mt-1 tabular-nums">{pendingCount}</p>
            </div>
            <div className="erp-card rounded-2xl border-emerald-200/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-erp-lg hover:border-emerald-300">
              <div className="flex items-center justify-between text-emerald-700 text-xs font-medium">
                <span>Cleared / Approved</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-extrabold text-emerald-900 mt-1 tabular-nums">{approvedCount}</p>
            </div>
            <div className="erp-card rounded-2xl border-rose-200/90 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-erp-lg hover:border-rose-300">
              <div className="flex items-center justify-between text-rose-700 text-xs font-medium">
                <span>Rejected / Action Needed</span>
                <ShieldAlert className="h-4 w-4 text-rose-500" />
              </div>
              <p className="text-2xl font-extrabold text-rose-900 mt-1 tabular-nums">{rejectedCount}</p>
            </div>
          </div>

          {/* Smart Filtering, Sorting & CSV Export Toolbar */}
          <div className="erp-card rounded-2xl p-4 space-y-3.5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
                {statusTabs.map((tab) => {
                  const isActive = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-4 py-2 transition-all duration-200 shrink-0"
              >
                <Download className="h-4 w-4" />
                Export to Excel (.csv)
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by Student Name, Roll Number (e.g., CS201), or Email..."
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="relative sm:w-56">
                <ArrowUpDown className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort requests"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="newest">Sort: Newest First</option>
                  <option value="oldest">Sort: Oldest First</option>
                  <option value="rollAsc">Sort: Roll Number (A–Z)</option>
                  <option value="statusPendingFirst">Sort: Status (Pending First)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Student Requests List */}
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
              Loading student clearance requests...
            </div>
          ) : sortedRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-800">
                {departmentRequests.length === 0
                  ? `No clearance requests routed to ${departmentName} yet`
                  : 'No requests match your current search or filter'}
              </p>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {departmentRequests.length === 0
                  ? 'Click "Seed Sample Data" or "Seed 15 Demo Students" above to populate realistic demo requests immediately.'
                  : 'Try clearing your search input or switching the status filter tab to All.'}
              </p>
            </div>
          ) : (
            <div className="erp-card rounded-2xl overflow-hidden">
              <div className="px-5 py-3 bg-slate-50/90 border-b border-slate-200 text-xs font-medium text-slate-500 flex items-center justify-between">
                <span className="tabular-nums">
                  Showing <strong className="text-slate-800">{sortedRequests.length}</strong> of{' '}
                  <strong className="text-slate-800">{departmentRequests.length}</strong> request(s)
                </span>
                <span className="hidden sm:inline">Real-time Firestore sync enabled</span>
              </div>

              <div className="divide-y divide-slate-200">
                {sortedRequests.map((req) => {
                  const effectiveStatus = getEffectiveStatus(req);
                  const deptStatus = req.departments[departmentKey];
                  const isBusy = updatingId === req.id;
                  const needsReminder =
                    effectiveStatus === 'Pending' || effectiveStatus === 'Rejected';
                  const proofDeptKey = findProofDepartment(req);
                  const isLeaveNoc = req.requestType === 'leave_noc';

                  return (
                    <div
                      key={req.id}
                      className="p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 even:bg-slate-50/40 hover:bg-indigo-50/35 transition-all duration-200"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {req.studentName}
                          </h3>
                          <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                            {req.rollNo}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                              isLeaveNoc
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            {isLeaveNoc ? 'Leave / NOC' : 'No-Dues'}
                          </span>
                          {renderBadge(effectiveStatus)}
                        </div>

                        <p className="text-xs text-slate-500">
                          {req.studentEmail ? `${req.studentEmail} · ` : ''}
                          {req.course} · {req.semester} · ID:{' '}
                          <span className="font-mono text-slate-700">{req.clearanceId}</span>
                        </p>

                        {isLeaveNoc && req.leaveReason && (
                          <p className="text-xs text-indigo-800 bg-indigo-50/80 border border-indigo-100 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg">
                            <CalendarDays className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                            <span>
                              <strong>
                                {req.leaveFrom} → {req.leaveTo}:
                              </strong>{' '}
                              {req.leaveReason}
                            </span>
                          </p>
                        )}

                        {isSuperAdmin ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(req.targetDepartments?.length
                              ? req.targetDepartments
                              : ALL_DEPARTMENT_KEYS
                            ).map((k) => {
                              const st = req.departments[k]?.status || 'Pending';
                              const short =
                                DEPARTMENTS.find((d) => d.key === k)?.shortLabel || k;
                              return (
                                <span
                                  key={k}
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                                    st === 'Approved'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : st === 'Rejected'
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}
                                >
                                  {short}: {st}
                                </span>
                              );
                            })}
                          </div>
                        ) : (
                          deptStatus?.remark && (
                            <p className="text-xs text-slate-700 bg-slate-100/80 inline-block px-2.5 py-1 rounded-lg mt-1">
                              <strong>Remark:</strong> {deptStatus.remark}
                            </p>
                          )
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setAuditTarget(req)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 transition-colors"
                        >
                          <History className="h-3.5 w-3.5 text-indigo-600" />
                          Live Audit Log
                        </button>

                        {proofDeptKey && (
                          <button
                            type="button"
                            onClick={() =>
                              setReceiptTarget({ req, deptKey: proofDeptKey })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold px-3 py-2 transition-colors"
                          >
                            <Receipt className="h-3.5 w-3.5 text-amber-700" />
                            View Uploaded Receipt
                          </button>
                        )}

                        {needsReminder && (
                          <button
                            type="button"
                            onClick={() => setEmailTarget(req)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold px-3 py-2 transition-colors"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            Send Reminder Email
                          </button>
                        )}

                        {!isSuperAdmin && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy || deptStatus?.status === 'Approved'}
                              onClick={() => handleApprove(req)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 shadow-sm transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                              {deptStatus?.status === 'Approved' ? 'Approved' : 'Approve'}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openRejectModal(req)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold px-3.5 py-2 transition-colors disabled:opacity-45"
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Reject Remark Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Reject Clearance Request
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Student: <strong>{rejectTarget.studentName}</strong> ({rejectTarget.rollNo})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Reason / Remark for Student
                </label>
                <textarea
                  rows={3}
                  value={rejectRemark}
                  onChange={(e) => setRejectRemark(e.target.value)}
                  placeholder="e.g., Pending library fine of ₹50"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Quick remarks:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestionRemarks[departmentKey].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setRejectRemark(suggestion)}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingId === rejectTarget.id}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-sm disabled:opacity-60"
                >
                  {updatingId === rejectTarget.id ? 'Saving...' : 'Confirm Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Email Reminder Modal */}
      {emailTarget && (
        <EmailReminderModal
          studentRequest={emailTarget}
          departmentName={departmentName}
          departmentStatus={emailTarget.departments[departmentKey]}
          adminName={user.name}
          onClose={() => setEmailTarget(null)}
          onShowToast={onShowToast}
        />
      )}

      {/* Uploaded Receipt Viewer Modal */}
      {receiptTarget && (
        <ReceiptViewerModal
          studentName={receiptTarget.req.studentName}
          rollNo={receiptTarget.req.rollNo}
          departmentLabel={getDepartmentLabel(receiptTarget.deptKey)}
          transactionId={
            receiptTarget.req.departments[receiptTarget.deptKey].transactionId
          }
          proofImage={
            receiptTarget.req.departments[receiptTarget.deptKey].proofImage
          }
          uploadedAt={
            receiptTarget.req.departments[receiptTarget.deptKey].proofUploadedAt
          }
          onClose={() => setReceiptTarget(null)}
        />
      )}

      {/* Live Audit Log Drawer */}
      {auditTarget && (
        <AuditLogDrawer
          clearanceId={auditTarget.clearanceId}
          studentName={auditTarget.studentName}
          rollNo={auditTarget.rollNo}
          onClose={() => setAuditTarget(null)}
        />
      )}
    </div>
  );
};
