# Devy Design System 운영

[디자인 가이드](https://dev.devy.dev/design-system/)와 [Storybook](https://dev.devy.dev/storybook/)은 블로그와 같은 Pages 배포에 포함됩니다. [GitBook](https://devy-archive.gitbook.io/design-system)은 같은 저장소의 문서만 동기화합니다.

## 한 공간에서 두 Storybook 연결하기

| 구분 | 원본 저장소 | 예시 경로 |
| --- | --- | --- |
| Circular Geometric | `devy1540/devy1540` | `/devy1540/` |
| Products → Devy Blog | `devy1540/devy1540.github.io` | `/storybook/` |

통합 Storybook은 `refs.blog`로 제품 Storybook을 읽습니다. GitBook 문서는 각 예시를 소유하는 Storybook에 직접 연결합니다. 공통 예시의 ID는 `catalog.ts`에 등록합니다. 블로그 예시에는 기존 ID를 사용합니다. 통합 화면에서만 보이는 `blog_` 접두사는 문서에 넣지 않습니다.

### 첫 배포 순서

1. 프로필 저장소 Pages에서 GitHub Actions를 선택하고 공통 Storybook을 배포합니다. `https://dev.devy.dev/devy1540/index.json`의 공통 예시와 통합 목차에서 블로그 버튼을 확인합니다.
2. 블로그의 새 `gitbook/story.ts`를 포함해 아래 비공개 통합을 먼저 업데이트합니다. 기존 블로그 경로도 계속 지원합니다. GitBook의 기존 공간과 앱 설치를 유지합니다.
3. 블로그 PR을 병합하면 같은 Git Sync 공간에 새 목차가 반영됩니다. 기존 제품 경로는 `.gitbook.yaml`에 리디렉션을 둡니다. 공개 문서에서 공통 마커와 블로그 버튼을 각각 열고 이전 링크도 확인합니다.

## 디자인 토큰 자동 반영

`Sync Circular Geometric tokens`는 매시 08·23·38·53분에 프로필 저장소 `main`의 `assets/design-system/core.css`를 확인합니다. 예약 작업은 GitHub 대기열에 따라 늦어질 수 있습니다. 즉시 확인하려면 [Actions](https://github.com/devy1540/devy1540.github.io/actions/workflows/sync-design-tokens.yml)에서 `main`을 선택해 실행합니다.

1. 내용이 같으면 PR을 만들지 않습니다. 변경이 있으면 `src/circular-geometric/core.css`와 `snapshot.json`의 해당 해시만 바꾼 PR을 생성합니다.
2. 기존 CI에서 토큰 구조, 빌드, 브라우저 동작과 전체 회귀 검사를 실행합니다. 토큰 파일에는 `:root`와 `:root.dark`의 `--cg-*` 변수만 두고, 필수 변수는 유지합니다.
3. CI 성공 이벤트가 도착하면 블로그의 최신 `main`에서 예상 변경을 다시 계산합니다. 원본, 기준 커밋, PR 전체 트리와 CI의 대상 커밋이 모두 맞고 병합 가능한 경우에만 squash 병합합니다. 기존 Pages 워크플로가 블로그와 Storybook을 배포합니다.
4. CI 실패 시 PR은 열린 채로 남습니다. 일시적인 오류는 해당 CI를 다시 실행하고, 토큰 자체에 문제가 있으면 프로필 저장소에서 수정합니다. 기존 PR에 추가 커밋을 넣어 수정하지 않습니다. 기준 커밋이나 원본이 바뀌면 이전 자동 제안을 닫고 새 기준으로 검사합니다. 같은 기준과 토큰 조합을 수동으로 닫으면 다시 열지 않습니다.

이 작업은 블로그의 기존 릴리스용 `PAT_TOKEN`을 사용합니다. 토큰은 블로그 저장소에만 두며 권한이 필요한 작업은 기본 브랜치의 코드만 실행합니다. 자동화를 멈추려면 Actions에서 동기화 워크플로를 비활성화합니다. 되돌리려면 공통 저장소의 값을 복원하거나 자동화를 중지한 뒤 블로그 변경을 되돌립니다.

## 공통 기준과 제품의 경계

Circular Geometric 원본은 `devy1540/devy1540`의 `assets/design-system`에서 관리합니다. 블로그는 확인한 버전의 공통 문서 4개, 스토리 목록, 웹 토큰과 두 SVG를 함께 가져옵니다. 블로그별 컴포넌트와 테마 선택은 이 저장소에 둡니다.

1. 프로필 저장소에서 `design-system.md`의 명세와 `circular-geometric.md`, `core-*.md`, `catalog.ts`, `core.css`와 마커 원본을 함께 검토합니다.
2. 문서, 스토리 목록, SVG까지 함께 변경하는 경우에는 블로그 루트에서 `pnpm design:sync ../devy1540`을 실행합니다. 인수는 적용하려는 프로필 저장소의 로컬 경로입니다. 생성된 파일과 `src/circular-geometric/snapshot.json`을 한 PR에 포함합니다.
3. `pnpm design:check`는 적용한 버전과 파일의 일치 여부를 확인합니다. 원격 최신 여부는 검사하지 않습니다. 공통 변경은 블로그 PR을 병합한 시점부터 반영됩니다.
4. GitBook은 기존 공간 하나를 유지합니다. 새 제품을 추가하면 `SUMMARY.md`의 Products 아래에 Devy Blog와 같은 깊이로 제품을 등록합니다. 제품의 진입 페이지와 세부 페이지를 구분하고 기존 링크가 달라지면 `.gitbook.yaml`에 이전 경로를 기록합니다.

## 콘텐츠 수정

1. 기본 색은 `src/circular-geometric/core.css`, 블로그의 역할별 연결은 `src/index.css`, 팔레트 목록은 `src/lib/color-presets.ts`에서 관리합니다. 화면에 쓰는 컴포넌트를 `design-system/*.stories.tsx`에서 직접 불러옵니다. 글 예시는 테스트 데이터를 사용합니다.
2. GitBook 문서 원본은 `docs/design-system/`입니다. 새 페이지는 소문자와 하이픈으로 이름을 정하고 `SUMMARY.md`에 추가합니다. 스토리를 보여주는 세부 페이지에는 `button.md`처럼 `devystory` 코드 블록에 스토리 ID 하나를 넣습니다. 바로 아래에 같은 ID의 Storybook 직접 링크를 유지합니다.
3. `pnpm storybook`으로 개발 서버를 열거나 `pnpm build:pages` 후 `pnpm preview`로 두 경로를 함께 확인합니다. `pnpm build`는 기존 블로그만 다시 빌드합니다.
4. PR에서는 `pnpm build:pages`가 문서와 스토리 ID를 대조하고 `pnpm test:browser`가 실제 임베드 동작을 확인합니다. `main` 병합 후 GitHub Pages에 반영됩니다.

## GitBook 최초 연결

새 문서 사이트의 Git Sync에서 GitHub 저장소 `devy1540/devy1540.github.io`와 `main`을 선택합니다. 저장소 접근은 이 저장소로 한정합니다. 사이트 단위 동기화는 Project directory를 비워 루트의 `gitbook-docs.yaml`을 읽게 합니다. 단일 Space 방식이라면 Project directory를 `docs/design-system`으로 지정합니다.

첫 동기화는 GitHub → GitBook으로 시작합니다. 미리보기에서 시작하기, Circular Geometric, Products 아래의 Devy Blog가 있는지 확인합니다. 기존 사이트의 공간 키는 바꾸지 않습니다. 보호된 `main` 브랜치에는 GitBook이 직접 푸시할 수 없으므로 문서 변경은 GitHub PR에서 검토하고 병합합니다.

## Storybook 임베드

GitBook의 URL 임베드는 이 도메인을 링크 카드로 표시합니다. 대신 Devy Archive 조직의 비공개 통합 `devy-archive-storybook`을 디자인 문서 공간에 설치해 Git Sync의 코드 블록 매핑을 사용합니다. 이 통합은 별도의 GitBook API 권한을 요구하지 않습니다.

````markdown
```devystory
components-button--playground
```

[Storybook에서 버튼 조작](https://dev.devy.dev/storybook/?path=/story/components-button--playground)
````

GitBook의 Webframe과 Pages의 iframe은 `gitbook/story.ts`에서 만든 같은 스토리 경로를 사용합니다. 통합 미리보기는 블로그의 `pnpm build:pages` 후 프로필 저장소에서 `pnpm preview:system`을 실행합니다. 블로그만 실행하면 별도 배포인 공통 경로는 제공되지 않습니다. 컴포넌트 변경은 Pages 배포로 반영됩니다. 통합 자체를 수정하면 저장소 루트에서 아래 검사를 실행하고 조직 관리자가 GitBook CLI로 비공개 통합을 다시 게시합니다. 게시에 쓰는 개인 토큰은 저장소에 기록하지 않습니다.

```bash
pnpm dlx @gitbook/cli@0.34.11 integration check gitbook/gitbook-manifest.yaml
pnpm dlx @gitbook/cli@0.34.11 integration publish gitbook/gitbook-manifest.yaml
```

[GitBook 기존 버튼 주소](https://devy-archive.gitbook.io/design-system/components/button)과 [Pages 버튼](https://dev.devy.dev/design-system/button/)에서 Controls로 variant와 크기를 바꿔 확인합니다. 임베드에 문제가 있으면 문서 아래의 직접 링크로 같은 스토리를 엽니다.

- [Git Sync 설정](https://gitbook.com/docs/docs-as-code/git-sync/content-configuration)
- [GitBook Markdown 블록 매핑](https://gitbook.com/docs/developers/integrations/guides/markdown)
- [Storybook 단일 스토리](https://storybook.js.org/docs/sharing/embed)
