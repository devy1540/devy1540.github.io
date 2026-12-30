import { randomUUID } from "node:crypto"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { defineConfig } from "@playwright/test"

const baseURL = "http://127.0.0.1:5197"
const key = process.env.PW_WRITER_LOGIN ??= randomUUID()
const directory = mkdtempSync(join(tmpdir(), "devy-writer-test-"))
process.once("exit", () => rmSync(directory, { recursive: true, force: true }))

export default defineConfig({
  testDir: "./tests/writer",
  outputDir: "test-results/writer",
  timeout: 60_000,
  use: { baseURL },
  webServer: {
    command: "pnpm exec vite --mode writer --host 127.0.0.1 --port 5197 --strictPort",
    url: baseURL,
    env: { DEVY_WRITER_DIR: directory, DEVY_WRITER_KEY: key },
    reuseExistingServer: false,
  },
})
