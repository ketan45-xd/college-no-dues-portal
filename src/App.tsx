import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Info,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { auth, db, isFirebaseConfigured } from './firebase';
import { authenticateDemoAccount, formatAuthError } from './authHelpers';
import {
  DEMO_ACCOUNTS,
  inferRoleFromEmail,
  readDemoUser,
  writeDemoUser,
} from './demoData';
import { getDepartmentLabel, type User, type UserRole } from './types';
import { LoginView } from './components/LoginView';
import { StudentDashboard } from './components/StudentDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { OfficialProfileModal } from './components/OfficialProfileModal';
import {
  AdminPinModal,
  clearAdminSession,
  isAdminSessionUnlocked,
} from './components/AdminPinModal';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [adminPinUnlocked, setAdminPinUnlocked] = useState<boolean>(() =>
    isAdminSessionUnlocked()
  );
  const [pendingSwitchRole, setPendingSwitchRole] = useState<UserRole | null>(null);
  const [showSessionGateModal, setShowSessionGateModal] = useState(false);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      setToast({ id: Date.now(), message, type });
    },
    []
  );

  // Auto-dismiss toast notifications after 4 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Restore logged-in session (Firebase Auth when configured, or localStorage in Demo Mode)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setCurrentUser(readDemoUser());
      setAuthChecking(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCurrentUser(null);
        setAuthChecking(false);
        return;
      }

      try {
        const userSnap = await getDoc(doc(db!, 'users', firebaseUser.uid));
        if (userSnap.exists()) {
          setCurrentUser(userSnap.data() as User);
        } else {
          const email = firebaseUser.email || '';
          const inferredRole = inferRoleFromEmail(email);
          setCurrentUser({
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || email.split('@')[0] || 'User',
            email,
            role: inferredRole,
            verified: true,
            provisionedBy: 'University Registrar / Staff Master',
            ...(inferredRole === 'student'
              ? {
                  rollNo: 'CS101',
                  course: 'B.Tech Computer Science',
                  semester: '8th Semester',
                  departmentName: 'Computer Science & Engineering',
                  designation: 'Undergraduate Student',
                }
              : {
                  staffId: `FAC-${firebaseUser.uid.slice(0, 4).toUpperCase()}`,
                  departmentName: getDepartmentLabel(inferredRole),
                  designation: `${getDepartmentLabel(inferredRole)} Officer`,
                }),
          });
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
        showToast('Could not fetch your user profile from Firestore.', 'error');
      } finally {
        setAuthChecking(false);
      }
    });

    return () => unsubscribe();
  }, [showToast]);

  const handleLoginSuccess = (user: User) => {
    if (!isFirebaseConfigured) {
      writeDemoUser(user);
    }
    setAdminPinUnlocked(isAdminSessionUnlocked());
    setCurrentUser(user);
  };

  // Automatically prompt PIN verification if an admin session is active without PIN unlock
  useEffect(() => {
    if (currentUser && currentUser.role !== 'student' && !adminPinUnlocked) {
      setShowSessionGateModal(true);
    } else {
      setShowSessionGateModal(false);
    }
  }, [currentUser, adminPinUnlocked]);

  const executeSwitchRole = async (targetRole: UserRole) => {
    const targetAccount = DEMO_ACCOUNTS.find((acc) => acc.role === targetRole);
    if (!targetAccount) return;

    setSwitchingRole(true);
    try {
      const profile = await authenticateDemoAccount(targetAccount);
      if (!isFirebaseConfigured) {
        writeDemoUser(profile);
      }
      setCurrentUser(profile);
      showToast(
        `Switched role to ${profile.name} (${targetAccount.badgeText}).`,
        'success'
      );
    } catch (error) {
      showToast(formatAuthError(error), 'error');
    } finally {
      setSwitchingRole(false);
    }
  };

  /** 1-click role switch from the top command navbar (requires PIN for non-student roles). */
  const handleQuickSwitchRole = async (targetRole: UserRole) => {
    setShowRoleMenu(false);
    if (targetRole !== 'student' && !isAdminSessionUnlocked()) {
      setPendingSwitchRole(targetRole);
      return;
    }
    await executeSwitchRole(targetRole);
  };

  const handleLogout = async () => {
    try {
      clearAdminSession();
      setAdminPinUnlocked(false);
      setPendingSwitchRole(null);
      setShowSessionGateModal(false);

      if (isFirebaseConfigured && auth) {
        await signOut(auth);
      } else {
        writeDemoUser(null);
      }
      setCurrentUser(null);
      setShowRoleMenu(false);
      showToast('Signed out & locked admin session.', 'info');
    } catch (error) {
      console.error('Error signing out:', error);
      showToast('Failed to sign out. Please try again.', 'error');
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading University ERP &amp; Clearance Suite...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {!currentUser ? (
        <LoginView
          onLoginSuccess={handleLoginSuccess}
          onShowToast={showToast}
        />
      ) : (
        <>
          {/* Frosted-Glass Sticky Command Navbar */}
          <header className="no-print sticky top-0 z-30 backdrop-blur-md bg-white/85 border-b border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
              {/* Brand + Live Pulsing Sync Pill */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-slate-950 text-white flex items-center justify-center shadow-sm ring-1 ring-slate-900/10 shrink-0">
                  <GraduationCap className="h-5 w-5 text-indigo-300" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-sm sm:text-base font-bold text-slate-950 truncate">
                      University ERP Clearance
                    </h1>
                    <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50/90 text-emerald-700 border border-emerald-200/90 shrink-0">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]" />
                      </span>
                      Live Cloud Sync
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {isFirebaseConfigured
                      ? 'Firebase Auth & Cloud Firestore'
                      : 'Local Demo Sandbox Mode'}
                  </p>
                </div>
              </div>

              {/* Right Command Controls */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Active Role Badge */}
                <div className="hidden lg:flex flex-col items-end mr-1">
                  <span className="text-xs font-bold text-slate-900">
                    {currentUser.name}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                    {currentUser.role === 'student'
                      ? `Student · ${currentUser.rollNo || 'CS101'}`
                      : getDepartmentLabel(currentUser.role)}
                  </span>
                </div>

                {/* My Official Profile Pill */}
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 hover:bg-slate-50 hover:border-slate-300 text-slate-700 text-xs font-semibold px-3 py-2 shadow-2xs transition-all duration-200"
                >
                  <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
                  <span className="hidden sm:inline">My Official Profile</span>
                </button>

                {/* Quick Switch Role Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    disabled={switchingRole}
                    onClick={() => setShowRoleMenu((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-2 shadow-sm transition-all duration-200 disabled:opacity-60"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {switchingRole ? 'Switching...' : 'Quick Switch Role'}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>

                  {showRoleMenu && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setShowRoleMenu(false)}
                      />
                      <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl z-40 py-2 overflow-hidden">
                        <div className="px-3.5 py-2 border-b border-slate-100">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Live Demo Role Switcher
                          </p>
                        </div>
                        <div className="max-h-80 overflow-y-auto py-1">
                          {DEMO_ACCOUNTS.map((acc) => {
                            const isCurrent = currentUser.role === acc.role;
                            return (
                              <button
                                key={acc.uid}
                                type="button"
                                onClick={() => handleQuickSwitchRole(acc.role)}
                                className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                                  isCurrent
                                    ? 'bg-indigo-50 text-indigo-900 font-bold'
                                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                                }`}
                              >
                                <span className="truncate">{acc.buttonLabel}</span>
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                    isCurrent
                                      ? 'bg-indigo-600 text-white'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  {acc.role !== 'student' && !adminPinUnlocked && (
                                    <Lock className="h-2.5 w-2.5" />
                                  )}
                                  {isCurrent ? 'Active' : acc.badgeText}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Logout Button */}
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Dashboard Content with Strict Role-Based Route Guard */}
          <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7">
            {currentUser.role === 'student' ? (
              <StudentDashboard user={currentUser} onShowToast={showToast} />
            ) : adminPinUnlocked ? (
              <AdminDashboard user={currentUser} onShowToast={showToast} />
            ) : (
              <div className="erp-card rounded-2xl p-8 sm:p-10 text-center max-w-lg mx-auto space-y-4">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
                  <Lock className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Admin Security Verification Required
                  </h2>
                  <p className="text-sm text-slate-600">
                    Access to <strong>{getDepartmentLabel(currentUser.role)}</strong>{' '}
                    and administrative tools is locked until you verify the 4-digit Admin Security PIN.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSessionGateModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 shadow-sm"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Enter Admin PIN
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-4 py-2.5"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </main>

          {/* Persistent Security & Audit Status Footer */}
          <footer className="no-print border-t border-slate-200 bg-white py-3.5 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                University ERP &amp; Student Clearance Suite · Real-Time Workflow Portal
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Security: RLS &amp; Audit Active
              </span>
            </div>
          </footer>
        </>
      )}

      {/* Read-Only Official Profile Modal */}
      {showProfileModal && currentUser && (
        <OfficialProfileModal
          user={currentUser}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {/* Security PIN Modal for Quick Switch Role or Unverified Admin Sessions */}
      {(pendingSwitchRole || showSessionGateModal) && (
        <AdminPinModal
          targetRoleLabel={
            pendingSwitchRole
              ? getDepartmentLabel(pendingSwitchRole)
              : getDepartmentLabel(currentUser?.role || 'hod')
          }
          targetAccountName={
            pendingSwitchRole
              ? DEMO_ACCOUNTS.find((a) => a.role === pendingSwitchRole)?.name
              : currentUser?.name
          }
          verifying={switchingRole}
          onVerified={async () => {
            setAdminPinUnlocked(true);
            setShowSessionGateModal(false);
            if (pendingSwitchRole) {
              const target = pendingSwitchRole;
              setPendingSwitchRole(null);
              await executeSwitchRole(target);
            } else {
              showToast('Admin security session unlocked.', 'success');
            }
          }}
          onCancel={() => {
            setPendingSwitchRole(null);
            setShowSessionGateModal(false);
          }}
        />
      )}

      {/* Toast / Alert Message */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-sm w-full px-4 sm:px-0">
          <div
            className={`rounded-xl border shadow-lg px-4 py-3 flex items-start gap-3 text-sm ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-slate-900 border-slate-800 text-white'
            }`}
          >
            {toast.type === 'success' && (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
            )}
            {toast.type === 'error' && (
              <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
            )}
            {toast.type === 'info' && (
              <Info className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
            )}
            <p className="flex-1 text-xs sm:text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
