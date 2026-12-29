import type { Language } from "@/i18n"
import type { Company } from "./resume"

interface Contribution {
  title: string
  description: string
  links: { slug: string; label: string }[]
}

export function getContributions(language: Language): Record<Company["id"], Contribution[]> {
  const localize = (ko: string, en: string) => language === "ko" ? ko : en
  return {
    day1: [
      {
        title: localize("수강권과 결제", "Passes and payments"),
        description: localize(
          "수강 이력별로 쿠폰을 발급하고, 결제할 때 가장 큰 할인을 자동으로 적용했습니다. 구독 회차별 할인과 수강권이 만료된 회원의 쿠폰 관리도 맡았습니다.",
          "I issued coupons based on lesson history and automatically applied the best discount at checkout. I also built discounts for specific subscription cycles and coupon management for members whose passes had expired.",
        ),
        links: [
          { slug: "personalization-system", label: localize("구매 혜택", "Purchase benefits") },
          { slug: "payment-system", label: localize("결제 검증과 복구", "Payment verification and recovery") },
        ],
      },
      {
        title: localize("학생 경험", "Student experience"),
        description: localize(
          "고객센터에서만 받던 **수강권 일시정지 신청을 앱에서 처리하도록 제안하고 구현**했습니다. 2026년 11월에는 신청의 **94.7%**를 학생이 직접 접수했습니다.",
          "I proposed and built **in-app pass pauses** so students could pause a pass without contacting support. Students submitted **94.7%** of pause requests themselves in November 2026.",
        ),
        links: [
          { slug: "student-experience", label: localize("일시정지와 무료 체험", "Pass pauses and free trials") },
        ],
      },
      {
        title: localize("인증과 API", "Authentication and APIs"),
        description: localize(
          "인증 서버를 통합하고 토큰 서명 권한을 인증 서버와 KMS로 제한했습니다. 다른 서비스에는 검증용 공개키만 배포했습니다. API 오류는 HTTP 상태 코드로 구분하도록 통일했습니다.",
          "I consolidated authentication servers and restricted token signing to the authentication server and KMS. Other services received only public keys for verification. I standardized API errors using HTTP status codes.",
        ),
        links: [
          { slug: "auth-refactoring", label: localize("서명과 검증 분리", "Signing and verification") },
          { slug: "dev-process", label: localize("API 응답 표준화", "API response standards") },
        ],
      },
      {
        title: localize("개발 자동화", "Development automation"),
        description: localize(
          "Slack 요청을 PR 생성, 독립 리뷰, QA와 연결했습니다. **PR 병합과 실제 배포를 구분**해 요청별로 배포 여부를 추적했습니다.",
          "I connected Slack requests to PR creation, independent review, and QA. I tracked each request through deployment, **distinguishing a merged PR from a deployed change**.",
        ),
        links: [
          { slug: "ai-agent-workflow", label: localize("개발·리뷰 에이전트", "Development and review agents") },
        ],
      },
    ],
    exem: [
      {
        title: localize("데이터 처리", "Data processing"),
        description: localize(
          "Kafka Streams에서 공통 지표를 한 번만 계산하고 Druid의 수집과 조회를 분리했습니다. 수집 단독 시험에서 **초당 45,000건**을 처리했습니다.",
          "I computed shared metrics once in Kafka Streams and separated ingestion from queries in Druid. An ingestion-only test reached **45,000 events per second**.",
        ),
        links: [
          { slug: "data-pipeline", label: localize("DataSaker 수집 구조", "DataSaker ingestion") },
        ],
      },
      {
        title: localize("모니터링 API", "Monitoring APIs"),
        description: localize(
          "CloudMOA에서 여러 지표를 묶어 조회해 Prometheus 호출을 최대 90% 줄였습니다. ExemOne에서는 데이터베이스 유형과 별칭을 공통 조회 API에 정의했습니다.",
          "I batched metric queries in CloudMOA to reduce Prometheus calls by up to 90%. For ExemOne, I defined database types and aliases in the shared query API.",
        ),
        links: [
          { slug: "k8s-monitoring", label: localize("조회 구조 개선", "Query improvements") },
        ],
      },
      {
        title: localize("공통 라이브러리", "Shared libraries"),
        description: localize(
          "OpenAPI로 API 명세를 관리했습니다. 여러 서비스가 같은 코드를 재사용할 수 있도록 공통 라이브러리를 만들어 **Nexus로 배포**했습니다.",
          "I maintained API specifications in OpenAPI and **published a shared library through Nexus** so multiple services could reuse the same code.",
        ),
        links: [
          { slug: "saas-monitoring", label: localize("공통 코드와 서비스 개발", "Shared code and services") },
        ],
      },
    ],
  }
}
