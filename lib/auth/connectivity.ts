import { createClient } from "../../utils/supabase/client";

export type AuthConnectivity = {
  configured: boolean;
  reachable: boolean;
  message: string;
};

export function isAuthConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return Boolean(
    url &&
      key &&
      !url.includes("your-project") &&
      key !== "your-anon-key" &&
      key !== "test-anon-key"
  );
}

/** Lightweight check — auth settings endpoint should respond when Supabase is live */
export async function checkAuthConnectivity(): Promise<AuthConnectivity> {
  if (!isAuthConfigured()) {
    return {
      configured: false,
      reachable: false,
      message: "Δεν έχουν οριστεί Supabase env vars (URL + anon/publishable key).",
    };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.getSession();
    if (error && /fetch|network|failed/i.test(error.message)) {
      return {
        configured: true,
        reachable: false,
        message: "Το Supabase project δεν είναι προσβάσιμο. Έλεγξε URL, key και ότι το project είναι ενεργό.",
      };
    }
    return {
      configured: true,
      reachable: true,
      message: "Supabase σύνδεση OK",
    };
  } catch {
    return {
      configured: true,
      reachable: false,
      message: "Αποτυχία σύνδεσης με Supabase. Έλεγξε env vars και migrations.",
    };
  }
}
