import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Mail, X } from 'lucide-react';
import type { ClearanceRequest, DepartmentStatus } from '../types';

interface EmailReminderModalProps {
  studentRequest: ClearanceRequest;
  departmentName: string;
  departmentStatus: DepartmentStatus;
  adminName: string;
  onClose: () => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const EmailReminderModal: React.FC<EmailReminderModalProps> = ({
  studentRequest,
  departmentName,
  departmentStatus,
  adminName,
  onClose,
  onShowToast,
}) => {
  const recipientEmail = studentRequest.studentEmail || '';
  const defaultSubject = `Action Required: Pending College No-Dues Clearance - ${departmentName}`;

  const issueDetails =
    departmentStatus.status === 'Rejected' && departmentStatus.remark
      ? `Issue / Admin Remark: "${departmentStatus.remark}"`
      : departmentStatus.remark
      ? `Current Note: "${departmentStatus.remark}"`
      : `Your clearance request is currently pending verification with the ${departmentName} office.`;

  const nextSteps =
    departmentStatus.status === 'Rejected'
      ? `Please visit the ${departmentName} counter or settle the pending dues/items mentioned above, then click "Re-request Clearance" on your College No-Dues Dashboard.`
      : `Please contact or visit the ${departmentName} office during college hours to complete your verification so we can approve your clearance.`;

  const defaultBody = `Dear ${studentRequest.studentName} (Roll No: ${studentRequest.rollNo}),

This is a reminder regarding your College No-Dues Clearance application (Clearance ID: ${studentRequest.clearanceId}).

Department: ${departmentName}
Current Status: ${departmentStatus.status}
${issueDetails}

Next Steps:
${nextSteps}

Once cleared, your updated status will reflect automatically on the No-Dues Portal.

Regards,
${adminName}
${departmentName}`;

  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(defaultBody);
  const [copied, setCopied] = useState(false);

  const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    recipientEmail
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const handleCopyEmailText = async () => {
    const fullText = `To: ${recipientEmail}\nSubject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      onShowToast('Email text copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      onShowToast('Could not copy automatically. Please select and copy manually.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Send Reminder Email
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {studentRequest.studentName} ({studentRequest.rollNo}) ·{' '}
                <span className="font-semibold text-slate-700">{departmentStatus.status}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Student Email
            </label>
            <input
              type="text"
              readOnly
              value={recipientEmail || 'No email on file'}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Message Body
            </label>
            <textarea
              rows={9}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 border-t border-slate-100">
          <a
            href={gmailComposeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            Compose in Gmail Web <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCopyEmailText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-4 py-2.5 transition-colors"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? 'Copied!' : 'Copy Email Text'}
            </button>

            <a
              href={mailtoUrl}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 shadow-sm transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              Open in Gmail / Mail App
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
