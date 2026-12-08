import {
  ALL_DEPARTMENT_KEYS,
  type AuditLogEntry,
  type ClearanceRequest,
  type DepartmentKey,
  type DepartmentStatus,
  type StaffMasterRecord,
  type User,
  type UserRole,
} from './types';

export interface DemoAccount extends User {
  password: string;
  buttonLabel: string;
  badgeText: string;
  pillColor: string;
}

/**
 * 8 built-in demo accounts covering every University ERP role.
 */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    uid: 'demo-student-cs101',
    name: 'Rahul Sharma',
    email: 'rahul.cs101@college.edu',
    password: 'DemoUser@123',
    role: 'student',
    rollNo: 'CS101',
    departmentName: 'Computer Science & Engineering',
    designation: 'Final Year Undergraduate',
    course: 'B.Tech Computer Science',
    semester: '8th Semester',
    provisionedBy: 'University Registrar · Admissions ERP',
    verified: true,
    buttonLabel: 'Student (Rahul · CS101)',
    badgeText: 'Student',
    pillColor: 'indigo',
  },
  {
    uid: 'demo-admin-library',
    name: 'Meera Krishnan',
    email: 'library.admin@college.edu',
    password: 'DemoUser@123',
    role: 'library',
    staffId: 'LIB-102',
    departmentName: 'Central Library',
    designation: 'Chief Librarian',
    provisionedBy: 'University Registrar · Staff Master',
    verified: true,
    buttonLabel: 'Library Admin',
    badgeText: 'Library',
    pillColor: 'amber',
  },
  {
    uid: 'demo-admin-accounts',
    name: 'Suresh Nair',
    email: 'accounts.admin@college.edu',
    password: 'DemoUser@123',
    role: 'accounts',
    staffId: 'ACC-205',
    departmentName: 'Accounts & Finance',
    designation: 'Senior Accounts Officer',
    provisionedBy: 'University Registrar · Staff Master',
    verified: true,
    buttonLabel: 'Accounts Admin',
    badgeText: 'Accounts',
    pillColor: 'emerald',
  },
  {
    uid: 'demo-admin-lab',
    name: 'Vikram Desai',
    email: 'lab.admin@college.edu',
    password: 'DemoUser@123',
    role: 'lab',
    staffId: 'LAB-118',
    departmentName: 'Department Laboratories',
    designation: 'Lab Superintendent',
    provisionedBy: 'University Registrar · Staff Master',
    verified: true,
    buttonLabel: 'Lab Admin',
    badgeText: 'Lab',
    pillColor: 'sky',
  },
  {
    uid: 'demo-faculty-gfm',
    name: 'Prof. Kavita Joshi',
    email: 'gfm.cse@college.edu',
    password: 'DemoUser@123',
    role: 'gfm',
    staffId: 'FAC-104',
    departmentName: 'GFM (Guardian Faculty)',
    designation: 'Guardian Faculty Mentor (CSE-A)',
    provisionedBy: 'University Registrar · Staff Master',
    verified: true,
    buttonLabel: 'GFM (Guardian Faculty)',
    badgeText: 'GFM',
    pillColor: 'teal',
  },
  {
    uid: 'demo-faculty-classteacher',
    name: 'Prof. Amitabh Kulkarni',
    email: 'classteacher.cse@college.edu',
    password: 'DemoUser@123',
    role: 'class_teacher',
    staffId: 'FAC-109',
    departmentName: 'Class Teacher',
    designation: 'Class Coordinator (BE-CSE)',
    provisionedBy: 'University Registrar · Staff Master',
    verified: true,
    buttonLabel: 'Class Teacher',
    badgeText: 'Faculty',
    pillColor: 'cyan',
  },
  {
    uid: 'demo-admin-hod',
    name: 'Dr. Ananya Rao',
    email: 'hod.cse@college.edu',
    password: 'DemoUser@123',
    role: 'hod',
    staffId: 'HOD-001',
    departmentName: 'Computer Science & Engineering',
    designation: 'Professor & Head of Department',
    provisionedBy: 'University Registrar · Staff Master',
    verified: true,
    buttonLabel: 'HOD (Head of Dept)',
    badgeText: 'HOD',
    pillColor: 'purple',
  },
  {
    uid: 'demo-super-admin',
    name: 'Dr. Rajeshwar Deshmukh',
    email: 'registrar@college.edu',
    password: 'DemoUser@123',
    role: 'super_admin',
    staffId: 'REG-001',
    departmentName: 'Office of Principal & Registrar',
    designation: 'University Registrar / Super Admin',
    provisionedBy: 'Board of Governance · Root Authority',
    verified: true,
    buttonLabel: 'Super Admin (Principal / Registrar)',
    badgeText: 'Super Admin',
    pillColor: 'rose',
  },
];

