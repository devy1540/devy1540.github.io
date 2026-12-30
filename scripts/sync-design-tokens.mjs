import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

const repo = "devy1540/devy1540.github.io"
const source = "devy1540/devy1540"
const token = "src/circular-geometric/core.css"
const lock = "src/circular-geometric/snapshot.json"
const title = "style(design-system): Circular Geometric 공통 토큰 동기화"
const marker = /^<!-- circular-geometric-token-sync:([a-f0-9]{40}) -->/
const hash = data => createHash("sha256").update(data).digest("hex")

export function tokenFiles(current, manifest, css) {
  assert.equal(manifest.repository, source)
  assert.equal(manifest.sha256["core.css"], hash(current), "Unexpected local token edits")
  if (current === css) return null
  const next = structuredClone(manifest)
  next.sha256["core.css"] = hash(css)
  return { [token]: css, [lock]: JSON.stringify(next, null, 2) + "\n" }
}

function api(path, method = "GET", body) {
  const args = ["api", "--method", method, "repos/" + path]
  if (body) args.push("--input", "-")
  const data = execFileSync("gh", args, { encoding: "utf8", input: JSON.stringify(body) })
  return data && JSON.parse(data)
}

function managed(pr) {
  return pr.head.repo?.full_name === repo && pr.base.ref === "main" &&
    /^automation\/cg-[a-f0-9]{24}$/.test(pr.head.ref) && pr.user.login === "devy1540" &&
    marker.test(pr.body) && !pr.draft
}

function passed(run, pr) {
  return run?.event === "pull_request" && run.path === ".github/workflows/ci.yml" &&
    run.head_repository?.full_name === repo && run.head_branch === pr.head.ref &&
    run.head_sha === pr.head.sha && run.conclusion === "success" && run.status === "completed"
}

function upstream(api) {
  const [revision] = api(source + "/commits?sha=main&path=assets/design-system/core.css&per_page=1")
  assert.match(revision.sha, /^[a-f0-9]{40}$/)
  const file = api(source + "/contents/assets/design-system/core.css?ref=" + revision.sha)
  assert(file.type === "file" && file.encoding === "base64" && file.size > 0 && file.size <= 65536)
  return { css: Buffer.from(file.content, "base64").toString("utf8"), revision: revision.sha }
}

function branchFor(base, revision) {
  return "automation/cg-" + hash(base + ":" + revision).slice(0, 24)
}

export function reconcile(api, base, current, manifest) {
  const { css, revision } = upstream(api)
  const changes = tokenFiles(current, manifest, css)
  const open = api(repo + "/pulls?state=open&base=main&per_page=100").filter(managed)
  // Each immutable branch represents exactly one base revision and one token version.
  const branch = branchFor(base, revision)
  if (api(repo + "/git/ref/heads/main").object.sha !== base) return
  for (const old of open.filter(pr => !changes || pr.head.ref !== branch)) {
    const commit = api(repo + "/git/commits/" + old.head.sha)
    if (commit.message === title && commit.parents.length === 1 &&
        old.head.ref === branchFor(commit.parents[0].sha, marker.exec(old.body)[1])) {
      api(repo + "/pulls/" + old.number, "PATCH", { state: "closed" })
      console.log("Superseded PR", old.number)
    }
  }
  if (!changes) return console.log("Already synced")
  const [pr] = api(repo + "/pulls?state=all&base=main&head=devy1540:" + branch)
  if (pr && pr.state !== "open") return console.log("Respect closed PR", pr.number)
  const baseTree = api(repo + "/git/commits/" + base).tree.sha
  const tree = api(repo + "/git/trees", "POST", {
    base_tree: baseTree,
    tree: Object.entries(changes).map(([path, content]) => ({ path, mode: "100644", type: "blob", content })),
  })
  if (!pr) {
    const refs = api(repo + "/git/matching-refs/heads/" + branch)
    if (!refs.length) {
      const commit = api(repo + "/git/commits", "POST", { message: title, tree: tree.sha, parents: [base] })
      api(repo + "/git/refs", "POST", { ref: "refs/heads/" + branch, sha: commit.sha })
    } else {
      const existing = api(repo + "/git/commits/" + refs[0].object.sha)
      assert(refs[0].ref === "refs/heads/" + branch && existing.tree.sha === tree.sha &&
        existing.parents.length === 1 && existing.parents[0].sha === base && existing.message === title)
    }
    const created = api(repo + "/pulls", "POST", {
      head: branch, base: "main", title,
      body: ["<!-- circular-geometric-token-sync:" + revision + " -->", "", "## 목적", "Circular Geometric의 공통 디자인 토큰을 블로그에 반영합니다.",
        "", "## 내용(의도 포함)", "공통 core.css와 해당 파일의 스냅샷 해시만 갱신합니다.",
        "[공통 원본](https://github.com/" + source + "/blob/" + revision + "/assets/design-system/core.css)",
        "", "## 성공기준", "최신 커밋의 CI 통과 후 원본과 변경 범위를 다시 확인하고 병합합니다. 병합 후 Pages가 자동 배포됩니다."].join("\n"),
    })
    return console.log("Opened", created.html_url)
  }
  assert(managed(pr) && pr.head.ref === branch, "Unexpected PR ownership or draft")
  const commit = api(repo + "/git/commits/" + pr.head.sha)
  assert(commit.tree.sha === tree.sha && commit.parents.length === 1 && commit.parents[0].sha === base,
    "PR differs from the exact token-only update")
  const runs = api(repo + "/actions/workflows/ci.yml/runs?event=pull_request&head_sha=" + pr.head.sha + "&per_page=1")
  if (!passed(runs.workflow_runs[0], pr)) return console.log("Waiting for successful CI", pr.html_url)
  const fresh = api(repo + "/pulls/" + pr.number)
  if (!managed(fresh) || fresh.state !== "open" || fresh.base.sha !== base || fresh.head.ref !== branch ||
      fresh.head.sha !== pr.head.sha ||
      fresh.mergeable_state !== "clean" || upstream(api).revision !== revision) return console.log("Not ready", pr.html_url)
  const result = api(repo + "/pulls/" + pr.number + "/merge", "PUT", {
    merge_method: "squash", sha: pr.head.sha, commit_title: title + " (#" + pr.number + ")", commit_message: "",
  })
  assert(result.merged)
  console.log("Merged", pr.html_url, result.sha)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()
  reconcile(api, base, readFileSync(token, "utf8"), JSON.parse(readFileSync(lock, "utf8")))
}
