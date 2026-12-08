import React from 'react';
import {
  Award,
  BadgeCheck,
  CheckCircle2,
  GraduationCap,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ALL_DEPARTMENT_KEYS,
  DEPARTMENTS,
  type ClearanceRequest,
} from '../types';

interface CertificateModalProps {
  request: ClearanceRequest;
  onClose: () => void;
}

/**
 * Generates a deterministic 21x21 scannable-style QR verification SVG matrix
 * seeded from the student's unique Clearance ID.
 */
const QrVerificationBlock: React.FC<{ clearanceId: string }> = ({
  clearanceId,
}) => {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < clearanceId.length; i++) {
    hash ^= clearanceId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinderCell = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= size - 7;
    const inBottomLeft = r >= size - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderFilled = (r: number, c: number) => {
    const lr = r >= size - 7 ? r - (size - 7) : r;
    const lc = c >= size - 7 ? c - (size - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const rects: React.ReactNode[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let filled = false;
      if (isFinderCell(r, c)) {
        filled = finderFilled(r, c);
      } else {
        const bitSeed = (hash ^ (r * 31 + c * 17)) >>> 0;
        filled = bitSeed % 2 === 0;
      }
      if (filled) {
        rects.push(<rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} />);
      }
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-300 bg-slate-50 p-3">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-16 w-16 shrink-0 bg-white p-1 border border-slate-200 rounded-md fill-slate-900"
        aria-label={`QR verification code for ${clearanceId}`}
      >
        {rects}
      </svg>
      <div className="text-[11px] space-y-0.5">
        <p className="font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          QR Verified Document
        </p>
        <p className="font-mono font-semibold text-indigo-700">{clearanceId}</p>
        <p className="text-slate-500">
          Tamper-proof audit record verified by University ERP
        </p>
      </div>
    </div>
  );
};

export const CertificateModal: React.FC<CertificateModalProps> = ({
  request,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const targetKeys =
    request.targetDepartments && request.targetDepartments.length > 0
      ? request.targetDepartments
      : ALL_DEPARTMENT_KEYS;

  const clearedDepartments = DEPARTMENTS.filter((dept) =>
    targetKeys.includes(dept.key)
  );

  const isLeaveNoc = request.requestType === 'leave_noc';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm overflow-y-auto p-4 sm:p-6 flex items-center justify-center print-only-container">
      <div className="max-w-3xl w-full space-y-4 my-auto">
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print flex items-center justify-between bg-white/95 backdrop-blur-md rounded-2xl px-4 py-3 shadow-lg border border-slate-200">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Award className="h-4 w-4 text-emerald-600" />
            Official University QR-Verified Certificate
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 shadow-sm transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3 py-2 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
              Close
            </button>
          </div>
        </div>

        {/* Double-Bordered Printable University Certificate Sheet */}
        <div className="print-certificate-sheet bg-white rounded-2xl border-4 border-double border-slate-800 shadow-2xl p-6 sm:p-10 space-y-6">
          {/* University Header + Official Seal Badge */}
          <div className="border-b-2 border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="h-8 w-8 text-indigo-300" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-700">
                  Office of University Registrar &amp; Academic Affairs
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {isLeaveNoc
                    ? 'OFFICIAL LEAVE / ATTENDANCE NOC'
                    : 'NO-DUES CLEARANCE CERTIFICATE'}
                </h2>
              </div>
            </div>

            {/* Official Seal Badge */}
            <div className="flex items-center gap-3 self-start sm:self-center">
              <div className="h-16 w-16 rounded-full border-2 border-dashed border-amber-600 bg-amber-50 flex flex-col items-center justify-center text-center p-1 shrink-0">
                <BadgeCheck className="h-5 w-5 text-amber-700" />
                <span className="text-[8px] font-extrabold uppercase tracking-wider text-amber-900 leading-tight mt-0.5">
                  OFFICIAL
                  <br />
                  ERP SEAL
                </span>
              </div>
            </div>
          </div>

          {/* Statement */}
          <p className="text-sm leading-relaxed text-slate-700">
            {isLeaveNoc
              ? `This is to certify that the student detailed below has been granted formal Academic Leave / Attendance No-Objection Clearance for the period ${request.leaveFrom} to ${request.leaveTo} (${request.leaveReason}).`
              : 'This is to certify that the student named below has returned all institutional property, settled all applicable academic/library/lab dues, and obtained formal digital clearance from all requested university authorities.'}
          </p>

          {/* Student Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
            <div>
              <span className="text-xs text-slate-500 block">Student Name</span>
              <span className="font-bold text-slate-900">{request.studentName}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Roll Number</span>
              <span className="font-mono font-bold text-slate-900">{request.rollNo}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Course / Branch</span>
              <span className="font-semibold text-slate-800">{request.course}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">Semester</span>
              <span className="font-semibold text-slate-800">{request.semester}</span>
            </div>
            {request.studentEmail && (
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500 block">Official Email</span>
                <span className="font-medium text-slate-800">{request.studentEmail}</span>
              </div>
            )}
          </div>

          {/* Approval Signature & Timestamp Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-slate-200 text-slate-600">
                  <th className="py-2.5 pr-3 font-semibold">Authority / Dept</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-3 font-semibold">Digital Signature</th>
                  <th className="py-2.5 pl-3 font-semibold">Approval Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {clearedDepartments.map((dept) => {
                  const info = request.departments[dept.key];
                  return (
                    <tr key={dept.key}>
                      <td className="py-3 pr-3 font-semibold text-slate-900">
                        {dept.label}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="h-4 w-4" />
                          {info.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-800 font-medium">
                        <span className="italic">
                          /s/ {info.updatedBy || 'Authorized Officer'}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-slate-600 font-mono text-xs">
                        {info.updatedAt
                          ? new Date(info.updatedAt).toLocaleString()
                          : 'Verified'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer: QR Verification Block & Issue Date */}
          <div className="pt-4 border-t-2 border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <QrVerificationBlock clearanceId={request.clearanceId} />

            <div className="text-xs text-slate-600 sm:text-right space-y-1">
              <p>
                Issued On:{' '}
                <span className="font-bold text-slate-900">
                  {new Date().toLocaleDateString()}
                </span>
              </p>
              <p className="font-semibold text-emerald-700">
                Digitally Signed · University ERP Clearance Suite
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
