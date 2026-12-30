# 어드민(관리자) 기능 셋업 가이드

## 로컬에서 글쓰기

1. 저장소에서 `pnpm dev:writer`를 실행합니다. 로컬 글쓰기 서버는 `127.0.0.1:5178`에서만 실행됩니다.
2. `cat ~/.local/share/devy-writer/login.txt`로 이 컴퓨터에 저장된 일회용 주소를 확인하고 브라우저에서 엽니다. 주소를 공유하지 마세요. 사용할 때마다 새 주소로 바뀌고 서버 재시작 시 기존 세션이 만료됩니다.
3. 제목과 본문을 입력합니다. 일반 본문에서 Enter 한 번은 줄바꿈, 두 번은 새 문단입니다. 자동 저장되며 ⌘S 또는 Ctrl+S로 즉시 저장할 수 있습니다. 표와 HTML 등 일반 편집에서 변환될 수 있는 글은 마크다운 원문으로 편집합니다.
4. **미리보기**에서 결과를 확인합니다. **로컬 발행**에서 주소와 요약을 정하면 로컬 글 목록과 상세 화면에서 확인할 수 있습니다. **관리자** 메뉴에서 초안을 다시 열 수 있습니다.

초안은 `~/.local/share/devy-writer/drafts/`에 JSON으로, 로컬 발행본은 같은 상위 폴더의 `posts/`에 Markdown으로 저장됩니다. 창을 닫거나 서버를 꺼도 남습니다. 이 파일들은 GitHub에 전송되지 않습니다.

`pnpm test:writer`는 별도의 임시 폴더에서 글쓰기와 접근 제한을 확인합니다. 일반 `pnpm dev`와 프로덕션 빌드에는 로컬 글쓰기 서버가 없습니다.

## GitHub 관리자 설정

GitHub OAuth로 로그인한 관리자가 블로그 페이지 안에서 글의 **초안(draft) ↔ 발행** 상태를 전환할 수 있는 기능입니다.

## 동작 구조

```
[블로그 SPA]                 [외부 토큰 교환 API]             [GitHub]
  /admin 에서 로그인 클릭 ───────────────────────────────────▶ OAuth authorize
  ◀──────────── redirect /admin/callback?code=… ──────────────
  code 전달 ──────────▶ client_secret으로 교환 ──▶ access_token
  ◀──────────────────── access_token ────────────
  GET /user → login === devy1540 확인 → 관리 UI 노출
  draft 토글 ─────────────────────────────────▶ Contents API 커밋
                                                   └▶ Actions 재빌드/재배포 (수 분)
```

> ⚠️ draft 글은 프로덕션 번들에 포함되지 않으므로, 관리 화면의 글 목록은 GitHub API로
> 직접 조회합니다. 토글은 `.md` frontmatter의 `draft` 값을 커밋하며, **즉시 반영이 아니라
> 재빌드 후** 사이트에 반영됩니다.

---

## 1. GitHub OAuth App 등록

1. https://github.com/settings/developers → **New OAuth App**
2. 입력:
   - **Application name**: `devy-blog-admin` (자유)
   - **Homepage URL**: `https://dev.devy.dev`
   - **Authorization callback URL**: `https://dev.devy.dev/admin/callback/`
     - 로컬 테스트도 하려면 **Add another callback URL**로 `http://localhost:5173/admin/callback/` 추가
3. 생성 후 **Client ID** 복사. **Generate a new client secret**으로 secret도 발급(한 번만 표시되니 보관).

> client_id는 공개되어도 되는 값입니다. client_secret은 절대 프론트/저장소에 두지 말고 토큰 교환 API에서만 관리하세요.

---

## 2. 외부 토큰 교환 API 준비

이 저장소는 OAuth 토큰 교환 서버를 포함하지 않습니다. 별도로 운영하는 HTTPS API가
`POST { "code": "..." }` 요청을 받아 GitHub OAuth App의 `client_secret`으로 토큰을 교환하고,
성공 시 `{ "access_token": "..." }`을 반환해야 합니다. API에서는 허용 Origin을
`https://dev.devy.dev`로 제한하고 `client_secret`을 서버 측 시크릿으로 관리하세요.

---

## 3. 환경변수 설정

`.env.production`에 채웁니다(둘 다 공개 가능 값이라 커밋해도 됩니다):

```dotenv
VITE_GITHUB_CLIENT_ID=Iv1.xxxxxxxxxxxx
VITE_OAUTH_PROXY_URL=https://<your-token-exchange-api>
```

비어 있으면 `/admin` 진입 시 "미설정" 안내가 표시됩니다(앱은 정상 빌드/동작).

---

## 4. 빌드 & 배포

```bash
pnpm build      # /admin, /admin/callback 정적 셸도 함께 프리렌더됨
git commit && git push   # main 푸시 → GitHub Actions 배포
```

---

## 5. 사용

1. `https://dev.devy.dev/admin` 접속 → **GitHub로 로그인**
2. 인증되면 글 목록이 뜨고, 각 글의 **초안으로 / 발행하기** 버튼으로 토글
3. 토글 시 frontmatter가 커밋되고, 재빌드 후 반영(목록 상단에 안내)
4. 로그인하면 사이드바에도 **관리자** 메뉴가 나타남

---

## 보안 메모

- 관리자 판정은 `src/lib/admin/config.ts`의 `ADMIN_LOGIN`(현재 `devy1540`)과 일치하는 GitHub 계정만 통과.
  UI 가드일 뿐 아니라, **토큰이 없으면 어떤 변경도 불가능**하므로 실질 권한은 토큰이 강제합니다.
- OAuth scope는 `public_repo`(공개 repo 쓰기)로 최소화.
- access_token은 `sessionStorage`에 저장 → 탭을 닫으면 사라집니다. (XSS 노출 리스크는 1인 관리자 기준 수용)
- client_secret은 외부 토큰 교환 API에만 존재해야 하며 저장소/번들에 포함하면 안 됩니다.

## 로컬 개발

```bash
# .env.development 에 client_id / 프록시 URL 채우고
pnpm dev
# OAuth App callback에 http://localhost:5173/admin/callback/ 가 등록되어 있어야 함
```
