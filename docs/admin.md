# 어드민(관리자) 기능 셋업 가이드

## 로컬에서 글쓰기

1. 저장소에서 `pnpm dev:writer`를 실행합니다. 로컬 글쓰기 서버는 `127.0.0.1:5178`에서만 실행됩니다.
2. `cat ~/.local/share/devy-writer/login.txt`로 이 컴퓨터에 저장된 일회용 주소를 확인하고 브라우저에서 엽니다. 주소를 공유하지 마세요. 사용할 때마다 새 주소로 바뀌고 서버 재시작 시 기존 세션이 만료됩니다.
3. 제목과 본문을 입력합니다. 일반 본문에서 Enter 한 번은 줄바꿈, 두 번은 새 문단입니다. 자동 저장되며 ⌘S 또는 Ctrl+S로 즉시 저장할 수 있습니다. 표와 HTML 등 일반 편집에서 변환될 수 있는 글은 마크다운 원문으로 편집합니다.
4. **미리보기**에서 결과를 확인합니다. **로컬 발행**에서 주소와 요약을 정하면 로컬 글 목록과 상세 화면에서 확인할 수 있습니다. **관리자** 메뉴에서 초안을 다시 열 수 있습니다.

초안은 `~/.local/share/devy-writer/drafts/`에 JSON으로, 로컬 발행본은 같은 상위 폴더의 `posts/`에 Markdown으로 저장됩니다. 창을 닫거나 서버를 꺼도 남습니다. 이 파일들은 GitHub에 전송되지 않습니다.

`pnpm test:writer`는 별도의 임시 폴더에서 글쓰기와 접근 제한을 확인합니다. 일반 `pnpm dev`와 프로덕션 빌드에는 로컬 글쓰기 서버가 없습니다.

## 이 Mac의 GitHub 계정으로 실제 발행하기

1. `gh auth status`로 현재 GitHub 계정이 블로그 소유자인지 확인합니다. 필요한 경우 `gh auth login`으로 로그인합니다.
2. `pnpm dev:github`를 실행합니다. 이 모드는 127.0.0.1의 5179 포트를 사용합니다.
3. `~/.local/share/devy-github-writer/login.txt`에 표시된 일회용 주소를 엽니다. 이 주소는 공유하지 마세요. 이 서버는 GitHub CLI로 현재 사용자의 고유 ID를 확인하며, 초안은 같은 폴더의 `drafts/`에 저장합니다.
4. **GitHub 발행**을 누르고 글 주소와 요약을 확인합니다. **GitHub에 공개**를 누르면 본문과 글 정보가 공개 저장소에 올라갑니다. 게시할 의도가 있는 글에만 사용하세요.

## 운영 사이트에 로그인하기

`https://dev.devy.dev/admin/`에서 **GitHub로 로그인**을 선택합니다. 소유자 고유 ID가 일치해야 글을 쓸 수 있습니다. 새 글은 `/admin/write/`에서 작성하고, **관리자** 메뉴에서 저장한 초안과 발행 요청을 확인합니다. 브라우저에는 GitHub 액세스 토큰을 전달하지 않습니다.

로컬 테스트와 Mac의 GitHub 발행 모드, 운영 서버는 초안을 따로 저장합니다. 로컬 초안은 자동으로 업로드되지 않습니다.

## 공개 및 수정

- 발행을 확인하면 공개 브랜치와 PR이 생성됩니다. 공개된 내용은 병합 전에 이미 GitHub에서 볼 수 있습니다. 초안에 비밀이나 개인정보를 포함하지 마세요.
- 대상은 `devy1540/devy1540.github.io`의 `content/posts/ko/<slug>.md` 한 파일입니다. 같은 주소의 다른 글을 덮어쓰지 않습니다.
- 필수 검사를 통과하면 자동 병합되어 Pages 배포가 시작됩니다. 자동 병합을 설정하지 못했다면 화면에 표시된 PR에서 검사 결과를 확인하고 직접 병합합니다. PR 생성과 배포 완료는 별개입니다.
- 편집기로 발행한 글은 해당 초안을 다시 열어 수정합니다. 이전 PR이 열려 있다면 먼저 병합 결과를 확인합니다. 저장소에서 파일을 직접 변경한 경우 수정본으로 덮어쓰지 않습니다.
- 로그인이 만료되면 기존 탭을 유지한 채 새 탭에서 로그인하고 저장을 다시 시도합니다.

## 로그인 서버 운영

GitHub Pages와 인증 서버는 별도로 배포합니다. Pages에 서버 시크릿을 넣지 않습니다.

1. 블로그 저장소에만 설치된 GitHub App에 `https://dev.devy.dev/__writer/callback`을 정확히 일치하는 콜백으로 추가합니다. Contents와 Pull requests의 읽기 및 쓰기 권한이 필요합니다.
2. 비공개 Cloudflare D1 데이터베이스에 `worker/schema.sql`을 적용하고 Worker에 `DB`로 연결합니다. GitHub App의 클라이언트 시크릿은 Worker의 암호화된 시크릿 `GITHUB_CLIENT_SECRET`에만 설정합니다.
3. `pnpm exec esbuild worker/index.ts --bundle --format=esm --platform=browser --outfile=dist-worker/index.js`로 빌드합니다. 모듈 형식 Worker를 배포하고 프록시된 호스트의 `dev.devy.dev/__writer/*` 경로만 연결합니다. 해당 경로에는 응답 캐시를 사용하지 않습니다.
4. 로그인하지 않은 브라우저에서 `/__writer/session`의 authenticated 값이 false이고 `/__writer/drafts`가 401인지 확인합니다. 소유자로 로그인해 초안을 저장하고 새로고침한 뒤 복원되는지 확인합니다.
5. `pnpm test:owner`는 외부 요청을 대체해 OAuth, 권한, 초안 버전, GitHub 충돌 처리와 자동 병합을 검사합니다. `pnpm test:browser`도 실제 발행 요청을 전송하지 않습니다.
