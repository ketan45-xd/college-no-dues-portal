import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Crown,
  FlaskConical,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { auth, db, isFirebaseConfigured } from '../firebase';
import { authenticateDemoAccount, formatAuthError } from '../authHelpers';
import { DEMO_ACCOUNTS, inferRoleFromEmail, type DemoAccount } from '../demoData';
import { getDepartmentLabel, type User, type UserRole } from '../types';
import { AdminPinModal, isAdminSessionUnlocked } from './AdminPinModal';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  onShowToast,
}) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [rollNo, setRollNo] = useState('');
  const [course, setCourse] = useState('B.Tech Computer Science');
  const [semester, setSemester] = useState('8th Semester');
  const [loading, setLoading] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<UserRole | null>(null);
  const [pendingDemoAccount, setPendingDemoAccount] =
    useState<DemoAccount | null>(null);
  const [pendingLocalAdmin, setPendingLocalAdmin] = useState<User | null>(null);
  const [verifyingPinAction, setVerifyingPinAction] = useState(false);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      onShowToast('Please enter both email and password.', 'error');
      return;
    }

    // Local Demo Mode fallback
    if (!isFirebaseConfigured || !auth || !db) {
      const matchedDemo = DEMO_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (matchedDemo) {
        if (matchedDemo.role !== 'student' && !isAdminSessionUnlocked()) {
          setPendingLocalAdmin(matchedDemo);
          return;
        }
        onLoginSuccess(matchedDemo);
        onShowToast(`Signed in as ${matchedDemo.name} (Local Demo Mode).`, 'success');
        return;
      }

      const selectedRole = isRegisterMode ? role : inferRoleFromEmail(email);
      const localUser: User = {
        uid: `local-${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        name: name.trim() || email.split('@')[0],
        email: email.trim(),
        role: selectedRole,
        departmentName:
          selectedRole === 'student' ? course.trim() : 'University Department',
        designation:
          selectedRole === 'student' ? 'Student' : 'Department Administrator',
        provisionedBy: 'University Registrar · Self-Service',
        verified: true,
        ...(selectedRole === 'student'
          ? {
              rollNo: rollNo.trim().toUpperCase() || 'CS199',
              course: course.trim() || 'B.Tech Computer Science',
              semester: semester.trim() || '8th Semester',
            }
          : {
              staffId: `FAC-${Math.floor(100 + Math.random() * 899)}`,
            }),
      };

      if (localUser.role !== 'student' && !isAdminSessionUnlocked()) {
        setPendingLocalAdmin(localUser);
        return;
      }

      onLoginSuccess(localUser);
      onShowToast(`Signed in as ${localUser.name} (Local Demo Mode).`, 'success');
      return;
    }

    setLoading(true);
    try {
      if (isRegisterMode) {
        if (!name.trim()) {
          onShowToast('Please enter your full name.', 'error');
          setLoading(false);
          return;
        }
        if (role === 'student' && !rollNo.trim()) {
          onShowToast('Please enter your student Roll Number.', 'error');
          setLoading(false);
          return;
        }

        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const newUser: User = {
          uid: cred.user.uid,
          name: name.trim(),
          email: email.trim(),
          role,
          provisionedBy: 'University Registrar · Portal Registration',
          verified: true,
          ...(role === 'student'
            ? {
                rollNo: rollNo.trim().toUpperCase(),
                course: course.trim() || 'B.Tech Computer Science',
                semester: semester.trim() || '8th Semester',
                departmentName: course.trim() || 'B.Tech Computer Science',
                designation: 'Undergraduate Student',
              }
            : {
                staffId: `FAC-${Math.floor(100 + Math.random() * 899)}`,
                departmentName: 'University Department',
                designation: 'Department Approver',
              }),
        };

        await setDoc(doc(db, 'users', cred.user.uid), newUser);
        onLoginSuccess(newUser);
        onShowToast(`Account created! Welcome, ${newUser.name}.`, 'success');
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const userSnap = await getDoc(doc(db, 'users', cred.user.uid));

        if (userSnap.exists()) {
          const profile = userSnap.data() as User;
          onLoginSuccess(profile);
          onShowToast(`Welcome back, ${profile.name}!`, 'success');
        } else {
          const inferredRole = inferRoleFromEmail(cred.user.email || email);
          const fallbackUser: User = {
            uid: cred.user.uid,
            name: cred.user.displayName || email.split('@')[0],
            email: cred.user.email || email.trim(),
            role: inferredRole,
            verified: true,
            provisionedBy: 'University Registrar · Staff Master',
            ...(inferredRole === 'student'
              ? {
                  rollNo: 'CS101',
                  course: 'B.Tech Computer Science',
                  semester: '8th Semester',
                  departmentName: 'Computer Science & Engineering',
                  designation: 'Undergraduate Student',
                }
              : {
                  staffId: `FAC-${Math.floor(100 + Math.random() * 899)}`,
                  departmentName: 'University Department',
                  designation: 'Department Officer',
                }),
          };
          await setDoc(doc(db, 'users', cred.user.uid), fallbackUser);
          onLoginSuccess(fallbackUser);
          onShowToast(`Signed in as ${fallbackUser.name}.`, 'success');
        }
      }
    } catch (error) {
      onShowToast(formatAuthError(error), 'error');
    } finally {
      setLoading(false);
    }
  };

  const executeDemoLogin = async (demoAccount: DemoAccount) => {
    setDemoLoadingRole(demoAccount.role);
    try {
      const profile = await authenticateDemoAccount(demoAccount);
      onLoginSuccess(profile);
      onShowToast(
        `Signed in as ${profile.name} (${demoAccount.badgeText})`,
        isFirebaseConfigured ? 'success' : 'info'
      );
    } catch (error) {
      onShowToast(formatAuthError(error), 'error');
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handleDemoLogin = async (demoAccount: DemoAccount) => {
    // Students enter immediately with 1 click; all admin/faculty roles require PIN if not unlocked
    if (demoAccount.role !== 'student' && !isAdminSessionUnlocked()) {
      setPendingDemoAccount(demoAccount);
      return;
    }
    await executeDemoLogin(demoAccount);
  };

  const getRolePillStyle = (pillColor: string) => {
    const styles: Record<string, string> = {
      indigo: 'bg-indigo-50/90 border-indigo-200 text-indigo-950 hover:bg-indigo-100',
      amber: 'bg-amber-50/90 border-amber-200 text-amber-950 hover:bg-amber-100',
      emerald: 'bg-emerald-50/90 border-emerald-200 text-emerald-950 hover:bg-emerald-100',
      sky: 'bg-sky-50/90 border-sky-200 text-sky-950 hover:bg-sky-100',
      teal: 'bg-teal-50/90 border-teal-200 text-teal-950 hover:bg-teal-100',
      cyan: 'bg-cyan-50/90 border-cyan-200 text-cyan-950 hover:bg-cyan-100',
      purple: 'bg-purple-50/90 border-purple-200 text-purple-950 hover:bg-purple-100',
      rose: 'bg-rose-50/90 border-rose-200 text-rose-950 hover:bg-rose-100',
    };
    return styles[pillColor] || styles.indigo;
  };

  const getRoleIcon = (demoRole: UserRole) => {
    switch (demoRole) {
      case 'student':
        return <GraduationCap className="h-4 w-4 text-indigo-600 shrink-0" />;
      case 'library':
        return <BookOpen className="h-4 w-4 text-amber-600 shrink-0" />;
      case 'accounts':
        return <Wallet className="h-4 w-4 text-emerald-600 shrink-0" />;
      case 'lab':
        return <FlaskConical className="h-4 w-4 text-sky-600 shrink-0" />;
      case 'gfm':
        return <UserCheck className="h-4 w-4 text-teal-600 shrink-0" />;
      case 'class_teacher':
        return <CalendarCheck className="h-4 w-4 text-cyan-600 shrink-0" />;
      case 'hod':
        return <Building2 className="h-4 w-4 text-purple-600 shrink-0" />;
      case 'super_admin':
        return <Crown className="h-4 w-4 text-rose-600 shrink-0" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100">
      {/* LEFT HERO PANEL (55%) */}
      <div
        className="lg:w-[55%] relative overflow-hidden text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between"
        style={{
          background: 'linear-gradient(135deg, #0F172A 0%, #161B3A 50%, #1E1B4B 100%)',
        }}
      >
        {/* Subtle CSS Grid Pattern Overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 space-y-8">
          {/* Top Brand */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shadow-inner">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-300">
                  University ERP Suite
                </p>
                <h1 className="text-lg font-bold tracking-tight text-white">
                  No-Dues &amp; Clearance Portal
                </h1>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              RLS &amp; Audit Active
            </span>
          </div>

          {/* Headline */}
          <div className="space-y-4 max-w-xl pt-2">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
              Zero Paperwork.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300">
                Real-Time Campus Clearance.
              </span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Route student No-Dues and Official Leave NOCs across Library, Accounts,
              Labs, GFM, Class Teachers, and HOD with tamper-proof audit logs, receipt
              verification, and QR-verified certificates.
            </p>
          </div>

          {/* Live Status Preview Card */}
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 shadow-2xl space-y-4 max-w-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                  Live Clearance Preview
                </span>
              </div>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-slate-900/70 text-emerald-300 border border-emerald-500/30">
                ND-2026-CS101-8421
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 p-2.5">
                <p className="text-emerald-300 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Library
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">Cleared · 10:14 AM</p>
              </div>
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 p-2.5">
                <p className="text-emerald-300 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Accounts
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">Receipt Verified</p>
              </div>
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/25 p-2.5">
                <p className="text-amber-300 font-semibold flex items-center gap-1">
                  <ClipboardCheck className="h-3.5 w-3.5" /> HOD
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">Pending Final Sign</p>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step Visual Workflow */}
        <div className="relative z-10 pt-8 mt-8 border-t border-white/10">
          <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-300 mb-3">
            How It Works
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-2.5">
              <span className="font-mono font-bold text-indigo-300">01.</span>
              <span className="font-semibold text-white">Targeted Request</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 ml-auto hidden sm:block" />
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-2.5">
              <span className="font-mono font-bold text-sky-300">02.</span>
              <span className="font-semibold text-white">Real-Time Dept Sync</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 ml-auto hidden sm:block" />
            </div>
            <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-2.5">
              <span className="font-mono font-bold text-emerald-300">03.</span>
              <span className="font-semibold text-white flex items-center gap-1.5">
                QR Verified Certificate <QrCode className="h-3.5 w-3.5 text-emerald-300" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT AUTH PANEL (45%) */}
      <div className="lg:w-[45%] flex flex-col justify-center p-5 sm:p-8 lg:p-10 bg-slate-50">
        <div className="max-w-lg w-full mx-auto space-y-5">
          {/* Firebase Status Strip */}
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
              isFirebaseConfigured
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {isFirebaseConfigured ? (
              <span>
                <strong>Live Firebase Connected:</strong> Auth, Firestore RLS &amp; Audit active.
              </span>
            ) : (
              <span>
                <strong>Demo Sandbox Active:</strong> Paste keys in{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">src/firebase.ts</code>{' '}
                for live cloud sync.
              </span>
            )}
          </div>

          {/* Elevated Quick Demo Access Card */}
          <div className="bg-white/95 backdrop-blur rounded-2xl border border-slate-200 shadow-lg shadow-slate-200/60 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Quick Demo Access
                </h2>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                8 ERP Roles
              </span>
            </div>
            <p className="text-xs text-slate-500">
              One-click sign-in to test any student, faculty, admin, or registrar workflow.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
              {DEMO_ACCOUNTS.map((acc) => {
                const isBusy = demoLoadingRole === acc.role;
                return (
                  <button
                    key={acc.uid}
                    type="button"
                    disabled={demoLoadingRole !== null || loading}
                    onClick={() => handleDemoLogin(acc)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-all shadow-xs ${getRolePillStyle(
                      acc.pillColor
                    )} disabled:opacity-60`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      {getRoleIcon(acc.role)}
                      <span className="truncate">
                        {isBusy ? 'Signing in...' : acc.buttonLabel}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-white/80 border border-black/10 shrink-0">
                      {acc.role !== 'student' && !isAdminSessionUnlocked() && (
                        <Lock className="h-2.5 w-2.5 text-slate-500" />
                      )}
                      {acc.badgeText}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Email / Password Sign-In Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg shadow-slate-200/50 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  {isRegisterMode ? 'Provision New Account' : 'Sign in with College Email'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isRegisterMode
                    ? 'Register a student or faculty identity'
                    : 'Protected by Row-Level Security & Audit Logging'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRegisterMode((prev) => !prev)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                {isRegisterMode ? (
                  <>
                    <LogIn className="h-3.5 w-3.5" /> Sign In
                  </>
                ) : (
                  <>
                    <UserPlus className="h-3.5 w-3.5" /> Register
                  </>
                )}
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {isRegisterMode && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Rahul Sharma"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Assigned Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="student">Student</option>
                        <option value="library">Library Admin</option>
                        <option value="accounts">Accounts Admin</option>
                        <option value="lab">Lab Admin</option>
                        <option value="gfm">GFM (Guardian Faculty)</option>
                        <option value="class_teacher">Class Teacher</option>
                        <option value="hod">HOD</option>
                        <option value="super_admin">Super Admin (Registrar)</option>
                      </select>
                    </div>
                  </div>

                  {role === 'student' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Roll No
                        </label>
                        <input
                          type="text"
                          value={rollNo}
                          onChange={(e) => setRollNo(e.target.value)}
                          placeholder="CS101"
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Course
                        </label>
                        <input
                          type="text"
                          value={course}
                          onChange={(e) => setCourse(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Semester
                        </label>
                        <input
                          type="text"
                          value={semester}
                          onChange={(e) => setSemester(e.target.value)}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  College Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || demoLoadingRole !== null}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white font-semibold text-sm py-2.5 px-4 shadow-sm transition-colors disabled:opacity-60"
              >
                <Lock className="h-3.5 w-3.5" />
                {loading
                  ? 'Authenticating...'
                  : isRegisterMode
                  ? 'Create Official Account'
                  : 'Sign In to ERP Portal'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Admin / Faculty Security PIN Modal */}
      {(pendingDemoAccount || pendingLocalAdmin) && (
        <AdminPinModal
          targetRoleLabel={
            pendingDemoAccount
              ? pendingDemoAccount.buttonLabel
              : getDepartmentLabel(pendingLocalAdmin!.role)
          }
          targetAccountName={
            pendingDemoAccount
              ? pendingDemoAccount.name
              : pendingLocalAdmin?.name
          }
          verifying={verifyingPinAction}
          onVerified={async () => {
            setVerifyingPinAction(true);
            try {
              if (pendingDemoAccount) {
                const target = pendingDemoAccount;
                setPendingDemoAccount(null);
                await executeDemoLogin(target);
              } else if (pendingLocalAdmin) {
                const targetUser = pendingLocalAdmin;
                setPendingLocalAdmin(null);
                onLoginSuccess(targetUser);
                onShowToast(
                  `Verified & signed in as ${targetUser.name}.`,
                  'success'
                );
              }
            } finally {
              setVerifyingPinAction(false);
            }
          }}
          onCancel={() => {
            setPendingDemoAccount(null);
            setPendingLocalAdmin(null);
          }}
        />
      )}
    </div>
  );
};
