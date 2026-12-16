import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default (dummy) incremental cache: no R2/D1/DO bindings required.
// Add R2 later if ISR/on-demand revalidation is needed.
const config = {
  ...defineCloudflareConfig(),
  // Both the branch build and production need the complete Worker bundle.
  // Keep the inner Next.js build separate to avoid recursive builds.
  buildCommand: "npm run build:next",
};

export default config;
