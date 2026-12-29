import type { Language } from "@/i18n"
import type { ProjectDetail } from "./resume"

interface Story {
  title: string
  question: string
  summary: string
}

export const categories = ["ai", "backend", "product", "infra"] as const
export type Category = typeof categories[number]

interface PortfolioItem {
  slug: string
  categories: Category[]
  company: "day1" | "exem"
  period: string
  tech: string[]
  ko: Story
  en: Story
}

// The first three entries are also featured on the About tab.
const items: PortfolioItem[] = [
  {
    slug: "ai-diagnostic-pipeline",
    categories: ["ai", "backend"],
    company: "day1",
    period: "2025.10 — 2026.01",
    tech: ["Spring AI", "Java", "Pub/Sub"],
    ko: {
      title: "AI 수업 진단",
      question: "수업이 몰려도 복습 리포트를 제때 만들려면?",
      summary: "수업을 구간별로 나눠 동시에 분석하고 리포트 완료 시간을 **52.6% 단축**했습니다.",
    },
    en: {
      title: "AI lesson reports",
      question: "How can students get their reports on time when classes end together?",
      summary: "Processing lesson segments in parallel cut **report completion time by 52.6%**.",
    },
  },
  {
    slug: "payment-system",
    categories: ["backend"],
    company: "day1",
    period: "2025.03 — 2025.09",
    tech: ["Java", "Spring Boot", "PortOne"],
    ko: {
      title: "구매·결제 시스템 재설계",
      question: "같은 결제의 승인 알림이 두 번 와도 수강권은 한 번만 발급하려면?",
      summary: "구매·연장·정기결제의 승인 검증을 통합하고 **중복 발급을 방지**했습니다.",
    },
    en: {
      title: "Checkout and payments",
      question: "How do we issue one pass if the same payment notification arrives twice?",
      summary: "Shared verification across purchases, extensions and renewals **prevents duplicate issuance**.",
    },
  },
  {
    slug: "ai-agent-workflow",
    categories: ["ai", "backend"],
    company: "day1",
    period: "2026",
    tech: ["Codex App Server", "Hermes Agent", "Slack"],
    ko: {
      title: "개발·리뷰 에이전트",
      question: "AI에게 어디까지 맡기고 어디서 사람이 결정할까?",
      summary: "Slack 요청부터 독립 리뷰까지 연결해 첫 답변 대기 시간을 **약 35분에서 3분**으로 줄였습니다.",
    },
    en: {
      title: "Development and review agents",
      question: "What should an agent do, and where should a human decide?",
      summary: "Connecting Slack to independent review cut the median first response from **35 to 3 minutes**.",
    },
  },
  {
    slug: "cs-automation",
    categories: ["ai", "product"],
    company: "day1",
    period: "2026",
    tech: ["Spring AI", "LangGraph", "Langfuse"],
    ko: {
      title: "AI 상담 자동화",
      question: "AI가 90점을 준 답변을 그대로 보내도 될까?",
      summary: "상담원이 AI 초안을 활용해 보낸 답변 약 180건을 분석해 **자동 답변 기준**을 정했습니다.",
    },
    en: {
      title: "AI customer support",
      question: "Would you send a reply that AI scored 90 out of 100?",
      summary: "I reviewed **about 180 replies based on AI drafts** to decide when automatic answers made sense.",
    },
  },
  {
    slug: "stt-mac-studio",
    categories: ["ai", "infra"],
    company: "day1",
    period: "2026.09",
    tech: ["Go", "MLX", "Mac Studio"],
    ko: {
      title: "음성 인식 서버 이전",
      question: "GPU 서버를 끄기 전에 무엇을 확인해야 할까?",
      summary: "월 약 2만 건을 사내 장비로 옮겨 **GPU 서버 비용을 월 약 100만 원** 줄였습니다.",
    },
    en: {
      title: "Speech recognition",
      question: "What should we check before switching off the GPU server?",
      summary: "Moving roughly 20,000 jobs a month in-house saved **about KRW 1 million per month** in GPU fees.",
    },
  },
  {
    slug: "notification-server",
    categories: ["backend", "infra"],
    company: "day1",
    period: "2025.05 — 2025.12",
    tech: ["Spring Boot", "SQS", "DynamoDB"],
    ko: {
      title: "통합 알림 서버",
      question: "알림이 늦어져도 예약과 결제를 계속하려면?",
      summary: "알림 발송을 예약·결제에서 분리하고 **5개 채널**을 통합했습니다.",
    },
    en: {
      title: "Notifications",
      question: "How can bookings and payments continue when notifications stall?",
      summary: "I isolated delivery and unified **five notification channels**.",
    },
  },
  {
    slug: "student-experience",
    categories: ["product", "backend"],
    company: "day1",
    period: "2026",
    tech: ["Spring Boot", "TypeScript", "Python"],
    ko: {
      title: "학생 이용 경험 개선",
      question: "수강권 일시정지를 학생이 직접 신청할 수 있다면?",
      summary: "2026년 8월 일본 출시를 지원했고, 11월에는 일시정지 신청의 **94.7%**를 학생이 직접 접수했습니다.",
    },
    en: {
      title: "Student experience",
      question: "What if students could pause their own passes?",
      summary: "I helped launch the service in Japan in August 2026. In November, students submitted **94.7% of pause requests** themselves.",
    },
  },
  {
    slug: "cloud-resource-optimization",
    categories: ["infra"],
    company: "day1",
    period: "2026",
    tech: ["GKE", "GCP", "OpenTofu"],
    ko: {
      title: "클라우드 비용 개선",
      question: "서비스마다 따로 둔 서버를 함께 쓸 수 있을까?",
      summary: "운영 노드 그룹 4개를 통합해 **Compute Engine 비용을 35.5% 절감**했습니다.",
    },
    en: {
      title: "Cloud costs",
      question: "Can services share spare capacity?",
      summary: "Consolidating four node pools reduced **Compute Engine costs by 35.5%**.",
    },
  },
  {
    slug: "student-web-csr",
    categories: ["product", "infra"],
    company: "day1",
    period: "2026.11",
    tech: ["React", "Vite", "Nginx"],
    ko: {
      title: "학생 웹 렌더링 전환",
      question: "학생 웹에 화면을 만드는 서버가 꼭 필요할까?",
      summary: "100개가 넘는 화면을 CSR로 전환하고 **전송량을 44.6% 줄였습니다.**",
    },
    en: {
      title: "Student web app",
      question: "Does the student app need server-side rendering?",
      summary: "Moving over 100 screens to CSR helped **cut data transfer by 44.6%**.",
    },
  },
  {
    slug: "data-pipeline",
    categories: ["backend", "infra"],
    company: "exem",
    period: "2021.01 — 2023.12",
    tech: ["Kafka Streams", "Apache Druid"],
    ko: {
      title: "DataSaker 모니터링 시스템",
      question: "여러 서비스가 반복하는 계산을 어디로 옮길까?",
      summary: "Druid 권장 사양의 약 절반으로 **초당 45,000건**을 수집했습니다.",
    },
    en: {
      title: "DataSaker monitoring",
      question: "Where should shared metric calculations run?",
      summary: "We ingested **45,000 events per second** with roughly half the recommended Druid resources.",
    },
  },
  {
    slug: "k8s-monitoring",
    categories: ["backend"],
    company: "exem",
    period: "2020 · 2024",
    tech: ["Java", "Prometheus", "MyBatis"],
    ko: {
      title: "모니터링 조회 구조 개선",
      question: "여러 번 부르던 지표를 한 번에 조회하려면?",
      summary: "지표를 묶어서 조회해 **Prometheus 호출을 최대 90% 줄였습니다.**",
    },
    en: {
      title: "Monitoring queries",
      question: "Can one query replace repeated metric requests?",
      summary: "Batching reduced **Prometheus calls by up to 90%**.",
    },
  },
]

export type Study = ProjectDetail & {
  story: Story
  categories: Category[]
  employer: PortfolioItem["company"]
}

export function getStudies(language: Language): Study[] {
  return items.map(item => {
    const story = item[language]
    return {
      slug: item.slug, name: story.question, period: item.period, tech: item.tech,
      company: item.company === "day1" ? (language === "ko" ? "데이원컴퍼니" : "Day1 Company") : (language === "ko" ? "엑셈" : "EXEM"),
      employer: item.company, story, categories: item.categories,
      tasks: [{ content: story.summary }],
    }
  })
}

export function readCategories(params: URLSearchParams): Category[] {
  const selected = params.getAll("category")
  return categories.filter(key => selected.includes(key))
}

export function filterStudies(studies: Study[], selected: Category[]) {
  return selected.length === 0
    ? studies
    : studies.filter(item => item.categories.some(key => selected.includes(key)))
}
