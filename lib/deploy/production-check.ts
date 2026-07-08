import { createClient } from "../../utils/supabase/client";
import { getSyncStatus } from "../data/cloud-sync";
import { getWorkspaceId, hasWorkspace } from "../data/workspace";

export type ProductionCheck = {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
};

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project") &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== "your-anon-key"
  );
}

export function isE2EBypassEnabled(): boolean {
  return process.env.NEXT_PUBLIC_EDUFLOW_E2E_BYPASS === "true";
}

export async function checkSupabaseTables(): Promise<ProductionCheck> {
  if (!isSupabaseConfigured()) {
    return {
      id: "supabase-tables",
      label: "Supabase schema",
      ok: false,
      detail: "Λείπουν NEXT_PUBLIC_SUPABASE_URL / ANON_KEY",
    };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase.from("workspaces").select("id").limit(1);
    if (error) {
      return {
        id: "supabase-tables",
        label: "Supabase schema",
        ok: false,
        detail: error.message.includes("does not exist")
          ? "Τρέξε τα migrations 001 + 002 στο Supabase SQL Editor"
          : error.message,
      };
    }
    return {
      id: "supabase-tables",
      label: "Supabase schema",
      ok: true,
      detail: "Πίνακες workspaces / eduflow_data OK",
    };
  } catch (e) {
    return {
      id: "supabase-tables",
      label: "Supabase schema",
      ok: false,
      detail: e instanceof Error ? e.message : "Σφάλμα σύνδεσης",
    };
  }
}

export function getLocalProductionChecks(): ProductionCheck[] {
  const checks: ProductionCheck[] = [
    {
      id: "supabase-env",
      label: "Supabase env",
      ok: isSupabaseConfigured(),
      detail: isSupabaseConfigured()
        ? "URL + anon key ρυθμισμένα"
        : "Όρισε NEXT_PUBLIC_SUPABASE_URL και NEXT_PUBLIC_SUPABASE_ANON_KEY",
    },
    {
      id: "e2e-bypass",
      label: "E2E bypass",
      ok: !isE2EBypassEnabled(),
      detail: isE2EBypassEnabled()
        ? "⚠ NEXT_PUBLIC_EDUFLOW_E2E_BYPASS=true — απενεργοποίησε σε production"
        : "Απενεργοποιημένο (OK για production)",
    },
    {
      id: "workspace",
      label: "Workspace",
      ok: hasWorkspace(),
      detail: hasWorkspace()
        ? `Workspace ID: ${getWorkspaceId()}`
        : "Σύνδεση + onboarding απαιτούνται για cloud sync",
    },
    {
      id: "cloud-sync",
      label: "Cloud sync",
      ok: ["synced", "idle", "syncing"].includes(getSyncStatus()),
      detail: `Κατάσταση: ${getSyncStatus()}`,
    },
  ];

  return checks;
}

export async function runProductionChecks(): Promise<ProductionCheck[]> {
  const remote = await checkSupabaseTables();
  return [...getLocalProductionChecks(), remote];
}
