import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BadgeCheck,
  Building2,
  Power,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../firebase';
import { logAuditAction } from '../auditService';
import {
  DEMO_STAFF_SYNC_EVENT,
  getDefaultStaffMasterRecords,
  readDemoStaffMaster,
  writeDemoStaffMaster,
} from '../demoData';
import type { StaffMasterRecord, StaffRole, User } from '../types';

interface StaffMasterPanelProps {
  currentUser: User;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const StaffMasterPanel: React.FC<StaffMasterPanelProps> = ({
  currentUser,
  onShowToast,
}) => {
  const [staffList, setStaffList] = useState<StaffMasterRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create Staff Form State
  const [fullName, setFullName] = useState('');
  const [staffId, setStaffId] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('gfm');
  const [departmentName, setDepartmentName] = useState('Computer Science & Engineering');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [status, setStatus] = useState<'Active' | 'Suspended'>('Active');

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      const loadLocal = () => {
        setStaffList(readDemoStaffMaster());
        setLoading(false);
      };
      loadLocal();
      window.addEventListener(DEMO_STAFF_SYNC_EVENT, loadLocal);
      return () => window.removeEventListener(DEMO_STAFF_SYNC_EVENT, loadLocal);
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, 'staff_master'),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          ...(d.data() as StaffMasterRecord),
          id: d.id,
        }));
        list.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setStaffList(list);
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to staff_master:', error);
        onShowToast('Failed to load Staff Master directory.', 'error');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [onShowToast]);

  const handleSeedDefaultStaff = async () => {
    const defaults = getDefaultStaffMasterRecords();
    setSaving(true);
    try {
      if (!isFirebaseConfigured || !db) {
        writeDemoStaffMaster(defaults);
      } else {
        const batch = writeBatch(db);
        defaults.forEach((rec) => {
          batch.set(doc(db!, 'staff_master', rec.id), rec, { merge: true });
        });
        await batch.commit();
      }
      onShowToast('Loaded default university staff directory!', 'success');
    } catch (error) {
      console.error('Error seeding staff_master:', error);
      onShowToast('Could not seed Staff Master records.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !staffId.trim() || !email.trim()) {
      onShowToast('Please fill Full Name, Staff ID, and Official Email.', 'error');
      return;
    }

    setSaving(true);
    const cleanStaffId = staffId.trim().toUpperCase();
    const docId = `staff-${cleanStaffId.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()
      .toString()
      .slice(-4)}`;

    const newRecord: StaffMasterRecord = {
      id: docId,
      staffId: cleanStaffId,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      role,
      departmentName: departmentName.trim() || 'Academic Department',
      designation: designation.trim() || 'Faculty / Admin Officer',
      status,
      createdAt: new Date().toISOString(),
      createdBy: currentUser.name,
    };

    try {
      if (!isFirebaseConfigured || !db) {
        const existing = readDemoStaffMaster();
        writeDemoStaffMaster([newRecord, ...existing]);
      } else {
        await setDoc(doc(db, 'staff_master', docId), newRecord);
      }

      await logAuditAction({
        actor: currentUser,
        actionType: 'STAFF_PROVISIONED',
        targetStudentName: newRecord.fullName,
        targetRollNo: newRecord.staffId,
        clearanceId: 'STAFF-REGISTRY',
        department: newRecord.departmentName,
        remarkDetails: `Provisioned ${newRecord.role.toUpperCase()} account (${newRecord.designation}) with status ${newRecord.status}.`,
      });

      onShowToast(`Staff account ${newRecord.staffId} provisioned!`, 'success');
      setFullName('');
      setStaffId('');
      setEmail('');
    } catch (error) {
      console.error('Error provisioning staff:', error);
      onShowToast('Failed to create staff record. Check permissions.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (record: StaffMasterRecord) => {
    const nextStatus: 'Active' | 'Suspended' =
      record.status === 'Active' ? 'Suspended' : 'Active';

    try {
      if (!isFirebaseConfigured || !db) {
        const updated = readDemoStaffMaster().map((item) =>
          item.id === record.id ? { ...item, status: nextStatus } : item
        );
        writeDemoStaffMaster(updated);
      } else {
        await updateDoc(doc(db, 'staff_master', record.id), {
          status: nextStatus,
        });
      }

      await logAuditAction({
        actor: currentUser,
        actionType: 'STAFF_PROVISIONED',
        targetStudentName: record.fullName,
        targetRollNo: record.staffId,
        clearanceId: 'STAFF-REGISTRY',
        department: record.departmentName,
        remarkDetails: `Changed staff account status from ${record.status} to ${nextStatus}.`,
      });

      onShowToast(`${record.fullName} marked as ${nextStatus}.`, 'info');
    } catch (error) {
      console.error('Error toggling staff status:', error);
      onShowToast('Could not update staff status.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Staff &amp; Department Master Registry
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Provision official Department Admin &amp; Faculty identities stored in{' '}
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                staff_master
              </code>
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSeedDefaultStaff}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold px-4 py-2.5 shadow-xs transition-colors shrink-0"
        >
          <Users className="h-4 w-4 text-indigo-600" />
          Sync Default Staff Directory
        </button>
      </div>

      {/* Provision New Staff Form */}
      <form
        onSubmit={handleCreateStaff}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <UserPlus className="h-4 w-4 text-indigo-600" />
          <h4 className="text-sm font-bold text-slate-900">
            Provision New Staff / Department Admin Account
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Prof. Snehal Patil"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Staff ID
            </label>
            <input
              type="text"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              placeholder="e.g., FAC-104"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Official College Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="snehal.patil@college.edu"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assigned Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="library">Library</option>
              <option value="accounts">Accounts</option>
              <option value="lab">Lab</option>
              <option value="gfm">GFM (Guardian Faculty)</option>
              <option value="class_teacher">Class Teacher</option>
              <option value="hod">HOD</option>
              <option value="super_admin">Super Admin (Registrar)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Department Name
            </label>
            <input
              type="text"
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Designation
            </label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Initial Account Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Active' | 'Suspended')}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold px-5 py-2.5 shadow-sm transition-colors disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {saving ? 'Provisioning...' : 'Provision Staff Account'}
          </button>
        </div>
      </form>

      {/* Staff Directory Table */}
      <div className="erp-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 tabular-nums">
            Authorized Faculty &amp; Approver Directory ({staffList.length})
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Audited Registry
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading Staff Master records...
          </div>
        ) : staffList.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No staff records found. Click &quot;Sync Default Staff Directory&quot; above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/50">
                  <th className="py-3 px-4 font-semibold">Staff ID</th>
                  <th className="py-3 px-4 font-semibold">Name &amp; Email</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Department &amp; Designation</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {staffList.map((staff) => {
                  const isActive = staff.status === 'Active';
                  return (
                    <tr key={staff.id} className="even:bg-slate-50/40 hover:bg-indigo-50/35 transition-colors duration-150">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">
                        {staff.staffId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 flex items-center gap-1.5">
                          {staff.fullName}
                          {isActive && (
                            <BadgeCheck className="h-3.5 w-3.5 text-indigo-600" />
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{staff.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                          {staff.role.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-800">
                          {staff.departmentName}
                        </p>
                        <p className="text-xs text-slate-500">{staff.designation}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200/90'
                              : 'bg-rose-50 text-rose-800 border-rose-200/90'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isActive
                                ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                                : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.7)]'
                            }`}
                          />
                          {staff.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(staff)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                            isActive
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
