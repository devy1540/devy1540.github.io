# Devy Design System 운영

[디자인 가이드](https://dev.devy.dev/design-system/)와 [Storybook](https://dev.devy.dev/storybook/)은 블로그와 같은 Pages 배포에 포함됩니다. [GitBook](https://devy-archive.gitbook.io/design-system)은 같은 저장소의 문서만 동기화합니다.

## 콘텐츠 수정

1. 기본 색은 `src/index.css`, 팔레트 목록은 `src/lib/color-presets.ts`에서 관리합니다. 화면에 쓰는 컴포넌트를 `design-system/*.stories.tsx`에서 직접 불러옵니다. 글 예시는 테스트 데이터를 사용합니다.
2. GitBook 문서 원본은 `docs/design-system/`입니다. 새 페이지는 소문자와 하이픈으로 이름을 정하고 `SUMMARY.md`에 추가합니다. 시작 페이지 외에는 `button.md`처럼 `devystory` 코드 블록에 스토리 ID 하나를 넣습니다. 바로 아래에 같은 ID의 Storybook 직접 링크를 유지합니다.
3. `pnpm storybook`으로 개발 서버를 열거나 `pnpm build:pages` 후 `pnpm preview`로 두 경로를 함께 확인합니다. `pnpm build`는 기존 블로그만 다시 빌드합니다.
4. PR에서는 `pnpm build:pages`가 문서와 스토리 ID를 대조하고 `pnpm test:browser`가 실제 임베드 동작을 확인합니다. `main` 병합 후 GitHub Pages에 반영됩니다.

## GitBook 최초 연결

새 문서 사이트의 Git Sync에서 GitHub 저장소 `devy1540/devy1540.github.io`와 `main`을 선택합니다. 저장소 접근은 이 저장소로 한정합니다. 사이트 단위 동기화는 Project directory를 비워 루트의 `gitbook-docs.yaml`을 읽게 합니다. 단일 Space 방식이라면 Project directory를 `docs/design-system`으로 지정합니다.

첫 동기화는 GitHub → GitBook으로 시작합니다. 미리보기에서 시작하기, Foundations, Components, Patterns만 있는지 확인합니다. 기존 사이트의 공간 키는 바꾸지 않습니다. 보호된 `main` 브랜치에는 GitBook이 직접 푸시할 수 없으므로 문서 변경은 GitHub PR에서 검토하고 병합합니다.

## Storybook 임베드

GitBook의 URL 임베드는 이 도메인을 링크 카드로 표시합니다. 대신 Devy Archive 조직의 비공개 통합 `devy-archive-storybook`을 디자인 문서 공간에 설치해 Git Sync의 코드 블록 매핑을 사용합니다. 이 통합은 별도의 GitBook API 권한을 요구하지 않습니다.

````markdown
```devystory
components-button--playground
```

[Storybook에서 버튼 조작](https://dev.devy.dev/storybook/?path=/story/components-button--playground)
````

GitBook의 Webframe과 Pages의 iframe은 `gitbook/story.ts`에서 만든 같은 스토리 경로를 사용합니다. 컴포넌트 변경은 Pages 배포로 반영됩니다. 통합 자체를 수정하면 저장소 루트에서 아래 검사를 실행하고 조직 관리자가 GitBook CLI로 비공개 통합을 다시 게시합니다. 게시에 쓰는 개인 토큰은 저장소에 기록하지 않습니다.

```bash
pnpm dlx @gitbook/cli@0.34.11 integration check gitbook/gitbook-manifest.yaml
pnpm dlx @gitbook/cli@0.34.11 integration publish gitbook/gitbook-manifest.yaml
```

[GitBook 버튼](https://devy-archive.gitbook.io/design-system/components/button)과 [Pages 버튼](https://dev.devy.dev/design-system/button/)에서 Controls로 variant와 크기를 바꿔 확인합니다. 임베드에 문제가 있으면 문서 아래의 직접 링크로 같은 스토리를 엽니다.

- [Git Sync 설정](https://gitbook.com/docs/docs-as-code/git-sync/content-configuration)
- [GitBook Markdown 블록 매핑](https://gitbook.com/docs/developers/integrations/guides/markdown)
- [Storybook 단일 스토리](https://storybook.js.org/docs/sharing/embed)
