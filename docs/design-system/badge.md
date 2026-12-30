# Badge

글에 붙은 기술 태그는 보조 색상으로, 현재 선택한 필터는 테두리로 표시합니다.

{% embed url="https://dev.devy.dev/design-system/badge/" %}

[Storybook에서 배지 조작](https://dev.devy.dev/storybook/?path=/story/components-badge--playground)

```tsx
<Badge variant="secondary">React</Badge>
<Badge variant="outline">선택한 태그 · React</Badge>
```

배지 자체는 상태나 분류를 나타냅니다. 태그로 이동할 때는 링크를 제공하고 이미 링크인 글 카드 안에 링크를 중첩하지 않습니다.
