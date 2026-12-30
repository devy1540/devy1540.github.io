# Color

본문은 `foreground`, 날짜와 조회수는 `muted-foreground`로 구분합니다. 주요 행동에는 `primary`와 `primary-foreground`를 함께 씁니다.

{% embed url="https://dev.devy.dev/design-system/color/" %}

[Storybook에서 색상 확인](https://dev.devy.dev/storybook/?path=/story/foundations-design--color)

## 테마 적용

기본 무채색에 Blue, Green, Rose, Orange, Violet을 더해 여섯 가지를 제공합니다. 포인트 색상은 `data-color`로, 다크 모드는 `dark` 클래스로 전환합니다. 색만으로 선택을 표시하지 말고 글자나 아이콘을 함께 보여 주세요.

```tsx
<p className="text-muted-foreground">최근 업데이트</p>
```
