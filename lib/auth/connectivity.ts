import { createClient } from "../../utils/supabase/client";
import { isE2EBypass } from "../test/e2e";

export type AuthConnectivity = {
  configured: boolean;
  reachable: boolean;
  message: string;
  projectUrl?: string;
  hint?: string;
};

export function getSupabaseProjectUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || "";
}

export function maskProjectUrl(url: string): string {
  try {
    const host = new URL(url).hostname;
    const ref = host.replace(".supabase.co", "");
    if (ref.length <= 8) return host;
    return `${ref.slice(0, 4)}…${ref.slice(-4)}.supabase.co`;
  } catch {
    return url;
  }
}

export function isAuthConfigured(): boolean {
  const url = getSupabaseProjectUrl();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return Boolean(
    url &&
      key &&
      !url.includes("your-project") &&
      key !== "your-anon-key" &&
      key !== "test-anon-key"
  );
}

const SETUP_HINT =
  "Δημιούργησε project στο supabase.com → τρέξε migrations 001+002 → βάλε URL+key στο Vercel → Redeploy.";

/** Probe Supabase auth endpoint — distinguishes missing env, DNS, and live project */
export async function checkAuthConnectivity(): Promise<AuthConnectivity> {
  if (isE2EBypass()) {
    return {
      configured: true,
      reachable: true,
      message: "E2E bypass — Supabase check skipped",
    };
  }

  const projectUrl = getSupabaseProjectUrl();

  if (!isAuthConfigured()) {
    return {
      configured: false,
      reachable: false,
      message: "Δεν έχουν οριστεί Supabase env vars (URL + anon/publishable key).",
      hint: SETUP_HINT,
    };
  }

  try {
    const healthUrl = `${projectUrl.replace(/\/$/, "")}/auth/v1/health`;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const res = await fetch(healthUrl, {
      headers: { apikey: key },
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        configured: true,
        reachable: false,
        projectUrl: maskProjectUrl(projectUrl),
        message: `Το Supabase project απάντησε με σφάλμα (${res.status}). Έλεγξε το API key.`,
        hint: "Supabase Dashboard → Settings → API → Publishable ή anon key.",
      };
    }

    const supabase = createClient();
    const { error } = await supabase.auth.getSession();
    if (error && /fetch|network|failed/i.test(error.message)) {
      return {
        configured: true,
        reachable: false,
        projectUrl: maskProjectUrl(projectUrl),
        message: "Το Supabase project δεν είναι προσβάσιμο από τον browser.",
        hint: SETUP_HINT,
      };
    }

    return {
      configured: true,
      reachable: true,
      projectUrl: maskProjectUrl(projectUrl),
      message: "Supabase σύνδεση OK",
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    const dnsFailure = /failed to fetch|network|enotfound|getaddrinfo/i.test(msg);

    return {
      configured: true,
      reachable: false,
      projectUrl: maskProjectUrl(projectUrl),
      message: dnsFailure
        ? `Το Supabase URL δεν υπάρχει ή είναι λάθος (${maskProjectUrl(projectUrl)}).`
        : "Αποτυχία σύνδεσης με Supabase.",
      hint: dnsFailure
        ? "Το project ref στο URL είναι λάθος ή το project διαγράφηκε. Δημιούργησε νέο project και ενημέρωσε το Vercel."
        : SETUP_HINT,
    };
  }
}