/** Default pre-populated Staff & Department Master registry records. */
export function getDefaultStaffMasterRecords(): StaffMasterRecord[] {
  const baseDate = new Date(Date.now() - 10 * 86400 * 1000).toISOString();
  return [
    {
      id: 'staff-reg-001',
      staffId: 'REG-001',
      fullName: 'Dr. Rajeshwar Deshmukh',
      email: 'registrar@college.edu',
      role: 'super_admin',
      departmentName: 'Office of Principal & Registrar',
      designation: 'University Registrar',
      status: 'Active',
      createdAt: baseDate,
      createdBy: 'Board of Governance',
    },
    {
      id: 'staff-hod-001',
      staffId: 'HOD-001',
      fullName: 'Dr. Ananya Rao',
      email: 'hod.cse@college.edu',
      role: 'hod',
      departmentName: 'Computer Science & Engineering',
      designation: 'Professor & HOD',
      status: 'Active',
      createdAt: baseDate,
      createdBy: 'Dr. Rajeshwar Deshmukh',
    },
    {
      id: 'staff-lib-102',
      staffId: 'LIB-102',
      fullName: 'Meera Krishnan',
      email: 'library.admin@college.edu',
      role: 'library',
      departmentName: 'Central Library',
      designation: 'Chief Librarian',
      status: 'Active',
      createdAt: baseDate,
      createdBy: 'Dr. Rajeshwar Deshmukh',
    },
    {
      id: 'staff-acc-205',
      staffId: 'ACC-205',
      fullName: 'Suresh Nair',
      email: 'accounts.admin@college.edu',
      role: 'accounts',
      departmentName: 'Accounts & Finance',
      designation: 'Senior Accounts Officer',
      status: 'Active',
      createdAt: baseDate,
      createdBy: 'Dr. Rajeshwar Deshmukh',
    },
    {
      id: 'staff-lab-118',
      staffId: 'LAB-118',
      fullName: 'Vikram Desai',
      email: 'lab.admin@college.edu',
      role: 'lab',
      departmentName: 'Department Laboratories',
      designation: 'Lab Superintendent',
      status: 'Active',
      createdAt: baseDate,
      createdBy: 'Dr. Ananya Rao',
    },
    {
      id: 'staff-fac-104',
      staffId: 'FAC-104',
      fullName: 'Prof. Kavita Joshi',
      email: 'gfm.cse@college.edu',
      role: 'gfm',
      departmentName: 'Computer Science & Engineering',
      designation: 'Guardian Faculty Mentor (GFM)',
      status: 'Active',
      createdAt: baseDate,
      createdBy: 'Dr. Ananya Rao',
    },
    {
      id: 'staff-fac-109',
      staffId: 'FAC-109',
      fullName: 'Prof. Amitabh Kulkarni',
      email: 'classteacher.cse@college.edu',
      role: 'class_teacher',
      departmentName: 'Computer Science & Engineering',
      designation: 'Class Teacher (Final Year)',
      status: 'Active',
      createdAt: baseDate,
      createdBy: 'Dr. Ananya Rao',
    },
  ];
}

/** Helper to create a clean pending department status object. */
export function createPendingStatus(): DepartmentStatus {
  return {
    status: 'Pending',
    remark: '',
    updatedAt: null,
  };
}

/** Helper to generate a unique, readable Clearance ID. */
export function generateClearanceId(rollNo: string): string {
  const year = new Date().getFullYear();
  const cleanRoll = rollNo.trim().toUpperCase().replace(/[^A-Z0-9]/g, '') || 'STU';
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  return `ND-${year}-${cleanRoll}-${randomCode}`;
}

