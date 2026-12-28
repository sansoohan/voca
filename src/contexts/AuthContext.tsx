// contexts/AuthContext.tsx
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '~/constants/firebase';
import { ensureDefaultWordbook } from '~/utils/storage';

type AuthContextValue = {
  user: User | null;
  currentUserUid: string | null;
  initializing: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  // 같은 uid에 대해 기본 단어장 여러 번 만들지 않도록
  const ensuredSetRef = useRef<Set<string>>(new Set());

  const currentUserUid = user?.uid ?? null;

  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async fbUser => {
      // 가입 직후에는 기본 파일이 준비된 뒤에만 단어장으로 이동한다.
      if (fbUser && !ensuredSetRef.current.has(fbUser.uid)) {
        setInitializing(true);
        try {
          await ensureDefaultWordbook(fbUser.uid);
          ensuredSetRef.current.add(fbUser.uid);
        } catch (e) {
          console.error('ensureDefaultWordbook failed', e);
        }
      }

      if (!active || auth.currentUser?.uid !== fbUser?.uid) return;
      setUser(fbUser);
      setInitializing(false);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const value: AuthContextValue = {
    user,
    currentUserUid,
    initializing,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within <AuthProvider>');
  }
  return ctx;
}
