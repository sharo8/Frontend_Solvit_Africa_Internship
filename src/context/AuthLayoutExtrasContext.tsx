import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type AuthLayoutExtras = {
  loginEmail: string;
  setLoginEmail: (email: string) => void;
};

const Ctx = createContext<AuthLayoutExtras | null>(null);

export function AuthLayoutExtrasProvider({ children }: { children: ReactNode }) {
  const [loginEmail, setLoginEmail] = useState('');
  const value = useMemo(() => ({ loginEmail, setLoginEmail }), [loginEmail]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuthLayoutExtras() {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error('useAuthLayoutExtras must be used inside AuthLayoutExtrasProvider');
  }
  return v;
}

/** Optional: used when context is not wrapped (should not happen for auth pages). */
export function useAuthLayoutExtrasOptional(): AuthLayoutExtras | null {
  return useContext(Ctx);
}