/** Generates a crisp sample fee receipt image as a Base64 PNG/SVG data URL for 1-click demos. */
export function createSampleReceiptDataUrl(
  studentName: string,
  rollNo: string,
  transactionId: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="300" viewBox="0 0 520 300">
    <rect width="520" height="300" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
    <rect width="520" height="62" rx="14" fill="#0f172a"/>
    <rect y="48" width="520" height="14" fill="#0f172a"/>
    <text x="24" y="34" fill="#ffffff" font-family="Arial, sans-serif" font-size="16" font-weight="bold">UNIVERSITY OFFICIAL FEE RECEIPT</text>
    <text x="24" y="52" fill="#94a3b8" font-family="Arial, sans-serif" font-size="11">Automated Digital Clearance Verification Copy</text>
    <rect x="370" y="16" width="126" height="30" rx="6" fill="#10b981"/>
    <text x="433" y="36" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="12" font-weight="bold">PAID · VERIFIED</text>
    <text x="24" y="98" fill="#64748b" font-family="Arial, sans-serif" font-size="11">STUDENT NAME</text>
    <text x="24" y="118" fill="#0f172a" font-family="Arial, sans-serif" font-size="15" font-weight="bold">${studentName}</text>
    <text x="290" y="98" fill="#64748b" font-family="Arial, sans-serif" font-size="11">ROLL NUMBER</text>
    <text x="290" y="118" fill="#0f172a" font-family="monospace" font-size="15" font-weight="bold">${rollNo}</text>
    <line x1="24" y1="138" x2="496" y2="138" stroke="#e2e8f0" stroke-width="1"/>
    <text x="24" y="166" fill="#64748b" font-family="Arial, sans-serif" font-size="11">TRANSACTION ID</text>
    <text x="24" y="186" fill="#4338ca" font-family="monospace" font-size="14" font-weight="bold">${transactionId}</text>
    <text x="290" y="166" fill="#64748b" font-family="Arial, sans-serif" font-size="11">PAYMENT MODE</text>
    <text x="290" y="186" fill="#0f172a" font-family="Arial, sans-serif" font-size="14" font-weight="bold">UPI / University Portal</text>
    <line x1="24" y1="206" x2="496" y2="206" stroke="#e2e8f0" stroke-width="1"/>
    <text x="24" y="236" fill="#64748b" font-family="Arial, sans-serif" font-size="11">SETTLEMENT AMOUNT</text>
    <text x="24" y="258" fill="#059669" font-family="Arial, sans-serif" font-size="20" font-weight="bold">INR 50.00 (Dues Cleared)</text>
    <text x="290" y="254" fill="#64748b" font-family="Arial, sans-serif" font-size="11">Date: ${new Date().toLocaleDateString()}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * 4 sample student clearance requests (including a Leave/NOC example) used by "Seed Sample Data".
 */
export function getSampleSeedRequests(): ClearanceRequest[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const year = new Date().getFullYear();

  return [
    {
      id: 'sample-cs102',
      studentUid: 'sample-uid-cs102',
      studentName: 'Priya Nair',
      studentEmail: 'priya.cs102@college.edu',
      rollNo: 'CS102',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      clearanceId: `ND-${year}-CS102-8421`,
      requestType: 'no_dues',
      isDemo: true,
      createdAt: hoursAgo(48),
      targetDepartments: [...ALL_DEPARTMENT_KEYS],
      departments: {
        library: {
          status: 'Approved',
          remark: 'All borrowed books returned.',
          updatedAt: hoursAgo(36),
          updatedBy: 'Meera Krishnan',
        },
        accounts: {
          status: 'Approved',
          remark: 'All semester fees verified.',
          updatedAt: hoursAgo(30),
          updatedBy: 'Suresh Nair',
        },
        lab: {
          status: 'Approved',
          remark: 'Project hardware kit checked in.',
          updatedAt: hoursAgo(20),
          updatedBy: 'Vikram Desai',
        },
        gfm: {
          status: 'Approved',
          remark: 'Mentoring record verified.',
          updatedAt: hoursAgo(16),
          updatedBy: 'Prof. Kavita Joshi',
        },
        class_teacher: {
          status: 'Approved',
          remark: 'Attendance & term work cleared.',
          updatedAt: hoursAgo(14),
          updatedBy: 'Prof. Amitabh Kulkarni',
        },
        hod: {
          status: 'Approved',
          remark: 'Cleared for final degree issuance.',
          updatedAt: hoursAgo(12),
          updatedBy: 'Dr. Ananya Rao',
        },
      },
    },
    {
      id: 'sample-ec204',
      studentUid: 'sample-uid-ec204',
      studentName: 'Aarav Patel',
      studentEmail: 'aarav.ec204@college.edu',
      rollNo: 'EC204',
      course: 'B.Tech Electronics & Comm.',
      semester: '8th Semester',
      clearanceId: `ND-${year}-EC204-5190`,
      requestType: 'no_dues',
      isDemo: true,
      createdAt: hoursAgo(32),
      targetDepartments: ['library', 'accounts', 'lab', 'hod'],
      departments: {
        library: {
          status: 'Rejected',
          remark: 'Pending library fine of ₹50 for overdue textbook.',
          updatedAt: hoursAgo(18),
          updatedBy: 'Meera Krishnan',
        },
        accounts: {
          status: 'Approved',
          remark: 'Tuition balance clear.',
          updatedAt: hoursAgo(16),
          updatedBy: 'Suresh Nair',
        },
        lab: createPendingStatus(),
        gfm: createPendingStatus(),
        class_teacher: createPendingStatus(),
        hod: createPendingStatus(),
      },
    },
    {
      id: 'sample-me305',
      studentUid: 'sample-uid-me305',
      studentName: 'Sneha Verma',
      studentEmail: 'sneha.me305@college.edu',
      rollNo: 'ME305',
      course: 'B.Tech Mechanical Engg.',
      semester: '8th Semester',
      clearanceId: `NOC-${year}-ME305-3374`,
      requestType: 'leave_noc',
      leaveFrom: '2026-12-14',
      leaveTo: '2026-12-19',
      leaveReason: 'Attending National Smart India Hackathon Grand Finale',
      isDemo: true,
      createdAt: hoursAgo(12),
      targetDepartments: ['gfm', 'class_teacher'],
      departments: {
        library: createPendingStatus(),
        accounts: createPendingStatus(),
        lab: createPendingStatus(),
        gfm: {
          status: 'Approved',
          remark: 'Recommended for official hackathon duty leave.',
          updatedAt: hoursAgo(5),
          updatedBy: 'Prof. Kavita Joshi',
        },
        class_teacher: createPendingStatus(),
        hod: createPendingStatus(),
      },
    },
    {
      id: 'sample-cs103',
      studentUid: 'sample-uid-cs103',
      studentName: 'Karthik Reddy',
      studentEmail: 'karthik.cs103@college.edu',
      rollNo: 'CS103',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      clearanceId: `ND-${year}-CS103-6742`,
      requestType: 'no_dues',
      isDemo: true,
      createdAt: hoursAgo(4),
      targetDepartments: ['library', 'accounts', 'gfm', 'hod'],
      departments: {
        library: createPendingStatus(),
        accounts: createPendingStatus(),
        lab: createPendingStatus(),
        gfm: createPendingStatus(),
        class_teacher: createPendingStatus(),
        hod: createPendingStatus(),
      },
    },
  ];
}

/**
 * Generates 15 diverse demo students for testing high-volume sorting,
 * filtering, CSV export, Leave/NOC routing, and department-specific routing.
 */
export function getBulk15DemoRequests(): ClearanceRequest[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const year = new Date().getFullYear();

  const specs: Array<{
    id: string;
    name: string;
    rollNo: string;
    email: string;
    course: string;
    semester: string;
    hoursOld: number;
    requestType?: 'no_dues' | 'leave_noc';
    leaveFrom?: string;
    leaveTo?: string;
    leaveReason?: string;
    targets: DepartmentKey[];
    lib?: DepartmentStatus;
    acc?: DepartmentStatus;
    lab?: DepartmentStatus;
    gfm?: DepartmentStatus;
    ct?: DepartmentStatus;
    hod?: DepartmentStatus;
  }> = [
    {
      id: 'bulk-01',
      name: 'Aditi Kulkarni',
      rollNo: 'CS201',
      email: 'aditi.cs201@college.edu',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      hoursOld: 72,
      targets: [...ALL_DEPARTMENT_KEYS],
      lib: { status: 'Approved', remark: 'Cleared by Central Library.', updatedAt: hoursAgo(60), updatedBy: 'Meera Krishnan' },
      acc: { status: 'Approved', remark: 'Tuition & exam fees settled.', updatedAt: hoursAgo(55), updatedBy: 'Suresh Nair' },
      lab: { status: 'Approved', remark: 'Hardware kit returned.', updatedAt: hoursAgo(48), updatedBy: 'Vikram Desai' },
      gfm: { status: 'Approved', remark: 'Mentor sign-off complete.', updatedAt: hoursAgo(44), updatedBy: 'Prof. Kavita Joshi' },
      ct: { status: 'Approved', remark: 'Attendance 89% verified.', updatedAt: hoursAgo(40), updatedBy: 'Prof. Amitabh Kulkarni' },
      hod: { status: 'Pending', remark: '', updatedAt: null },
    },
    {
      id: 'bulk-02',
      name: 'Rohan Malhotra',
      rollNo: 'CS202',
      email: 'rohan.cs202@college.edu',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      hoursOld: 68,
      targets: ['library', 'accounts', 'lab', 'hod'],
      lib: { status: 'Rejected', remark: 'Pending library fine of ₹120 for 2 overdue books.', updatedAt: hoursAgo(40), updatedBy: 'Meera Krishnan' },
      lab: { status: 'Approved', remark: 'Cleared by Department Laboratories.', updatedAt: hoursAgo(38), updatedBy: 'Vikram Desai' },
    },
    {
      id: 'bulk-03',
      name: 'Neha Deshmukh',
      rollNo: 'EC205',
      email: 'neha.ec205@college.edu',
      course: 'B.Tech Electronics & Comm.',
      semester: '8th Semester',
      hoursOld: 62,
      targets: ['library', 'accounts', 'lab', 'hod'],
      lib: { status: 'Approved', remark: 'No books issued.', updatedAt: hoursAgo(50), updatedBy: 'Meera Krishnan' },
      acc: { status: 'Rejected', remark: 'Pending hostel mess balance of ₹1,450.', updatedAt: hoursAgo(35), updatedBy: 'Suresh Nair' },
      lab: { status: 'Rejected', remark: 'Oscilloscope probe kit pending return.', updatedAt: hoursAgo(34), updatedBy: 'Vikram Desai' },
    },
    {
      id: 'bulk-04',
      name: 'Siddharth Joshi',
      rollNo: 'ME208',
      email: 'siddharth.me208@college.edu',
      course: 'B.Tech Mechanical Engg.',
      semester: '8th Semester',
      hoursOld: 58,
      targets: [...ALL_DEPARTMENT_KEYS],
      lib: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(44), updatedBy: 'Meera Krishnan' },
      acc: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(42), updatedBy: 'Suresh Nair' },
      lab: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(40), updatedBy: 'Vikram Desai' },
      gfm: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(36), updatedBy: 'Prof. Kavita Joshi' },
      ct: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(34), updatedBy: 'Prof. Amitabh Kulkarni' },
      hod: { status: 'Approved', remark: 'Final clearance approved.', updatedAt: hoursAgo(30), updatedBy: 'Dr. Ananya Rao' },
    },
    {
      id: 'bulk-05',
      name: 'Ishita Chatterjee',
      rollNo: 'CS209',
      email: 'ishita.cs209@college.edu',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      hoursOld: 52,
      requestType: 'leave_noc',
      leaveFrom: '2026-12-18',
      leaveTo: '2026-12-22',
      leaveReason: 'IEEE International Conference Paper Presentation',
      targets: ['gfm', 'class_teacher', 'hod'],
      gfm: { status: 'Approved', remark: 'Conference invite verified.', updatedAt: hoursAgo(32), updatedBy: 'Prof. Kavita Joshi' },
      ct: { status: 'Pending', remark: '', updatedAt: null },
    },
    {
      id: 'bulk-06',
      name: 'Varun Iyer',
      rollNo: 'IT104',
      email: 'varun.it104@college.edu',
      course: 'B.Tech Information Tech.',
      semester: '8th Semester',
      hoursOld: 46,
      targets: ['library', 'accounts', 'lab', 'hod'],
      hod: { status: 'Rejected', remark: 'Final project bound report submission pending.', updatedAt: hoursAgo(20), updatedBy: 'Dr. Ananya Rao' },
    },
    {
      id: 'bulk-07',
      name: 'Pooja Bansal',
      rollNo: 'IT112',
      email: 'pooja.it112@college.edu',
      course: 'B.Tech Information Tech.',
      semester: '8th Semester',
      hoursOld: 42,
      targets: ['library', 'accounts', 'lab', 'gfm', 'class_teacher', 'hod'],
      lib: { status: 'Approved', remark: 'Library card surrendered.', updatedAt: hoursAgo(28), updatedBy: 'Meera Krishnan' },
      acc: { status: 'Approved', remark: 'No dues.', updatedAt: hoursAgo(27), updatedBy: 'Suresh Nair' },
    },
    {
      id: 'bulk-08',
      name: 'Manish Tiwari',
      rollNo: 'CE301',
      email: 'manish.ce301@college.edu',
      course: 'B.Tech Civil Engineering',
      semester: '8th Semester',
      hoursOld: 38,
      targets: ['library', 'lab', 'hod'],
      lib: { status: 'Rejected', remark: 'Reference book "Structural Analysis" not returned.', updatedAt: hoursAgo(22), updatedBy: 'Meera Krishnan' },
      lab: { status: 'Approved', remark: 'Survey instruments checked in.', updatedAt: hoursAgo(24), updatedBy: 'Vikram Desai' },
    },
    {
      id: 'bulk-09',
      name: 'Divya Menon',
      rollNo: 'CS215',
      email: 'divya.cs215@college.edu',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      hoursOld: 34,
      targets: ['library', 'accounts', 'lab', 'gfm', 'class_teacher', 'hod'],
      lib: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(20), updatedBy: 'Meera Krishnan' },
      lab: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(18), updatedBy: 'Vikram Desai' },
      gfm: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(16), updatedBy: 'Prof. Kavita Joshi' },
    },
    {
      id: 'bulk-10',
      name: 'Arjun Sengupta',
      rollNo: 'EC218',
      email: 'arjun.ec218@college.edu',
      course: 'B.Tech Electronics & Comm.',
      semester: '8th Semester',
      hoursOld: 28,
      targets: ['library', 'accounts', 'lab', 'hod'],
      acc: { status: 'Rejected', remark: 'Convocation & caution deposit adjustment pending.', updatedAt: hoursAgo(15), updatedBy: 'Suresh Nair' },
    },
    {
      id: 'bulk-11',
      name: 'Kavya Subramanian',
      rollNo: 'CS220',
      email: 'kavya.cs220@college.edu',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      hoursOld: 22,
      targets: ['library', 'accounts', 'lab', 'hod'],
      lib: { status: 'Approved', remark: 'All books returned.', updatedAt: hoursAgo(12), updatedBy: 'Meera Krishnan' },
      acc: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(11), updatedBy: 'Suresh Nair' },
      lab: { status: 'Approved', remark: 'Cleared.', updatedAt: hoursAgo(10), updatedBy: 'Vikram Desai' },
      hod: { status: 'Approved', remark: 'Approved for graduation.', updatedAt: hoursAgo(8), updatedBy: 'Dr. Ananya Rao' },
    },
    {
      id: 'bulk-12',
      name: 'Nikhil Agarwal',
      rollNo: 'ME312',
      email: 'nikhil.me312@college.edu',
      course: 'B.Tech Mechanical Engg.',
      semester: '8th Semester',
      hoursOld: 18,
      targets: ['accounts', 'lab'],
      lab: { status: 'Rejected', remark: 'Lab breakage charge of ₹250 pending.', updatedAt: hoursAgo(9), updatedBy: 'Vikram Desai' },
    },
    {
      id: 'bulk-13',
      name: 'Tanvi Saxena',
      rollNo: 'IT125',
      email: 'tanvi.it125@college.edu',
      course: 'B.Tech Information Tech.',
      semester: '8th Semester',
      hoursOld: 14,
      requestType: 'leave_noc',
      leaveFrom: '2026-12-15',
      leaveTo: '2026-12-17',
      leaveReason: 'Inter-University Robotics Workshop',
      targets: ['gfm', 'class_teacher'],
      gfm: { status: 'Pending', remark: '', updatedAt: null },
      ct: { status: 'Rejected', remark: 'Attendance currently 71%. Submit medical/event letter first.', updatedAt: hoursAgo(6), updatedBy: 'Prof. Amitabh Kulkarni' },
    },
    {
      id: 'bulk-14',
      name: 'Harshvardhan Rao',
      rollNo: 'CS230',
      email: 'harsh.cs230@college.edu',
      course: 'B.Tech Computer Science',
      semester: '8th Semester',
      hoursOld: 8,
      targets: [...ALL_DEPARTMENT_KEYS],
    },
    {
      id: 'bulk-15',
      name: 'Zoya Khan',
      rollNo: 'EC233',
      email: 'zoya.ec233@college.edu',
      course: 'B.Tech Electronics & Comm.',
      semester: '8th Semester',
      hoursOld: 3,
      targets: ['library', 'accounts', 'lab', 'gfm', 'class_teacher', 'hod'],
      lib: { status: 'Approved', remark: 'No overdue items.', updatedAt: hoursAgo(2), updatedBy: 'Meera Krishnan' },
    },
  ];

  return specs.map((item, idx) => ({
    id: item.id,
    studentUid: `bulk-uid-${item.id}`,
    studentName: item.name,
    studentEmail: item.email,
    rollNo: item.rollNo,
    course: item.course,
    semester: item.semester,
    clearanceId: `${item.requestType === 'leave_noc' ? 'NOC' : 'ND'}-${year}-${item.rollNo}-${4100 + idx * 17}`,
    requestType: item.requestType || 'no_dues',
    ...(item.leaveFrom ? { leaveFrom: item.leaveFrom } : {}),
    ...(item.leaveTo ? { leaveTo: item.leaveTo } : {}),
    ...(item.leaveReason ? { leaveReason: item.leaveReason } : {}),
    isDemo: true,
    createdAt: hoursAgo(item.hoursOld),
    targetDepartments: item.targets,
    departments: {
      library: item.lib || createPendingStatus(),
      accounts: item.acc || createPendingStatus(),
      lab: item.lab || createPendingStatus(),
      gfm: item.gfm || createPendingStatus(),
      class_teacher: item.ct || createPendingStatus(),
      hod: item.hod || createPendingStatus(),
    },
  }));
}

