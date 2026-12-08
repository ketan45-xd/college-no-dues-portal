import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';
import type { DemoAccount } from './demoData';
import type { User } from './types';

/**
 * Signs into (or auto-provisions) one of the 8 built-in demo accounts.
 * Works seamlessly in both Live Firebase mode and Local Demo Mode.
 */
export async function authenticateDemoAccount(
  demoAccount: DemoAccount
): Promise<User> {
  if (!isFirebaseConfigured || !auth || !db) {
    return demoAccount;
  }

  let uid: string;
  try {
    const cred = await signInWithEmailAndPassword(
      auth,
      demoAccount.email,
      demoAccount.password
    );
    uid = cred.user.uid;
  } catch (signInError) {
    const code = (signInError as { code?: string })?.code;
    if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
      const created = await createUserWithEmailAndPassword(
        auth,
        demoAccount.email,
        demoAccount.password
      );
      uid = created.user.uid;
    } else {
      throw signInError;
    }
  }

  const profile: User = {
    uid,
    name: demoAccount.name,
    email: demoAccount.email,
    role: demoAccount.role,
    ...(demoAccount.rollNo ? { rollNo: demoAccount.rollNo } : {}),
    ...(demoAccount.staffId ? { staffId: demoAccount.staffId } : {}),
    ...(demoAccount.departmentName
      ? { departmentName: demoAccount.departmentName }
      : {}),
    ...(demoAccount.designation ? { designation: demoAccount.designation } : {}),
    ...(demoAccount.course ? { course: demoAccount.course } : {}),
    ...(demoAccount.semester ? { semester: demoAccount.semester } : {}),
    ...(demoAccount.provisionedBy
      ? { provisionedBy: demoAccount.provisionedBy }
      : {}),
    verified: true,
  };

  await setDoc(doc(db, 'users', uid), profile, { merge: true });
  return profile;
}

/** Converts Firebase Auth error codes into clear user-facing messages. */
export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Try registering or use Quick Demo Access.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Enable Email/Password sign-in in Firebase Console -> Authentication -> Sign-in method.';
    default:
      return (error as Error)?.message || 'Authentication failed. Please try again.';
  }
}
