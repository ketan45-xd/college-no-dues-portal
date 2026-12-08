import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import {
  Award,
  CalendarDays,
  Check,
  CheckSquare,
  Copy,
  FileCheck2,
  GraduationCap,
  History,
  Mail,
  Receipt,
  RefreshCw,
  Send,
  Square,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase';
import { logAuditAction } from '../auditService';
import {
  createPendingStatus,
  DEMO_SYNC_EVENT,
  generateClearanceId,
  readDemoRequests,
  writeDemoRequests,
} from '../demoData';
import {
  ALL_DEPARTMENT_KEYS,
  DEPARTMENTS,
  getDepartmentLabel,
  LEAVE_NOC_DEFAULT_DEPARTMENTS,
  type ApprovalStatus,
  type ClearanceRequest,
  type DepartmentKey,
  type RequestType,
  type User,
} from '../types';
import { CertificateModal } from './CertificateModal';
import { ProofUploadModal, ReceiptViewerModal } from './ProofUploadModal';
import { AuditLogDrawer } from './AuditLogDrawer';

interface StudentDashboardProps {
  user: User;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  onShowToast,
}) => {
  const [request, setRequest] = useState<ClearanceRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Request Form State
  const [requestType, setRequestType] = useState<RequestType>('no_dues');
  const [studentEmail, setStudentEmail] = useState(user.email || '');
  const [selectedDepartments, setSelectedDepartments] = useState<DepartmentKey[]>([
    ...ALL_DEPARTMENT_KEYS,
  ]);
  const [leaveFrom, setLeaveFrom] = useState('2026-12-15');
  const [leaveTo, setLeaveTo] = useState('2026-12-18');
  const [leaveReason, setLeaveReason] = useState('');

  // Modal & Drawer States
  const [showCertificate, setShowCertificate] = useState(false);
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);
  const [proofTargetDept, setProofTargetDept] = useState<DepartmentKey | null>(null);
  const [reRequesting, setReRequesting] = useState(false);
  const [viewingReceiptDept, setViewingReceiptDept] = useState<DepartmentKey | null>(
    null
  );

  useEffect(() => {
    setStudentEmail(user.email || '');
  }, [user.email]);

  // Listen to the logged-in student's clearance request in real time
  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      const loadLocal = () => {
        const all = readDemoRequests();
        const mine = all.find((item) => item.studentUid === user.uid) || null;
        setRequest(mine);
        setLoading(false);
      };

      loadLocal();
      window.addEventListener(DEMO_SYNC_EVENT, loadLocal);
      return () => window.removeEventListener(DEMO_SYNC_EVENT, loadLocal);
    }

    setLoading(true);
    const requestRef = doc(db, 'clearanceRequests', user.uid);
    const unsubscribe = onSnapshot(
      requestRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setRequest(snapshot.data() as ClearanceRequest);
        } else {
          setRequest(null);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to student clearance request:', error);
        onShowToast('Failed to load clearance status from Firestore.', 'error');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user.uid, onShowToast]);

  const handleRequestTypeSwitch = (nextType: RequestType) => {
    setRequestType(nextType);
    if (nextType === 'leave_noc') {
      setSelectedDepartments([...LEAVE_NOC_DEFAULT_DEPARTMENTS]);
    } else {
      setSelectedDepartments([...ALL_DEPARTMENT_KEYS]);
    }
  };

  const allSelected = selectedDepartments.length === ALL_DEPARTMENT_KEYS.length;

  const handleToggleDepartment = (deptKey: DepartmentKey) => {
    setSelectedDepartments((prev) =>
      prev.includes(deptKey)
        ? prev.filter((item) => item !== deptKey)
        : [...prev, deptKey]
    );
  };

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedDepartments([]);
    } else {
      setSelectedDepartments([...ALL_DEPARTMENT_KEYS]);
    }
  };

  const handleCopyClearanceId = async (idText: string) => {
    try {
      await navigator.clipboard.writeText(idText);
      setCopiedId(true);
      onShowToast(`Copied Clearance ID: ${idText}`, 'info');
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      onShowToast('Could not copy ID automatically.', 'error');
    }
  };

  /** Submits a new No-Dues Clearance or Official Leave/NOC application. */
  const handleApplyForClearance = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedDepartments.length === 0) {
      onShowToast('Please select at least one department/approver.', 'error');
      return;
    }

    const trimmedEmail = studentEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      onShowToast('Please enter a valid student email address.', 'error');
      return;
    }

    if (requestType === 'leave_noc' && (!leaveFrom || !leaveTo || !leaveReason.trim())) {
      onShowToast('Please provide Leave From, Leave To, and Leave Reason.', 'error');
      return;
    }

    setSubmitting(true);
    const rollNo = user.rollNo || 'CS101';
    const rawId = generateClearanceId(rollNo);
    const clearanceId =
      requestType === 'leave_noc' ? rawId.replace('ND-', 'NOC-') : rawId;

    const newRequest: ClearanceRequest = {
      id: user.uid,
      studentUid: user.uid,
      studentName: user.name,
      studentEmail: trimmedEmail,
      rollNo,
      course: user.course || 'B.Tech Computer Science',
      semester: user.semester || '8th Semester',
      clearanceId,
      requestType,
      ...(requestType === 'leave_noc'
        ? {
            leaveFrom,
            leaveTo,
            leaveReason: leaveReason.trim(),
          }
        : {}),
      createdAt: new Date().toISOString(),
      targetDepartments: [...selectedDepartments],
      departments: {
        library: createPendingStatus(),
        accounts: createPendingStatus(),
        lab: createPendingStatus(),
        gfm: createPendingStatus(),
        class_teacher: createPendingStatus(),
        hod: createPendingStatus(),
      },
    };

    try {
      if (!isFirebaseConfigured || !db) {
        const existing = readDemoRequests().filter((r) => r.studentUid !== user.uid);
        writeDemoRequests([newRequest, ...existing]);
        setRequest(newRequest);
      } else {
        await setDoc(doc(db, 'clearanceRequests', user.uid), newRequest);
      }

      await logAuditAction({
        actor: user,
        actionType: 'CREATED',
        targetStudentName: newRequest.studentName,
        targetRollNo: newRequest.rollNo,
        clearanceId: newRequest.clearanceId,
        department: 'Student Portal',
        remarkDetails:
          requestType === 'leave_noc'
            ? `Submitted Leave/NOC (${leaveFrom} to ${leaveTo}): ${leaveReason.trim()}`
            : `Submitted No-Dues Clearance routed to ${selectedDepartments.length} department(s).`,
      });

      onShowToast(
        `${
          requestType === 'leave_noc' ? 'Official Leave / NOC' : 'No-Dues request'
        } routed to ${selectedDepartments.length} approver(s)!`,
        'success'
      );
    } catch (error) {
      console.error('Error submitting clearance request:', error);
      onShowToast('Could not submit request. Check connection or Firestore rules.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  /** Submits uploaded payment/resolution proof and re-requests clearance. */
  const handleSubmitProofAndReRequest = async (payload: {
    transactionId: string;
    note: string;
    proofImage: string;
  }) => {
    if (!request || !proofTargetDept) return;
    setReRequesting(true);

    const nowIso = new Date().toISOString();
    const updatedDeptStatus = {
      status: 'Pending' as ApprovalStatus,
      remark: `${payload.note} (Txn: ${payload.transactionId})`,
      updatedAt: nowIso,
      transactionId: payload.transactionId,
      proofUploadedAt: nowIso,
      ...(payload.proofImage ? { proofImage: payload.proofImage } : {}),
    };

    const deptLabel = getDepartmentLabel(proofTargetDept);

    try {
      if (!isFirebaseConfigured || !db) {
        const all = readDemoRequests();
        const updatedList = all.map((item) =>
          item.id === request.id
            ? {
                ...item,
                departments: {
                  ...item.departments,
                  [proofTargetDept]: updatedDeptStatus,
                },
              }
            : item
        );
        writeDemoRequests(updatedList);
      } else {
        await updateDoc(doc(db, 'clearanceRequests', request.id), {
          [`departments.${proofTargetDept}`]: updatedDeptStatus,
        });
      }

      await logAuditAction({
        actor: user,
        actionType: 'RE_REQUESTED',
        targetStudentName: request.studentName,
        targetRollNo: request.rollNo,
        clearanceId: request.clearanceId,
        department: deptLabel,
        remarkDetails: `Uploaded proof (Txn: ${payload.transactionId}) — ${payload.note}`,
      });

      onShowToast(`Proof uploaded & re-requested ${deptLabel}.`, 'success');
      setProofTargetDept(null);
    } catch (error) {
      console.error('Error uploading proof and re-requesting:', error);
      onShowToast('Failed to submit proof. Please try again.', 'error');
    } finally {
      setReRequesting(false);
    }
  };

  const renderStatusBadge = (status: ApprovalStatus) => {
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

  const targetKeys =
    request?.targetDepartments && request.targetDepartments.length > 0
      ? request.targetDepartments
      : ALL_DEPARTMENT_KEYS;

  const activeDepartments = DEPARTMENTS.filter((dept) =>
    targetKeys.includes(dept.key)
  );

  const approvedCount = request
    ? activeDepartments.filter(
        (d) => request.departments[d.key]?.status === 'Approved'
      ).length
    : 0;

  const rejectedCount = request
    ? activeDepartments.filter(
        (d) => request.departments[d.key]?.status === 'Rejected'
      ).length
    : 0;

  const totalTargeted = activeDepartments.length || 1;
  const progressPercent = Math.round((approvedCount / totalTargeted) * 100);
  const allApproved = Boolean(request) && approvedCount === activeDepartments.length;

  return (
    <div className="space-y-6">
      {/* Executive Dark Slate/Indigo Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 erp-hero-mesh text-white p-6 sm:p-7 shadow-erp-lg border border-slate-800/80 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.2) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-center text-indigo-200 shadow-inner shrink-0">
              <GraduationCap className="h-7 w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  {user.name}
                </h2>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-400/30 text-indigo-100">
                  {user.rollNo || 'CS101'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {user.course || 'B.Tech Computer Science'} · {user.semester || '8th Semester'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {request?.studentEmail || user.email}
              </p>
            </div>
          </div>

          {request && (
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Glassmorphic Progress Metric Card */}
              <div className="rounded-xl bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-2 text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Clearance
                </span>
                <span className="text-sm font-extrabold tabular-nums text-white">
                  {approvedCount}/{activeDepartments.length} ({progressPercent}%)
                </span>
              </div>

              {/* Copyable Clearance ID Chip */}
              <button
                type="button"
                onClick={() => handleCopyClearanceId(request.clearanceId)}
                className="group flex items-center gap-2.5 rounded-xl bg-white/10 backdrop-blur-md hover:bg-white/15 border border-white/15 px-4 py-2 text-left transition-all duration-200"
              >
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    Clearance ID
                  </span>
                  <span className="font-mono text-sm font-bold text-white">
                    {request.clearanceId}
                  </span>
                </div>
                {copiedId ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4 text-slate-300 group-hover:text-white" />
                )}
              </button>

              {/* Live Audit Log Drawer Trigger */}
              <button
                type="button"
                onClick={() => setShowAuditDrawer(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-semibold px-4 py-3 shadow-sm transition-all duration-200"
              >
                <History className="h-4 w-4" />
                Live Audit Log
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Loading your clearance status...
        </div>
      ) : !request ? (
        /* Empty State: Request Type Toggle + Department-Specific Routing Form */
        <form
          onSubmit={handleApplyForClearance}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <FileCheck2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Submit New Clearance / NOC Request
                </h3>
                <p className="text-sm text-slate-600">
                  Choose request mode and route directly to the required departments.
                </p>
              </div>
            </div>

            {/* Request Type Toggle */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start">
              <button
                type="button"
                onClick={() => handleRequestTypeSwitch('no_dues')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  requestType === 'no_dues'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                No-Dues Clearance
              </button>
              <button
                type="button"
                onClick={() => handleRequestTypeSwitch('leave_noc')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
                  requestType === 'leave_noc'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Official Leave / Attendance NOC
              </button>
            </div>
          </div>

          {/* Leave / Attendance NOC Fields */}
          {requestType === 'leave_noc' && (
            <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200 p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 uppercase tracking-wider">
                <CalendarDays className="h-4 w-4 text-indigo-600" />
                Official Leave / Attendance NOC Details (Auto-routed to GFM &amp; Class Teacher)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Leave From Date
                  </label>
                  <input
                    type="date"
                    required
                    value={leaveFrom}
                    onChange={(e) => setLeaveFrom(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Leave To Date
                  </label>
                  <input
                    type="date"
                    required
                    value={leaveTo}
                    onChange={(e) => setLeaveTo(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Official Leave / Duty NOC
                </label>
                <textarea
                  rows={2}
                  required
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="e.g., Representing university at Smart India Hackathon Grand Finale"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          {/* Student Email */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Student Email (for department reminders &amp; status alerts)
            </label>
            <div className="relative max-w-md">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="student@college.edu"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Target Department / Approver Checkboxes */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Select Target Approvers ({selectedDepartments.length} of{' '}
                {DEPARTMENTS.length} selected)
              </label>
              <button
                type="button"
                onClick={handleToggleSelectAll}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                {allSelected ? (
                  <CheckSquare className="h-4 w-4" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
                {allSelected ? 'Deselect All' : 'Select All Approvers'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DEPARTMENTS.map((dept) => {
                const isChecked = selectedDepartments.includes(dept.key);
                return (
                  <label
                    key={dept.key}
                    className={`cursor-pointer rounded-xl border p-3.5 flex items-start gap-3 transition-all ${
                      isChecked
                        ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-200'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleDepartment(dept.key)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {dept.label}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {dept.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              Only checked departments/faculty will receive this request.
            </p>
            <button
              type="submit"
              disabled={submitting || selectedDepartments.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-6 py-3 shadow-sm transition-colors disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? 'Routing Request...'
                : requestType === 'leave_noc'
                ? 'Submit Official Leave / NOC'
                : 'Request No-Dues Clearance'}
            </button>
          </div>
        </form>
      ) : (
        /* Applied State: Animated Milestone Stepper + Progress + Department Cards */
        <>
          {/* Leave NOC Info Strip if applicable */}
          {request.requestType === 'leave_noc' && (
            <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm text-indigo-950">
              <div className="flex items-center gap-2 font-semibold">
                <CalendarDays className="h-4 w-4 text-indigo-600 shrink-0" />
                <span>
                  Official Leave / Attendance NOC ({request.leaveFrom} to{' '}
                  {request.leaveTo})
                </span>
              </div>
              <span className="text-indigo-800">{request.leaveReason}</span>
            </div>
          )}

          {/* Animated Milestone Stepper & Progress Card */}
          <div className="erp-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    Clearance Milestone Tracker
                  </h3>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 tabular-nums">
                    {activeDepartments.length} Selected Approver
                    {activeDepartments.length === 1 ? '' : 's'}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-0.5">
                  {allApproved
                    ? `All ${activeDepartments.length} selected approvers cleared your request!`
                    : rejectedCount > 0
                    ? `${rejectedCount} approver(s) flagged dues. Upload proof & click Re-request.`
                    : `${approvedCount} of ${activeDepartments.length} selected approver(s) signed off.`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                  {approvedCount}/{activeDepartments.length}
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 tabular-nums">
                  {progressPercent}% Complete
                </span>
              </div>
            </div>

            {/* Animated Progress Bar */}
            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  allApproved ? 'bg-emerald-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Animated Milestone Stepper */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
              {activeDepartments.map((dept, index) => {
                const st = request.departments[dept.key]?.status || 'Pending';
                return (
                  <div
                    key={dept.key}
                    className={`rounded-xl border p-2.5 flex items-center gap-2 text-xs transition-all ${
                      st === 'Approved'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : st === 'Rejected'
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : 'bg-amber-50/70 border-amber-200 text-amber-900'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        st === 'Approved'
                          ? 'bg-emerald-600 text-white'
                          : st === 'Rejected'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-500 text-white animate-pulse'
                      }`}
                    >
                      {st === 'Approved' ? '✓' : index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold truncate">{dept.shortLabel}</p>
                      <p className="text-[10px] opacity-80">{st}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Certificate Unlocked Banner */}
            {allApproved && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-950">
                      Official QR-Verified Certificate Unlocked!
                    </p>
                    <p className="text-xs text-emerald-800">
                      Ready to view, verify, and print with official university seal.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCertificate(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 shadow-sm transition-colors"
                >
                  <Award className="h-4 w-4" />
                  View &amp; Print QR Certificate
                </button>
              </div>
            )}
          </div>

          {/* Color-Coded Department Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeDepartments.map((dept) => {
              const deptStatus = request.departments[dept.key];
              const isRejected = deptStatus.status === 'Rejected';
              const isApproved = deptStatus.status === 'Approved';
              const hasProof = Boolean(deptStatus.proofImage || deptStatus.transactionId);

              return (
                <div
                  key={dept.key}
                  className={`erp-card rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-erp-lg ${
                    isRejected
                      ? 'border-rose-300/90 bg-rose-50/20 ring-1 ring-rose-100'
                      : isApproved
                      ? 'border-emerald-300/90 bg-emerald-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-base font-bold text-slate-900">
                          {dept.label}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {dept.description}
                        </p>
                      </div>
                      {renderStatusBadge(deptStatus.status)}
                    </div>

                    <div className="rounded-xl bg-white border border-slate-200/80 p-3 text-xs space-y-1.5">
                      <div>
                        <span className="font-semibold text-slate-700">Remarks: </span>
                        <span
                          className={
                            isRejected ? 'text-rose-700 font-medium' : 'text-slate-600'
                          }
                        >
                          {deptStatus.remark || 'Awaiting review by approver.'}
                        </span>
                      </div>
                      {deptStatus.transactionId && (
                        <p className="text-[11px] font-mono text-indigo-700">
                          Proof Txn ID: {deptStatus.transactionId}
                        </p>
                      )}
                      {deptStatus.updatedAt && (
                        <p className="text-[11px] text-slate-400">
                          Updated: {new Date(deptStatus.updatedAt).toLocaleString()}
                          {deptStatus.updatedBy ? ` · By ${deptStatus.updatedBy}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {hasProof && (
                      <button
                        type="button"
                        onClick={() => setViewingReceiptDept(dept.key)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3.5 py-2 transition-colors"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        View Uploaded Receipt
                      </button>
                    )}

                    {isRejected && (
                      <button
                        type="button"
                        onClick={() => setProofTargetDept(dept.key)}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-4 py-2.5 transition-colors"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Re-request Clearance (Upload Proof)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Proof Upload Modal */}
      {proofTargetDept && request && (
        <ProofUploadModal
          studentName={request.studentName}
          rollNo={request.rollNo}
          departmentLabel={getDepartmentLabel(proofTargetDept)}
          existingRemark={request.departments[proofTargetDept].remark}
          submitting={reRequesting}
          onSubmit={handleSubmitProofAndReRequest}
          onClose={() => setProofTargetDept(null)}
        />
      )}

      {/* Uploaded Receipt Viewer Modal */}
      {viewingReceiptDept && request && (
        <ReceiptViewerModal
          studentName={request.studentName}
          rollNo={request.rollNo}
          departmentLabel={getDepartmentLabel(viewingReceiptDept)}
          transactionId={request.departments[viewingReceiptDept].transactionId}
          proofImage={request.departments[viewingReceiptDept].proofImage}
          uploadedAt={request.departments[viewingReceiptDept].proofUploadedAt}
          onClose={() => setViewingReceiptDept(null)}
        />
      )}

      {/* Live Audit Log Drawer */}
      {showAuditDrawer && request && (
        <AuditLogDrawer
          clearanceId={request.clearanceId}
          studentName={request.studentName}
          rollNo={request.rollNo}
          onClose={() => setShowAuditDrawer(false)}
        />
      )}

      {/* Printable Official QR Certificate Modal */}
      {showCertificate && request && (
        <CertificateModal
          request={request}
          onClose={() => setShowCertificate(false)}
        />
      )}
    </div>
  );
};
