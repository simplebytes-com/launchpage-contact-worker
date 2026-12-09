import { fileURLToPath } from "node:url";
import { bindings, defineConfig } from "cf/config";

/**
 * This repository is public, so account-specific values are not committed.
 * Put them in a local `.env` file (gitignored), see `.env.example`:
 *   CLOUDFLARE_ACCOUNT_ID  - account that owns the Worker
 *   SUBMISSIONS_KV_ID      - KV namespace that stores form submissions
 *   CONTACT_DOMAIN         - optional custom domain, e.g. contact.yourdomain.com
 *   ALLOWED_ORIGINS        - optional comma-separated CORS origins
 */
try {
	process.loadEnvFile(fileURLToPath(new URL(".env", import.meta.url)));
} catch {
	// No .env file: values must come from the environment (for example in CI).
}

const kvId = process.env.SUBMISSIONS_KV_ID;
if (!kvId) {
	throw new Error("Set SUBMISSIONS_KV_ID (see .env.example) before running cf dev, build or deploy.");
}
const domain = process.env.CONTACT_DOMAIN;
const allowedOrigins = process.env.ALLOWED_ORIGINS;

export default defineConfig({
	worker: {
		name: "launchpage-contact",
		compatibilityDate: "2024-01-01",
		entrypoint: "src/index.js",
		...(domain ? { domains: [domain] } : {}),
		env: {
			ENVIRONMENT: bindings.text("production"),
			...(allowedOrigins ? { ALLOWED_ORIGINS: bindings.text(allowedOrigins) } : {}),
			SUBMISSIONS: bindings.kv({ id: kvId }),
		},
	},
});
