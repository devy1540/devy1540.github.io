# Devy Design System 운영

[디자인 가이드](https://dev.devy.dev/design-system/)와 [Storybook](https://dev.devy.dev/storybook/)은 블로그와 같은 Pages 배포에 포함됩니다. GitBook은 같은 저장소의 문서만 동기화합니다.

## 콘텐츠 수정

1. 기본 색은 `src/index.css`, 팔레트 목록은 `src/lib/color-presets.ts`에서 관리합니다. 화면에 쓰는 컴포넌트를 `design-system/*.stories.tsx`에서 직접 불러옵니다. 글 예시는 테스트 데이터를 사용합니다.
2. GitBook 문서 원본은 `docs/design-system/`입니다. 새 페이지는 소문자와 하이픈으로 이름을 정하고 `SUMMARY.md`에 추가합니다. 시작 페이지 외에는 `button.md`처럼 같은 이름의 Pages URL을 embed 블록에 넣습니다. 첫 번째 Storybook 링크가 대표 예시입니다.
3. `pnpm storybook`으로 개발 서버를 열거나 `pnpm build:pages` 후 `pnpm preview`로 두 경로를 함께 확인합니다. `pnpm build`는 기존 블로그만 다시 빌드합니다.
4. PR에서는 `pnpm build:pages`가 문서와 스토리 ID를 대조하고 `pnpm test:browser`가 실제 임베드 동작을 확인합니다. `main` 병합 후 GitHub Pages에 반영됩니다.

## GitBook 최초 연결

새 문서 사이트의 Git Sync에서 GitHub 저장소 `devy1540/devy1540.github.io`와 `main`을 선택합니다. 저장소 접근은 이 저장소로 한정합니다. 사이트 단위 동기화는 Project directory를 비워 루트의 `gitbook-docs.yaml`을 읽게 합니다. 단일 Space 방식이라면 Project directory를 `docs/design-system`으로 지정합니다.

첫 동기화는 GitHub → GitBook으로 시작합니다. 미리보기에서 시작하기, Foundations, Components, Patterns만 있는지 확인합니다. 기존 사이트의 공간 키는 바꾸지 않습니다. 동기화된 문서 변경은 GitBook과 GitHub 양쪽에 반영될 수 있습니다.

## 임베드 확인

GitBook은 공개 URL을 Iframely로 처리합니다. `scripts/storybook-embeds.mjs`는 문서별로 Storybook 단일 스토리를 표시하는 Pages HTML과 oEmbed 발견 링크, `oembed.json`을 생성합니다. GitBook에서 Button의 Controls가 열리는지 확인합니다. 공급자 정책으로 링크만 보일 때는 문서 아래의 Storybook 직접 링크나 [버튼 가이드](https://dev.devy.dev/design-system/button/)에서 조작할 수 있습니다.

- [Git Sync 설정](https://gitbook.com/docs/docs-as-code/git-sync/content-configuration)
- [GitBook 임베드](https://gitbook.com/docs/create-content/blocks/embed-a-url)
- [Storybook 단일 스토리](https://storybook.js.org/docs/sharing/embed)
