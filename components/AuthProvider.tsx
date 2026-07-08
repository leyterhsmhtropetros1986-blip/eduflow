"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getSession,
  onAuthStateChange,
  signOut as authSignOut,
  type AuthSession,
  type AuthUser,
} from "../lib/auth/auth";
import {
  resolveActiveWorkspace,
  type WorkspaceInfo,
} from "../lib/auth/workspace-auth";
import { setActiveWorkspaceId } from "../lib/data/workspace";
import { E2E_WORKSPACE_ID, isE2EBypass } from "../lib/test/e2e";

const UNAUTHED_PATHS = ["/login", "/signup", "/portal"];
const ONBOARDING_PATH = "/onboarding";

type AuthContextValue = {
  user: AuthUser | null;
  session: AuthSession | null;
  workspace: WorkspaceInfo | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceInfo | null>(null);
  const [loading, setLoading] = useState(true);

  const isUnauthedPath = UNAUTHED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const isOnboarding = pathname === ONBOARDING_PATH || pathname.startsWith(`${ONBOARDING_PATH}/`);

  const loadWorkspace = useCallback(async () => {
    const ws = await resolveActiveWorkspace();
    setWorkspace(ws);
    setActiveWorkspaceId(ws?.id ?? null);
    return ws;
  }, []);

  const refreshWorkspace = useCallback(async () => {
    await loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (isE2EBypass()) {
      setActiveWorkspaceId(E2E_WORKSPACE_ID);
      setWorkspace({
        id: E2E_WORKSPACE_ID,
        name: "E2E Test Workspace",
        role: "owner",
      });
      setUser({ id: "e2e-user", email: "e2e@test.local" } as AuthUser);
      setSession({ user: { id: "e2e-user", email: "e2e@test.local" } } as AuthSession);
      setLoading(false);
      return;
    }

    let mounted = true;

    (async () => {
      const existing = await getSession();
      if (!mounted) return;
      setSession(existing);
      setUser(existing?.user ?? null);
      if (existing?.user) {
        try {
          await loadWorkspace();
        } catch (err) {
          console.error("[EduFlow] Workspace load failed", err);
        }
      }
      setLoading(false);
    })();

    const unsub = onAuthStateChange(async (nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        try {
          await loadWorkspace();
        } catch (err) {
          console.error("[EduFlow] Workspace load failed", err);
        }
      } else {
        setWorkspace(null);
        setActiveWorkspaceId(null);
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [loadWorkspace]);

  useEffect(() => {
    if (isE2EBypass()) return;
    if (loading) return;
    if (!session && !isUnauthedPath) {
      router.replace("/login");
      return;
    }
    if (!session && isOnboarding) {
      router.replace("/login");
      return;
    }
    if (session && !workspace && !isOnboarding && !isUnauthedPath) {
      router.replace(ONBOARDING_PATH);
      return;
    }
    if (session && workspace && (pathname === "/login" || pathname === "/signup" || isOnboarding)) {
      router.replace("/");
    }
  }, [loading, session, workspace, isUnauthedPath, isOnboarding, pathname, router]);

  const signOut = useCallback(async () => {
    await authSignOut();
    setActiveWorkspaceId(null);
    setWorkspace(null);
    router.replace("/login");
  }, [router]);

  const value = useMemo(
    () => ({
      user,
      session,
      workspace,
      loading,
      signOut,
      refreshWorkspace,
    }),
    [user, session, workspace, loading, signOut, refreshWorkspace]
  );

  if (!isE2EBypass() && loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0e14] text-white">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-indigo-300">Έλεγχος σύνδεσης...</p>
        </div>
      </div>
    );
  }

  if (!isE2EBypass() && !session && !isUnauthedPath) {
    return null;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
