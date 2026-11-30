import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
	plugins: [react()],
	resolve: {
		alias: {
			"@styles": fileURLToPath(new URL("./src", import.meta.url)),
		},
	},
	css: {
		modules: {
			generateScopedName: "[name]__[local]__[hash:base64:5]",
		},
	},
	server: {
		proxy: {
			"/api": "http://localhost:3000",
			"/icons": "http://localhost:3000",
		},
	},
});
