# Typography

한글 본문은 Pretendard, 코드는 JetBrains Mono를 우선 사용합니다. 설치되지 않은 글꼴은 시스템 글꼴로 대체합니다.

{% embed url="https://dev.devy.dev/design-system/typography/" %}

[Storybook에서 글자와 코드 블록 확인](https://dev.devy.dev/storybook/?path=/story/foundations-design--typography)

## 제목의 역할

- 목록 페이지의 대표 제목에는 `dds-page-title`을 적용합니다.
- 최근 글과 연도 구분 같은 짧은 표제에는 `dds-section-label`을 씁니다.
- 글 본문은 `prose` 안에서 제목 단계를 지킵니다. 글자 크기를 바꾸기 위해 제목 단계를 건너뛰지 않습니다.

```tsx
<h1 className="dds-page-title">태그</h1>
<h2 className="dds-section-label">최근 글</h2>
```
