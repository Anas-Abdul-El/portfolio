import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Used in index.html for canonical and social links. No trailing slash.
process.env.VITE_SITE_URL ??= "https://anas-abdul-el.vercel.app";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
