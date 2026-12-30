import type { Meta } from "@storybook/react-vite"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default { title: "Components/Card", component: Card } satisfies Meta<typeof Card>

export function Article() {
  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardTitle>글을 읽기 좋은 너비는 얼마일까?</CardTitle>
        <CardDescription>본문과 목차를 화면 크기에 맞춰 배치한 과정입니다.</CardDescription>
      </CardHeader>
      <CardContent className="flex gap-2"><Badge variant="secondary">CSS</Badge><Badge variant="secondary">Layout</Badge></CardContent>
    </Card>
  )
}
