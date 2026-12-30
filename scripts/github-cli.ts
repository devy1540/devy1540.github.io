import { execFile } from "node:child_process"
import { ownerId, repository } from "../worker/github.ts"
import { WriterError } from "./writer-data.ts"

// gh가 OS 자격 증명을 관리한다. 브라우저에서 API 경로나 명령을 받지 않는다.
export function githubCli<T>(path: string, body?: object, nullableStatus?: number): Promise<T> {
  const endpoint = path === "/graphql" || path === "/user" ? path : `/repos/${repository}${path}`
  const args = ["api", "--hostname", "github.com", "--include", endpoint]
  if (body) args.push("--method", "POST", "--input", "-")
  return new Promise((resolve, reject) => {
    const proc = execFile("gh", args, { timeout: 30000, maxBuffer: 8_000_000 }, (err, stdout) => {
      const status = Number(stdout.match(/^HTTP\/\S+ (\d+)/)?.[1])
      if (status === nullableStatus) return resolve(null as T)
      if (err || status < 200 || status >= 300) {
        return reject(new WriterError(502, "이 Mac의 GitHub CLI 로그인과 저장소 권한을 확인해 주세요."))
      }
      try {
        resolve(JSON.parse(stdout.slice(stdout.search(/\r?\n\r?\n/)).trim()))
      } catch {
        reject(new WriterError(502, "GitHub 응답을 읽을 수 없습니다."))
      }
    })
    proc.stdin?.on("error", () => reject(new WriterError(502, "GitHub CLI 요청을 전달하지 못했습니다.")))
    proc.stdin?.end(body ? JSON.stringify(body) : undefined)
  })
}

export async function checkCliOwner() {
  const user = await githubCli<{ id: number }>("/user")
  if (user.id !== ownerId) throw new WriterError(403, "GitHub CLI에 블로그 소유자 계정으로 로그인하세요.")
}
