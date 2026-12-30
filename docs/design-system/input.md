# Input

태그 검색에는 돋보기와 검색 범위를 함께 표시합니다. 입력을 시작해 안내 문구가 사라져도 접근 가능한 이름이 남아야 합니다.

{% embed url="https://dev.devy.dev/design-system/input/" %}

[Storybook에서 입력 상태 확인](https://dev.devy.dev/storybook/?path=/story/components-input--search-field)

```tsx
<Input aria-label="태그 검색" placeholder="태그 검색" />
```

검색 결과가 없는 경우에는 목록에 안내를 표시합니다. 입력 형식이 잘못된 경우에만 `aria-invalid`와 구체적인 오류 설명을 사용합니다.