/** Seed initial audit logs so the System Audit Log looks informative immediately. */
export function getInitialDemoAuditLogs(): AuditLogEntry[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const year = new Date().getFullYear();

  return [
    {
      id: 'audit-init-1',
      timestamp: hoursAgo(48),
      actorName: 'Priya Nair',
      actorRole: 'student',
      actorEmail: 'priya.cs102@college.edu',
      actorStaffId: 'CS102',
      actionType: 'CREATED',
      targetStudentName: 'Priya Nair',
      targetRollNo: 'CS102',
      clearanceId: `ND-${year}-CS102-8421`,
      department: 'Student Portal',
      remarkDetails: 'Submitted No-Dues Clearance to 6 departments.',
    },
    {
      id: 'audit-init-2',
      timestamp: hoursAgo(18),
      actorName: 'Meera Krishnan',
      actorRole: 'library',
      actorEmail: 'library.admin@college.edu',
      actorStaffId: 'LIB-102',
      actionType: 'REJECTED',
      targetStudentName: 'Aarav Patel',
      targetRollNo: 'EC204',
      clearanceId: `ND-${year}-EC204-5190`,
      department: 'Central Library',
      remarkDetails: 'Pending library fine of ₹50 for overdue textbook.',
    },
    {
      id: 'audit-init-3',
      timestamp: hoursAgo(12),
      actorName: 'Dr. Ananya Rao',
      actorRole: 'hod',
      actorEmail: 'hod.cse@college.edu',
      actorStaffId: 'HOD-001',
      actionType: 'APPROVED',
      targetStudentName: 'Priya Nair',
      targetRollNo: 'CS102',
      clearanceId: `ND-${year}-CS102-8421`,
      department: 'Head of Department (HOD)',
      remarkDetails: 'Cleared for final degree issuance.',
    },
  ];
}

