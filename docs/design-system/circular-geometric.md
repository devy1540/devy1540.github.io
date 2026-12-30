# Circular Geometric

Devy의 모든 제품은 글의 구조가 먼저 보이도록 만듭니다. 같은 역할에는 같은 모양과 색을 쓰고, 배치와 정보 밀도는 각 화면에서 결정합니다.

```devystory
cg-identity--markers
```

[통합 Storybook에서 시그니처와 마커 비교](https://dev.devy.dev/devy1540/?path=/story/cg-identity--markers)

## 색과 글자

[기본 팔레트](core-color.md)는 shadcn Neutral입니다. 본문에는 `foreground`, 날짜와 조회수에는 `muted-foreground`, 구분선에는 `border`를 씁니다. 색을 빼도 제목과 내용의 관계가 보이도록 합니다.

[기본 서체](core-typography.md)는 Pretendard입니다. 본문은 보통 굵기 400으로 쓰고, 핵심 판단이나 수치처럼 짧은 부분에만 600을 씁니다. 본문 줄 높이는 1.5를 기준으로 매체에 맞게 조정합니다.

## 모양과 간격

- 주요 섹션 제목에는 12px 시그니처를, 그 안에서 별도로 구분해야 하는 내용에는 8px 편심 고리를 씁니다.
- 같은 정보를 표시하는 마커와 선, 불릿을 겹쳐 쓰지 않습니다. 짧은 메타 정보는 글자만으로 충분합니다.
- [기본 간격](core-spacing.md)은 4px 단위입니다. 마커와 제목은 8px, 관련 요소는 12px, 독립적인 정보 묶음은 32px처럼 관계에 따라 간격을 넓힙니다.

## 제품별 적용

블로그는 읽기 너비와 목차 위치를 화면에 맞춥니다. 이력서는 종이 크기와 인쇄 여백에 맞춥니다. 한 제품의 레이아웃을 다른 제품의 기본값으로 사용하지 않습니다.

[공통 명세 v3와 도면](https://github.com/devy1540/devy1540/blob/main/assets/design-system/design-system.md)
