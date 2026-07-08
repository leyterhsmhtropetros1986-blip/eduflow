#!/usr/bin/env node
/**
 * Pre-deploy verification — run locally or in CI before production deploy.
 * Usage: node scripts/verify-production.mjs
 */

const required = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
const forbiddenInProd = ["NEXT_PUBLIC_EDUFLOW_E2E_BYPASS"];

let failed = false;

console.log("EduFlow production pre-flight\n");

for (const key of required) {
  const val = process.env[key];
  if (!val || val.includes("your-project") || val === "your-anon-key" || val === "test-anon-key") {
    console.error(`✗ ${key} is missing or still a placeholder`);
    failed = true;
  } else {
    console.log(`✓ ${key} set`);
  }
}

for (const key of forbiddenInProd) {
  if (process.env[key] === "true") {
    console.error(`✗ ${key}=true must NOT be set in production`);
    failed = true;
  } else {
    console.log(`✓ ${key} not enabled`);
  }
}

if (process.env.CI !== "true") {
  console.log("\nTip: run `npm run build` and `npm test` before deploying.");
}

if (failed) {
  console.error("\nPre-flight FAILED — fix env vars before deploy.");
  process.exit(1);
}

console.log("\nPre-flight OK — ready for Vercel deploy.");
