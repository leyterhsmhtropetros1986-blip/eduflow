/** E2E/CI test helpers — only active when NEXT_PUBLIC_EDUFLOW_E2E_BYPASS=true */
export const E2E_WORKSPACE_ID = "e2e00000-0000-4000-8000-000000000001";

export function isE2EBypass(): boolean {
  return process.env.NEXT_PUBLIC_EDUFLOW_E2E_BYPASS === "true";
}
