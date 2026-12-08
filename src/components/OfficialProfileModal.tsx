import React from 'react';
import {
  BadgeCheck,
  Building2,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { getDepartmentLabel, type User } from '../types';

interface OfficialProfileModalProps {
  user: User;
  onClose: () => void;
}

/**
 * Strictly read-only Official Identity Card modal for Students, Faculty,
 * Department Admins, and Super Admins so users cannot tamper with their own
 * role, roll number, or department.
 */
export const OfficialProfileModal: React.FC<OfficialProfileModalProps> = ({
  user,
  onClose,
}) => {
  const isStudent = user.role === 'student';
  const roleLabel = getDepartmentLabel(user.role);

  const identityFields = [
    {
      label: 'Full Legal Name',
      value: user.name,
      icon: <UserCheck className="h-3.5 w-3.5 text-slate-400" />,
    },
    {
      label: isStudent ? 'University Roll Number' : 'Official Staff ID',
      value: isStudent
        ? user.rollNo || 'CS101'
        : user.staffId || `FAC-${user.uid.slice(0, 4).toUpperCase()}`,
      mono: true,
      icon: <BadgeCheck className="h-3.5 w-3.5 text-slate-400" />,
    },
    {
      label: 'Assigned Role (Locked)',
      value: roleLabel,
      icon: <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />,
    },
    {
      label: 'Department / Faculty',
      value:
        user.departmentName ||
        (isStudent ? user.course || 'Computer Science & Engineering' : roleLabel),
      icon: <Building2 className="h-3.5 w-3.5 text-slate-400" />,
    },
    {
      label: 'Official College Email',
      value: user.email,
      icon: <Mail className="h-3.5 w-3.5 text-slate-400" />,
    },
    {
      label: isStudent ? 'Course & Semester' : 'Official Designation',
      value: isStudent
        ? `${user.course || 'B.Tech Computer Science'} · ${user.semester || '8th Semester'}`
        : user.designation || `${roleLabel} Approver`,
      icon: <GraduationCap className="h-3.5 w-3.5 text-slate-400" />,
    },
    {
      label: 'Account Provisioned By',
      value: user.provisionedBy || 'University Registrar / Staff Master',
      fullWidth: true,
      icon: <Lock className="h-3.5 w-3.5 text-slate-400" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden">
        {/* Top Verified Banner */}
        <div className="p-6 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 erp-hero-mesh text-white flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/25 border border-indigo-400/30 flex items-center justify-center text-indigo-200 shrink-0">
              <BadgeCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold">My Official Profile</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <BadgeCheck className="h-3 w-3" />
                  ERP Verified
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Read-only institutional identity record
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

        <div className="p-6 space-y-5">
          {/* Lock Notice */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
            <Lock className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">All Profile Fields Are Locked</p>
              <p className="text-amber-800 mt-0.5">
                Managed by University Registrar / Staff Master — Contact Admin for updates.
              </p>
            </div>
          </div>

          {/* Read-Only Locked Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {identityFields.map((field) => (
              <div
                key={field.label}
                className={field.fullWidth ? 'sm:col-span-2' : ''}
              >
                <label className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  <span>{field.label}</span>
                  <Lock className="h-3 w-3 text-slate-400" />
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    {field.icon}
                  </div>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={field.value}
                    className={`w-full rounded-xl border border-slate-200 bg-slate-100/90 pl-9 pr-3 py-2 text-sm text-slate-700 cursor-not-allowed ${
                      field.mono ? 'font-mono font-bold' : 'font-medium'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 transition-colors"
            >
              Close Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
