/**
 * Core TypeScript interfaces and department metadata for the
 * University ERP & Student Clearance Suite.
 */

export type UserRole =
  | 'student'
  | 'library'
  | 'accounts'
  | 'lab'
  | 'gfm'
  | 'class_teacher'
  | 'hod'
  | 'super_admin';

export type DepartmentKey =
  | 'library'
  | 'accounts'
  | 'lab'
  | 'gfm'
  | 'class_teacher'
  | 'hod';

export type StaffRole = Exclude<UserRole, 'student'>;

export type RequestType = 'no_dues' | 'leave_noc';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export type AuditActionType =
  | 'CREATED'
  | 'APPROVED'
  | 'REJECTED'
  | 'RE_REQUESTED'
  | 'STAFF_PROVISIONED';

/** Represents a logged-in user (Student, Faculty, Department Admin, or Super Admin). */
export interface User {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  rollNo?: string;
  staffId?: string;
  departmentName?: string;
  designation?: string;
  course?: string;
  semester?: string;
  provisionedBy?: string;
  verified?: boolean;
}

/** Tracks approval state, admin remarks, and uploaded payment/proof receipt for one approver. */
export interface DepartmentStatus {
  status: ApprovalStatus;
  remark: string;
  updatedAt: string | null;
  updatedBy?: string;
  updatedByRole?: string;
  proofImage?: string;
  transactionId?: string;
  proofUploadedAt?: string;
}

/** Represents a student's clearance or Leave/NOC application in Firestore. */
export interface ClearanceRequest {
  id: string;
  studentUid: string;
  studentName: string;
  studentEmail: string;
  rollNo: string;
  course: string;
  semester: string;
  clearanceId: string;
  requestType: RequestType;
  leaveFrom?: string;
  leaveTo?: string;
  leaveReason?: string;
  createdAt: string;
  /** List of specific departments/approvers this request was routed to. */
  targetDepartments: DepartmentKey[];
  /** Marks demo/seeded requests for Hackathon/Demo sandbox seeding. */
  isDemo?: boolean;
  departments: {
    library: DepartmentStatus;
    accounts: DepartmentStatus;
    lab: DepartmentStatus;
    gfm: DepartmentStatus;
    class_teacher: DepartmentStatus;
    hod: DepartmentStatus;
  };
}

/** Official staff & faculty directory entry stored in `staff_master`. */
export interface StaffMasterRecord {
  id: string;
  staffId: string;
  fullName: string;
  email: string;
  role: StaffRole;
  departmentName: string;
  designation: string;
  status: 'Active' | 'Suspended';
  createdAt: string;
  createdBy: string;
}

/** Immutable audit trail record stored in `audit_logs`. */
export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  actorEmail: string;
  actorStaffId: string;
  actionType: AuditActionType;
  targetStudentName: string;
  targetRollNo: string;
  clearanceId: string;
  department: string;
  remarkDetails: string;
}

/** Display metadata for the 6 approver departments / faculty roles. */
export interface DepartmentInfo {
  key: DepartmentKey;
  label: string;
  shortLabel: string;
  description: string;
}

export const DEPARTMENTS: DepartmentInfo[] = [
  {
    key: 'library',
    label: 'Central Library',
    shortLabel: 'Library',
    description: 'Book returns, library card & overdue fines',
  },
  {
    key: 'accounts',
    label: 'Accounts & Finance',
    shortLabel: 'Accounts',
    description: 'Tuition fees, exam fees & caution deposit',
  },
  {
    key: 'lab',
    label: 'Department Laboratories',
    shortLabel: 'Lab',
    description: 'Lab equipment, kits & project hardware',
  },
  {
    key: 'gfm',
    label: 'GFM (Guardian Faculty)',
    shortLabel: 'GFM',
    description: 'Mentoring sign-off, leave approval & parent intimation',
  },
  {
    key: 'class_teacher',
    label: 'Class Teacher',
    shortLabel: 'Class Teacher',
    description: 'Attendance verification & academic conduct',
  },
  {
    key: 'hod',
    label: 'Head of Department (HOD)',
    shortLabel: 'HOD',
    description: 'Final departmental sign-off & institutional clearance',
  },
];

export const ALL_DEPARTMENT_KEYS: DepartmentKey[] = [
  'library',
  'accounts',
  'lab',
  'gfm',
  'class_teacher',
  'hod',
];

export const LEAVE_NOC_DEFAULT_DEPARTMENTS: DepartmentKey[] = [
  'gfm',
  'class_teacher',
];

/** Helper to map any department key or user role to a readable title. */
export function getDepartmentLabel(role: DepartmentKey | UserRole): string {
  if (role === 'student') return 'Student';
  if (role === 'super_admin') return 'Principal / Registrar (Super Admin)';
  const found = DEPARTMENTS.find((dept) => dept.key === role);
  return found ? found.label : role;
}
