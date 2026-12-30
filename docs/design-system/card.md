# Card

글을 그리드로 탐색할 때 제목과 설명을 위에, 태그를 아래에 둡니다. 제목과 설명은 각각 두 줄까지 보입니다.

{% embed url="https://dev.devy.dev/design-system/card/" %}

[Storybook에서 카드 확인](https://dev.devy.dev/storybook/?path=/story/components-card--article)

```tsx
<Card>
  <CardHeader>
    <CardTitle>글 제목</CardTitle>
    <CardDescription>요약</CardDescription>
  </CardHeader>
  <CardContent><Badge variant="secondary">CSS</Badge></CardContent>
</Card>
```

여러 글을 보여줄 때는 [PostList](post-list.md)의 그리드 모드를 사용합니다.