/** Infers a role from an email address if no Firestore user doc exists. */
export function inferRoleFromEmail(email: string): UserRole {
  const lower = email.toLowerCase();
  if (lower.includes('registrar') || lower.includes('principal') || lower.includes('super')) {
    return 'super_admin';
  }
  if (lower.includes('library')) return 'library';
  if (lower.includes('accounts')) return 'accounts';
  if (lower.includes('lab')) return 'lab';
  if (lower.includes('gfm')) return 'gfm';
  if (lower.includes('classteacher') || lower.includes('class_teacher')) return 'class_teacher';
  if (lower.includes('hod')) return 'hod';
  return 'student';
}

// ---------------------------------------------------------------------------
// Local Demo Mode Storage (used when Firebase config keys are placeholders)
// ---------------------------------------------------------------------------

const DEMO_REQUESTS_STORAGE_KEY = 'nodues_demo_requests_v2';
const DEMO_USER_STORAGE_KEY = 'nodues_demo_current_user_v2';
const DEMO_STAFF_STORAGE_KEY = 'nodues_demo_staff_master_v2';
const DEMO_AUDIT_STORAGE_KEY = 'nodues_demo_audit_logs_v2';

export const DEMO_SYNC_EVENT = 'nodues-demo-requests-updated';
export const DEMO_STAFF_SYNC_EVENT = 'nodues-demo-staff-updated';
export const DEMO_AUDIT_SYNC_EVENT = 'nodues-demo-audit-updated';

