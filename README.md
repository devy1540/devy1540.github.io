<div align="center">

<a href="https://dev.devy.dev">
  <img src="./public/og-image.png" alt="Devy Archive preview" width="720">
</a>

<br>

# Devy Archive

React, TypeScript, Vite로 만든 개인 기술 블로그입니다.<br>
문제 해결 과정, 백엔드 아키텍처, 운영 경험, 프론트엔드 개선 기록을 Markdown 기반으로 발행합니다.

<br>

[![Deploy](https://img.shields.io/github/deployments/devy1540/devy1540.github.io/github-pages?label=github%20pages&logo=github&style=for-the-badge)](https://dev.devy.dev)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=for-the-badge)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white&style=for-the-badge)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&style=for-the-badge)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white&style=for-the-badge)](https://tailwindcss.com)

[Live Site](https://dev.devy.dev) &nbsp;&middot;&nbsp;
[RSS](https://dev.devy.dev/rss.xml) &nbsp;&middot;&nbsp;
[Sitemap](https://dev.devy.dev/sitemap.xml)

<br>

</div>

## 소개

Devy Archive는 단순한 SPA가 아니라, GitHub Pages에서 안정적으로 동작하도록 hydrated SSG를 얹은 개인 기술 아카이브입니다. 글은 `content/posts/*.md`로 관리하고, 빌드 시 RSS, sitemap, route별 HTML, SEO metadata를 함께 생성합니다.

## Devy Design System

[GitBook](https://devy-archive.gitbook.io/design-system) · [디자인 가이드](https://dev.devy.dev/design-system/) · [통합 Storybook](https://dev.devy.dev/devy1540/) · [블로그 Storybook](https://dev.devy.dev/storybook/) · [GitBook 연동과 운영](docs/design-system-operations.md)

`pnpm storybook`으로 컴포넌트를 개발합니다. `pnpm build:pages`와 `pnpm preview`로 블로그 및 문서 속 예시를 함께 확인합니다.

## 주요 기능

<table>
  <tr>
    <td width="50%">
      <strong>Markdown publishing</strong><br>
      frontmatter, GFM, raw HTML, 태그, 시리즈, 예약 발행, draft 지원
    </td>
    <td width="50%">
      <strong>Hydrated SSG</strong><br>
      SSR HTML을 빌드 산출물에 주입하고 클라이언트에서 안전하게 hydration
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Technical writing UX</strong><br>
      Shiki dual-theme code highlighting, Mermaid diagram, TOC, 읽기 시간
    </td>
    <td width="50%">
      <strong>Discovery</strong><br>
      전체 검색, 고급 검색, 태그별 목록, 시리즈별 목록, Cmd+K command menu
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Personalization</strong><br>
      light/dark/system theme, color theme, 한국어/English language toggle
    </td>
    <td width="50%">
      <strong>Operations</strong><br>
      Google Analytics page views, Giscus comments, RSS, sitemap, OG metadata
    </td>
  </tr>
</table>

## 아키텍처

```mermaid
flowchart LR
  Posts["content/posts/*.md"] --> Glob["import.meta.glob"]
  Glob --> Parser["src/lib/posts.ts"]
  Parser --> Pages["React Router pages"]

  Pages --> Client["CSR hydration"]
  Pages --> Server["src/entry-server.tsx"]
  Server --> Prerender["scripts/prerender.mjs"]
  Prerender --> Dist["dist HTML"]

  Parser --> Feed["RSS / Sitemap"]
  Feed --> Dist
```

빌드 흐름은 `tsc -> Vite client build -> Vite SSR build -> hydrated prerender` 순서로 실행됩니다. 글 상세, 프로젝트 상세, 404 fallback까지 정적 HTML을 생성해 GitHub Pages의 SPA fallback에서도 hydration mismatch를 줄입니다.

## 라우트

| Path | Page | Description |
| --- | --- | --- |
| `/` | Home | 최신글, 인기글, 블로그 통계 |
| `/posts` | Posts | 전체 글 목록, 검색, 정렬, 태그/연도 필터 |
| `/posts/:slug` | Post | Markdown 글 상세, TOC, 댓글 |
| `/tags` | Tags | 태그별 주제 탐색, 관련 태그, 최근 글 |
| `/series` | Series | 시리즈별 글 탐색 |
| `/analytics` | Analytics | 방문자 및 조회수 대시보드 |
| `/about` | About | 소개, 경력, 프로젝트 요약 |
| `/about/projects/:slug` | Project Detail | 프로젝트 상세 |

## 빠른 시작

```bash
pnpm install --frozen-lockfile
pnpm dev
```

`packageManager`에 pnpm 11.17.0을 고정합니다. 패키지 파일은 머신 전역 pnpm store에서 중복 없이 재사용하며, 프로젝트의 `node_modules`에는 실행에 필요한 링크만 생성되고 Git에서는 제외됩니다.

개발 서버는 기본적으로 `http://localhost:5173`에서 실행됩니다.

## 명령어

| Command | Description |
| --- | --- |
| `pnpm dev` | Vite 개발 서버 실행 |
| `pnpm build` | 타입 체크, client/SSR 빌드, hydrated SSG 생성 |
| `pnpm preview` | `dist` 결과 미리보기 |
| `pnpm lint` | ESLint 검사 |
| `pnpm type-check` | TypeScript 타입 검사 |

## 글 작성

`content/posts/`에 Markdown 파일을 추가하면 빌드 시 자동으로 로드됩니다.

```yaml
---
title: "제목"
date: "2025-01-01"
updated: "2025-02-01"      # 최종 수정일
description: "설명"
tags: ["react", "typescript"]
series: "시리즈명"          # optional
seriesOrder: 1              # optional
draft: true                 # optional, production에서 숨김
publishDate: "2025-12-01"   # optional, 예약 발행
---
```

`draft: true` 또는 미래의 `publishDate`가 있는 글은 production 빌드에서 자동으로 제외됩니다.
`date`는 최초 게시일, `updated`는 최종 수정일이며 둘 다 필수입니다. 처음 게시할 때는 같은 값을 기록하고, 이후 본문·구조화 데이터·주요 링크처럼 검색 결과에 영향을 주는 내용을 실제로 수정했을 때만 `updated`를 변경합니다. 게시일보다 빠르거나 미래인 수정일은 빌드에서 거부됩니다.

관련 글처럼 자동 생성되는 주요 링크를 추가하거나 바꿀 때도 실제 HTML이 달라지는 글의 `updated`를 함께 기록합니다. 글의 태그·제목·설명을 수정하면 다른 글의 관련 링크도 달라질 수 있으므로 빌드 결과를 비교해 영향을 받은 글을 확인합니다. 변경이 없는 글의 날짜는 유지하며 빌드 날짜로 일괄 갱신하지 않습니다.

홈·목록 등 고정 페이지의 주요 내용이나 링크가 바뀌면 `src/data/page-updates.ts`에 확인한 변경일을 기록합니다. 기록이 없는 페이지는 사이트맵의 `lastmod`를 생략합니다.

목록·태그·시리즈의 필터는 `/tags/#filters:tag=java`처럼 문서 fragment에 저장합니다. 새 내부 링크는 `collectionFilterPath`로 만들며, 기존 `?tag=` 주소도 필터와 `noindex` 처리를 유지합니다. 필터 fragment는 일반 목차 앵커와 별개로 처리합니다.

`robots.txt`는 기존 목록·태그·시리즈의 쿼리 주소만 수집을 제한합니다. 개별 글과 쿼리가 없는 목록은 허용합니다. 이 규칙은 불필요한 재수집을 줄이기 위한 것이며, Search Console에서 과거 URL을 즉시 지우는 기능은 아닙니다.

## 프로젝트 구조

```text
.
├── content/posts/          # Markdown posts
├── public/                 # favicon, OG image, robots.txt, CNAME
├── scripts/
│   └── prerender.mjs       # SSR 결과를 dist HTML에 주입
├── src/
│   ├── components/         # UI, markdown, comments, charts
│   ├── data/               # resume/project data
│   ├── hooks/              # theme, meta, page views
│   ├── i18n/               # ko/en translations
│   ├── layouts/            # root layout
│   ├── lib/                # posts, analytics, shiki, utils
│   ├── pages/              # route pages
│   ├── routes.tsx          # client routes and lazy loading
│   ├── routes.server.tsx   # server prerender routes
│   └── entry-server.tsx    # React SSR entry
└── vite.config.ts          # Vite, manual chunks, RSS, sitemap
```

## 기술 스택

| Area | Stack |
| --- | --- |
| App | React 19, TypeScript 5.8, Vite 8 |
| Routing | React Router v7 |
| Styling | Tailwind CSS v4, shadcn/ui, Radix UI |
| Content | react-markdown, remark-gfm, rehype-raw, rehype-slug |
| Code & Diagram | Shiki, Mermaid.js |
| Data Viz | Recharts |
| Community | Giscus |
| Analytics | Google Analytics, Google Apps Script API |
| Deploy | GitHub Pages, custom domain `dev.devy.dev` |

## 배포

GitHub Pages로 배포하며, 커스텀 도메인은 `public/CNAME`의 `dev.devy.dev`를 사용합니다. 빌드 시 `rss.xml`, `sitemap.xml`, route별 prerendered HTML이 함께 생성됩니다.

## 읽기 화면과 검증

- 데스크톱의 접기·검색은 사이드바에 모으고, 모바일에만 48px 상단 바를 표시합니다. 검색 창은 하나로 공유하며 `⌘K`와 `Ctrl+K`를 지원합니다.

- 본문 최대 폭은 800px이며, 1280px 이상에서는 옆 목차를 사용합니다. 작은 화면에서는 접는 목차를 제공합니다.
- 절 링크와 목차 선택은 URL hash에 반영되며, 뒤로가기 시 읽던 위치를 복원합니다.
- 공개 이미지 원본은 유지하고, Vite 이미지 플러그인이 640/1280/1600px WebP를 생성합니다. 본문 이미지는 크기를 예약하고 지연 로딩합니다. 개발 서버에서도 같은 압축본을 제공합니다.
- 검색 필터는 hydration이 끝난 뒤 URL에서 읽습니다. 미리보기의 없는 경로는 GitHub Pages처럼 `404.html`을 HTTP 404로 응답합니다.
- 조회수는 메모리와 sessionStorage에 15분 동안 캐시합니다. 저장소 차단, 손상된 캐시, API 오류에 대비하며 갱신 실패 시 마지막 정상 데이터를 유지합니다.
- 일별 조회수 비교는 KST 달력 날짜를 사용합니다. `apps-script/Code.js`는 60일 조회 및 명시적 실패 응답으로 변경했습니다. 외부 Apps Script 웹 앱에는 이 소스를 별도로 반영해야 합니다.
- 예약 글은 UTC 날짜를 기준으로 필터링하고, 매일 KST 09:10의 배포 워크플로에서 다시 빌드합니다.

```bash
pnpm type-check
pnpm lint
pnpm build
node --test scripts/*.test.mjs
pnpm check:internal-links
pnpm exec playwright install chromium
pnpm test:browser
pnpm preview --host 127.0.0.1 --port 4173
```

브라우저 검사는 검색 URL, 404 hydration, 절 링크, 읽던 위치 복원, 모바일 목차, 이미지 크기 예약, 키보드 다이어그램 확대와 저장소 차단을 확인합니다. CI에서도 실행하며, ESLint 경고와 High 이상 의존성 취약점을 차단합니다. shadcn의 정적 variant 및 sidebar hook export는 Fast Refresh 검사 예외로 유지합니다.
