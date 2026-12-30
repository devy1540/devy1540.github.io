# Button

홈의 ‘글 목록 보기’는 기본 버튼으로 강조하고 옆의 ‘소개’는 테두리만 표시합니다. 아래에서 모양, 크기, 비활성 상태와 문구를 바꿔 보세요.

{% embed url="https://dev.devy.dev/design-system/button/" %}

[Storybook에서 버튼 조작](https://dev.devy.dev/storybook/?path=/story/components-button--playground)

## 이동과 동작

페이지를 이동할 때는 `asChild`와 `AppLink`를 조합해 링크의 기본 동작을 유지합니다. 검색 창 열기처럼 현재 화면에서 실행하는 동작은 버튼으로 만듭니다.

```tsx
<Button asChild>
  <AppLink to="/posts">글 목록 보기 <ArrowRight /></AppLink>
</Button>
<Button variant="ghost" size="icon" aria-label="검색">
  <Search />
</Button>
```

[아이콘 버튼](https://dev.devy.dev/storybook/?path=/story/components-button--icon)에는 읽을 수 있는 이름을 제공합니다. [비활성 버튼](https://dev.devy.dev/storybook/?path=/story/components-button--disabled)은 키보드로도 실행되지 않아야 합니다.
