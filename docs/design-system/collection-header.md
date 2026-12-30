# CollectionHeader

태그와 시리즈의 제목, 전체 개수, 선택 상태를 같은 순서로 표시합니다. 선택된 항목이 없으면 배지를 생략합니다.

{% embed url="https://dev.devy.dev/design-system/collection-header/" %}

[Storybook에서 제목 조작](https://dev.devy.dev/storybook/?path=/story/patterns-collectionheader--tags)

```tsx
<PageContainer variant="wide" className="@container/taxonomy">
  <CollectionHeader title="태그" summary="태그 8개" selection="React" />
</PageContainer>
```

사용 가능한 너비가 32rem 이상일 때 제목과 배지를 가로로 배치합니다. [긴 시리즈 이름](https://dev.devy.dev/storybook/?path=/story/patterns-collectionheader--series)은 화면 밖으로 밀리지 않고 줄바꿈되어야 합니다.