export function readDemoRequests(): ClearanceRequest[] {
  try {
    const raw = localStorage.getItem(DEMO_REQUESTS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ClearanceRequest[];
  } catch {
    return [];
  }
}

export function writeDemoRequests(requests: ClearanceRequest[]): void {
  localStorage.setItem(DEMO_REQUESTS_STORAGE_KEY, JSON.stringify(requests));
  window.dispatchEvent(new CustomEvent(DEMO_SYNC_EVENT));
}

export function readDemoUser(): User | null {
  try {
    const raw = localStorage.getItem(DEMO_USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function writeDemoUser(user: User | null): void {
  if (!user) {
    localStorage.removeItem(DEMO_USER_STORAGE_KEY);
  } else {
    localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(user));
  }
}

export function readDemoStaffMaster(): StaffMasterRecord[] {
  try {
    const raw = localStorage.getItem(DEMO_STAFF_STORAGE_KEY);
    if (!raw) {
      const defaults = getDefaultStaffMasterRecords();
      localStorage.setItem(DEMO_STAFF_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw) as StaffMasterRecord[];
  } catch {
    return getDefaultStaffMasterRecords();
  }
}

export function writeDemoStaffMaster(records: StaffMasterRecord[]): void {
  localStorage.setItem(DEMO_STAFF_STORAGE_KEY, JSON.stringify(records));
  window.dispatchEvent(new CustomEvent(DEMO_STAFF_SYNC_EVENT));
}

export function readDemoAuditLogs(): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(DEMO_AUDIT_STORAGE_KEY);
    if (!raw) {
      const defaults = getInitialDemoAuditLogs();
      localStorage.setItem(DEMO_AUDIT_STORAGE_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw) as AuditLogEntry[];
  } catch {
    return getInitialDemoAuditLogs();
  }
}

export function appendDemoAuditLog(entry: AuditLogEntry): void {
  const existing = readDemoAuditLogs();
  localStorage.setItem(DEMO_AUDIT_STORAGE_KEY, JSON.stringify([entry, ...existing]));
  window.dispatchEvent(new CustomEvent(DEMO_AUDIT_SYNC_EVENT));
}
