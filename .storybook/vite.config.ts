import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"

// 블로그의 글·이미지 수집 플러그인과 운영 환경 설정은 미리보기에서 제외한다.
export default defineConfig({
  publicDir: false,
  envDir: false,
  define: { "import.meta.env.VITE_GA_API_URL": "undefined" },
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
})
