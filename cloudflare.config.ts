import { bindings, defineConfig } from "cf/config";

/**
 * Wrangler environments are selected through ctx.mode and the cf --mode flag.
 * @see https://developers.cloudflare.com/workers/wrangler/environments/
 */

/**
 * This migration needs manual work. Resolve every TODO in this file, then remove the error below.
 */
export default defineConfig((ctx) => {
	switch (ctx.mode) {
		case "production": {
			return {
				accountId: "",
				worker: {
					name: "launchpage-contact-production",
					compatibilityDate: "2024-01-01",
					entrypoint: "src/index.js",
					env: {
						ENVIRONMENT: bindings.text("production"),
					},
				},
			};
		}
		case "development": {
			return {
				accountId: "",
				worker: {
					name: "launchpage-contact-development",
					compatibilityDate: "2024-01-01",
					entrypoint: "src/index.js",
					env: {
						ENVIRONMENT: bindings.text("development"),
					},
				},
			};
		}
		default: {
			return {
				accountId: "",
				worker: {
					name: "launchpage-contact",
					compatibilityDate: "2024-01-01",
					entrypoint: "src/index.js",
					env: {
						ENVIRONMENT: bindings.text("production"),
						ALLOWED_ORIGINS: bindings.text("https://yourdomain.com,http://localhost:3000"),
						SUBMISSIONS: bindings.kv({
							id: "",
						}),
					},
				},
			};
		}
	}
});
