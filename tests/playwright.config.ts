import { defineConfig } from "@playwright/test"

import { API_URL, WEB_URL } from "./support/config.ts"

const web = new URL(WEB_URL)

export default defineConfig({
  testMatch: "**/*.spec.ts",
  outputDir: "test-results",
  workers: 4,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    // Usa el Edge de Windows; no hace falta descargar otro navegador.
    channel: "msedge",
    locale: "es-VE",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Servidores propios en otros puertos: no tocan bacon, pnpm dev ni Supabase.
  webServer: [
    {
      name: "api",
      command: "node support/api-server.ts",
      url: `${API_URL}/health`,
      stdout: "pipe",
      reuseExistingServer: false,
    },
    {
      name: "web",
      // La versión compilada, la misma que recibiría un cliente.
      command:
        "pnpm exec vite build --outDir ../tests/.tmp/web --emptyOutDir --logLevel error && " +
        `pnpm exec vite preview --outDir ../tests/.tmp/web --host ${web.hostname} --port ${web.port} --strictPort`,
      cwd: "../frontend",
      env: { API_URL },
      url: WEB_URL,
      reuseExistingServer: false,
    },
  ],
})
