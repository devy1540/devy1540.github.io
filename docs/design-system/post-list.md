# PostList

최근 글에는 목록을 사용합니다. 전체 글에서는 목록과 그리드 중 하나를 선택할 수 있습니다. 아래 예시는 테스트용 글 두 편으로 구성했습니다.

{% embed url="https://dev.devy.dev/design-system/post-list/" %}

[Storybook에서 보기 방식 변경](https://dev.devy.dev/storybook/?path=/story/patterns-postlist--list)

```tsx
<PostList posts={posts} viewMode="grid" emptyMessage="검색 결과가 없어요." />
```

[그리드](https://dev.devy.dev/storybook/?path=/story/patterns-postlist--grid)는 좁은 화면에서 한 열로 바뀝니다. [빈 목록](https://dev.devy.dev/storybook/?path=/story/patterns-postlist--empty)은 검색 조건에 맞는 글이 없다는 안내를 보여줍니다.
