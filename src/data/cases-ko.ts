import type { CaseStudy, FlowStep } from "./cases"

const s = (label: string, note?: string, tone?: FlowStep["tone"]): FlowStep => ({ label, note, tone })
const all = (label: string, parallel: string[], note?: string): FlowStep => ({ label, parallel, note, tone: "strong" })

export const KO_CASES: CaseStudy[] = [
  {
    slug: "ai-diagnostic-pipeline",
    period: "2025.10 — 2026.01 · 이후 운영 개선",
    tech: ["Java", "Spring AI", "Pub/Sub", "Langfuse"],
    intro: [
      "포도스피킹에서는 영어와 일본어 회화 수업이 끝나면 학생이 한 말을 분석해 교정 피드백과 복습 문제를 제공합니다.",
      "복습 문제를 하나라도 만들지 못하면 처음부터 다시 분석하느라 리포트가 늦어졌습니다. 저는 분석을 일곱 단계로 나누고, 어떤 작업을 동시에 처리할지, 실패하면 어디서부터 다시 시작할지 정했습니다.",
      "팀에서 먼저 AI 호출 기록을 수집하기 시작했고, 저는 기록이 중간에 끊기던 구간을 연결했습니다.",
    ],
    parts: [
      {
        title: "처리 구조",
        sections: [
          {
            kind: "problem",
            points: [{
              title: "요청 하나가 모든 AI 호출이 끝날 때까지 기다렸습니다", toc: "순차 호출의 병목",
              blocks: [
                {
                  type: "sequence",
                  actors: ["음성 인식 서버", "진단 서버", "AI", "DB"],
                  messages: [
                    { from: 0, to: 1, label: "자막 완료 요청", mark: 1 },
                    { from: 1, to: 2, label: "자막 전체로 피드백 요청", mark: 4 },
                    { from: 2, to: 1, label: "피드백 여러 개", dashed: true },
                    { from: 1, to: 2, label: "복습 문제 1개 요청 (피드백 수 × 문제 유형 수만큼 반복)", mark: 2 },
                    { from: 2, to: 1, label: "문제 1개", dashed: true },
                    { from: 1, to: 3, label: "모든 결과를 한 번에 저장", mark: 3 },
                    { from: 1, to: 0, label: "응답", dashed: true },
                  ],
                },
                {
                  type: "table",
                  numbered: true,
                  rows: [
                    ["몰리면 밀림", "대기열과 동시 처리 제한이 없어, 수업이 함께 끝나면 부하가 몰렸습니다."],
                    ["하나씩 호출", "앞의 답을 받아야 다음을 불러, 리포트 하나에 약 11분이 걸렸습니다."],
                    ["처음부터 다시", "마지막에만 저장해, 문제 하나가 실패해도 모든 분석을 되풀이했습니다."],
                    ["불안정한 답", "한 번에 맡겨 누락과 형식 오류가 있었고, 모델을 바꾸려면 코드를 고쳐야 했습니다."],
                  ],
                },
              ],
            }],
          },
          {
            kind: "decision",
            points: [
              {
                title: "요청은 먼저 받아 두고, 감당할 만큼만 처리하기로 했습니다", toc: "요청 대기열",
                blocks: [
                  { type: "flow", rows: [{ steps: [s("음성 인식 서버", "자막 완료"), s("요청 받기", "바로 응답"), s("Pub/Sub", "대기열", "strong"), s("진단 처리", "서버마다 최대 50건", "strong")] }] },
                  { type: "text", text: "**처리를 마친 뒤에만 대기열에서 지워**, 서버가 멈춰도 요청이 다시 전달됩니다. 일시적인 오류는 1초, 2초, 4초처럼 간격을 늘려 다시 넣고, 같은 수업의 요청이 겹치면 Redis 잠금을 얻은 하나만 실행합니다." },
                  { type: "table", head: ["저장소", "저장한 내용과 시점"], rows: [
                    ["Redis", "수업별 잠금을 관리하고, **구간 분할·자막 보정 결과는 1분간** 보관합니다."],
                    ["DB", "**지표, 피드백, 복습 문제**를 각 단계가 끝날 때마다 저장합니다."],
                  ] },
                ],
              },
              {
                title: "끝난 단계는 다시 하지 않기로 했습니다", toc: "중간 결과 재사용",
                blocks: [{
                  type: "scenario",
                  prompt: "어디서 멈췄나",
                  options: [
                    { label: "처음 실행", steps: [s("자막 분석", "실행", "strong"), s("피드백 생성", "실행", "strong"), s("문제 생성", "실행", "strong"), s("완료 알림", "실행", "strong")] },
                    { label: "문제 생성에서 실패", steps: [s("자막 분석", "저장된 결과 사용", "muted"), s("피드백 생성", "저장된 결과 사용", "muted"), s("문제 생성", "실행", "strong"), s("완료 알림", "실행", "strong")] },
                    { label: "알림 전에 중단", steps: [s("자막 분석", "저장된 결과 사용", "muted"), s("피드백 생성", "저장된 결과 사용", "muted"), s("문제 생성", "저장된 결과 사용", "muted"), s("완료 알림", "실행", "strong")] },
                  ],
                }],
              },
              {
                title: "LangChain 대신 Spring AI를 골랐습니다", toc: "Spring AI 선택 이유",
                blocks: [
                  { type: "text", text: "AI를 호출하는 단계마다 **DB에서 모델과 프롬프트 설정**을 읽습니다. Spring AI를 통해 OpenAI와 Gemini를 같은 코드로 호출할 수 있어 단계별로 다른 모델을 쓸 수 있습니다." },
                  {
                    type: "table",
                    head: ["비교한 방법", "판단한 이유"],
                    rows: [
                      ["HTTP 직접 호출", "AI 회사마다 인증과 요청·응답 형식을 따로 맞춰야 합니다."],
                      ["LangChain", "Python과 JavaScript용이라 AI 서버를 따로 운영해야 합니다."],
                      ["LangChain4j", "기존 Java 서버에서 모델을 호출할 수 있어 검토했습니다."],
                      ["Spring AI", "기존 수업 서버에 AI 기능을 추가할 때 팀이 쓰던 Spring Boot의 자동 설정과 의존성 주입을 그대로 활용할 수 있었습니다."],
                    ],
                  },
                ],
              },
            ],
          },
          {
            kind: "work",
            points: [
              {
                title: "순서는 지키고, 같은 단계 안에서는 동시에 처리했습니다", toc: "7단계와 구간별 병렬 처리",
                blocks: [
                  { type: "flow", rows: [{ steps: [s("SRT 자막 읽기", "AI 없음"), s("주제별 구간 분할", "gpt-5-mini"), all("자막 보정", ["구간 1", "구간 2", "구간 N"], "gpt-5-mini"), s("지표 계산", "규칙 기반 · AI 없음"), all("피드백 생성", ["구간 1", "구간 2", "구간 N"], "설정한 모델"), all("문제 생성", ["피드백 1", "피드백 2", "피드백 N"], "설정한 모델"), s("완료 알림", "푸시·알림톡 · AI 없음")] }] },
                  { type: "text", text: "단계는 **CompletableFuture**로 잇고, 구간별 AI 호출은 **가상 스레드**에서 동시에 실행했습니다." },
                ],
              },
              {
                title: "AI가 바뀐 문장만 답하게 했습니다", toc: "자막 변경분만 받기",
                blocks: [
                  { type: "samples", items: [
                    { title: "AI에 보내는 자막", lines: ["1 I went to the libary", "2 The weather was nice", "3 I red a book"] },
                    { title: "이전: 자막 전체를 다시 작성", lines: ["1 I went to the library", "2 The weather was nice", "3 I read a book"] },
                    { title: "이후: 바뀐 문장만", lines: ["1 I went to the library", "3 I read a book"], strong: true },
                  ] },
                  { type: "text", text: "문장 번호로 원문과 다시 맞추고, 발화 시각은 서버에 있는 값을 그대로 씁니다." },
                ],
              },
              {
                title: "어떤 오류를 재시도하고 어떤 오류를 건너뛸지 정했습니다", toc: "오류별 재시도",
                blocks: [
                  { type: "scenario", prompt: "어디서 실패했나", options: [
                    { label: "AI 호출", steps: [s("시간 초과·오류"), s("대기열에 다시 넣기", "최대 9회", "strong")] },
                    { label: "형식 검사", steps: [s("JSON이 깨짐"), s("쉼표 복구 후 다시 요청", "최대 3회", "strong")] },
                    { label: "내용 검사", steps: [s("잘못 고친 자막"), s("원래 자막 사용", undefined, "strong")] },
                    { label: "문제 완성", steps: [s("일부 생성 실패"), s("그 문제만 빼고 완성", undefined, "strong")] },
                    { label: "완료 알림", steps: [s("발송 실패"), s("리포트는 완료", "Slack으로 알림", "strong")] },
                  ] },
                  { type: "text", text: "자막이 없는 수업처럼 다시 해도 결과가 같은 오류는 재시도하지 않고 멈춥니다." },
                ],
              },
            ],
          },
          {
            kind: "result",
            points: [{
              title: "학생은 더 빨리 받고, AI 사용량도 줄었습니다", toc: "완료 시간과 토큰",
              blocks: [{ type: "metrics", items: [
                { value: "52.6% 단축", label: "리포트 완료 시간", note: "실제 서비스 기록으로 전후를 비교했습니다." },
                { value: "약 60% 감소", label: "자막 보정 토큰", note: "같은 자막 구간으로 전후를 비교한 평균입니다." },
              ] }],
            }],
          },
        ],
      },
      {
        title: "리포트 정확도",
        sections: [
          {
            kind: "problem",
            points: [
              {
                title: "튜터의 말을 학생의 답으로 읽는 문제도 있었습니다", toc: "학생과 튜터 구분",
                blocks: [
                  { type: "text", text: "학생이 틀린 문장을 튜터가 바로잡으면, 리포트가 튜터의 말을 학생의 답으로 보고 오류를 빠뜨렸습니다." },
                  { type: "table", head: ["말한 사람", "발화", "리포트에서의 역할"], rows: [["학생", "I **go** to the park yesterday.", "평가 대상"], ["튜터", "I **went** to the park yesterday.", "맥락 참고"]] },
                  { type: "text", text: "대화 전체와 함께 학생 ID를 전달해 **학생의 발화만 평가**하도록 했습니다. 수업 중에 고친 표현도 리포트에 남아 다시 연습할 수 있습니다." },
                ],
              },
              {
                title: "이미 잘 쓰는 표현을 다시 복습하라고 추천했습니다", toc: "복습 어휘 선정",
                blocks: [{ type: "text", text: "“stay home”을 맞게 썼는데도 복습 어휘로 골라, 마지막 발화까지 확인하도록 프롬프트를 두 차례 고쳤습니다." }],
              },
            ],
          },
          {
            kind: "decision",
            points: [{
              title: "고칠 때 본 수업만으로 판단하지 않았습니다", toc: "검증용 수업 분리",
              blocks: [{ type: "flow", rows: [{ steps: [s("수정에 쓴 수업", "10건"), s("프롬프트 수정", "두 차례"), s("검증용 수업 추가", "처음 보는 10건", "strong"), s("세 버전", "같은 모델로 답변"), s("비교", "버전 이름 가림", "strong")] }] }],
            }],
          },
          {
            kind: "result",
            points: [{
              title: "검증용 수업에서 나아지지 않아 기존 버전을 유지했습니다", toc: "프롬프트 배포 판단",
              blocks: [
                { type: "table", mobile: "compact", head: ["통과율", "운영 버전", "1차 수정안", "최종 수정안"], rows: [["수정에 쓴 수업", "40%", "**60%**", "40%"], ["검증용 수업", "**70%**", "70%", "60%"]] },
                { type: "text", text: "1차 수정안은 수정에 쓴 수업에서만 통과율이 올랐습니다. 최종 수정안은 튜터가 교정한 표현까지 빼거나 일본어 예문의 뜻을 바꾸기도 해, **두 수정안 모두 배포하지 않았습니다.**" },
              ],
            }],
          },
        ],
      },
    ],
    relatedPosts: ["spring-ai-pipeline-real-world"],
  },
  {
    slug: "cs-automation",
    period: "2026년",
    tech: ["Java", "Spring Boot", "Spring AI", "Python", "LangGraph", "Langfuse"],
    intro: [
      "회원 정보와 FAQ로 답변 초안을 만들고, 행사 정책만으로 답할 수 있는 문의에는 AI가 바로 답합니다. 문의 분류부터 초안 생성과 평가, 상담원에게 넘기는 조건까지 개발했습니다.",
      "문의 정책과 FAQ는 운영팀이 관리하고, 초안은 상담원이 확인해 보냅니다.",
    ],
    parts: [
      {
        title: "상담원을 돕는 초안",
        sections: [
          {
            kind: "problem",
            points: [{
              title: "단순한 문의에도 상담원이 하나씩 답해야 했습니다", toc: "연간 문의 분석",
              blocks: [
                { type: "bars", rows: [{ label: "1년 문의", value: 43, text: "단순 조회와 절차 안내 약 43% · 자동화 후보" }] },
                { type: "note", text: "2026년 7월까지 1년간 접수된 약 2만 2천 건 기준입니다." },
                { type: "text", text: "다만 같은 질문도 수강권 상태에 따라 답이 달라, AI의 답을 어디까지 믿을지 확인해야 했습니다." },
              ],
            }],
          },
          {
            kind: "decision",
            points: [{
              title: "자동 발송보다 상담원의 선택을 먼저 기록했습니다", toc: "상담원 선택 기록",
              blocks: [
                { type: "flow", rows: [{ steps: [s("문의 접수", "저장 후 이벤트 발행"), s("Pub/Sub", "문의 등록과 분리"), { label: "근거 조회", note: "동시에, 최대 3초", parallel: ["회원 정보", "FAQ"] }, s("초안 생성", "문의별 Redis 잠금", "strong"), s("AI 자체 평가", "점수와 근거"), s("상담원 검수", "초안 확인", "strong"), { label: "초안마다 남긴 기록", parallel: ["그대로 발송", "수정 후 발송", "사용 안 함"] }] }] },
                { type: "text", text: "AI가 매긴 점수가 실제로 통하는지 몰라, **그대로 보냈는지 고쳐 보냈는지**부터 초안마다 남겼습니다." },
              ],
            }],
          },
          {
            kind: "result",
            points: [{
              title: "90점 이상인 초안도 약 71%는 고쳐 보냈습니다", toc: "점수와 실제 수정률",
              blocks: [
                { type: "bars", rows: [{ label: "90점 이상", value: 29, text: "그대로 발송 약 29%", remainder: "수정 후 발송 약 71%" }, { label: "90점 미만", value: 7, text: "그대로 발송 약 7%", remainder: "수정 후 발송 약 93%" }] },
                { type: "text", text: "말투만 바꾼 경우도 있지만 점수만으로는 부족하다고 보고, **자동 발송은 문의 유형별로** 정하기로 했습니다." },
                { type: "note", text: "점수는 근거 반영, 답변 충실도, 안전성, 불확실성 표시로 계산했습니다. 초안을 사용해 보낸 답변 약 180건 기준입니다." },
              ],
            }],
          },
        ],
      },
      {
        title: "직접 답하는 문의",
        sections: [
          {
            kind: "decision",
            points: [{
              title: "점수 대신, 회원 이력을 확인해야 하는지로 나눴습니다", toc: "상담원 연결 기준",
              blocks: [{ type: "scenario", prompt: "어떤 문의인가", options: [
                { label: "“환승하면 최대 며칠 연장되나요?”", steps: [s("행사 문의"), s("행사 정책만으로 답할 수 있나?", "예", "strong"), s("자동 답변")] },
                { label: "“제 수강권은 왜 연장되지 않았나요?”", steps: [s("행사 문의"), s("행사 정책만으로 답할 수 있나?", "아니오", "strong"), s("상담원 연결")] },
              ] }],
            }],
          },
          {
            kind: "work",
            points: [
              {
                title: "자주 쓰는 정보는 AI를 거치지 않고 한 번에 조회했습니다", toc: "회원 정보 조회",
                blocks: [{ type: "flow", rows: [
                  { label: "이전", steps: [s("문의"), s("AI", undefined, "strong"), s("조회 1"), s("AI", undefined, "strong"), s("조회 2"), s("AI", undefined, "strong"), s("답변")] },
                  { label: "이후", steps: [s("문의"), all("한 번에 조회", ["수강권", "수업 이력", "결제 내역 등"]), s("AI 한 번", undefined, "strong"), s("답변")] },
                ] }],
              },
              {
                title: "다시 물어본 뒤에도 앞의 질문을 기억하게 했습니다", toc: "추가 질문과 맥락",
                blocks: [
                  { type: "flow", rows: [
                    { label: "첫 질문", steps: [s("연장 한도 문의"), s("문의 유형 판단", "LangGraph에 저장", "strong"), s("“어떤 행사인가요?”")] },
                    { label: "고객 답변", steps: [s("“환승 이벤트요”"), s("환승 혜택 조회", "저장한 유형 복원", "strong"), s("연장 한도 안내")] },
                  ] },
                ],
              },
              {
                title: "모델 대신 규칙을 고쳤습니다", toc: "실패 원인 세 가지",
                blocks: [
                  { type: "text", text: "모델과 추론 강도를 바꿔도 같은 세 문의에서 실패해, **Langfuse 실행 기록**에서 단계별 원인을 찾았습니다." },
                  { type: "table", head: ["문의", "기록에서 찾은 원인", "바꾼 규칙"], mobileLabels: ["원인", "바꾼 규칙"], rows: [
                    ["쿠폰과 연장 혜택", "지급 조건을 찾지 못해 바로 상담원 연결", "혜택 대상과 지급 조건을 따로 확인"],
                    ["환승 시 연장 일수", "‘기간’을 행사 일정으로 분류", "‘며칠 연장’을 먼저 확인"],
                    ["후기 영상 페이백", "행사를 찾지 못해 다시 질문", "영상 편수별 지급 기준으로 안내"],
                  ] },
                ],
              },
            ],
          },
          {
            kind: "result",
            points: [{
              title: "세 문의 모두 답변 기준을 통과했습니다", toc: "수정 후 검증",
              blocks: [
                { type: "text", text: "실제 상담으로 만든 질문으로 전후를 비교하고, 답변 내용과 상담원 연결 여부를 **따로 평가**했습니다." },
                { type: "note", text: "프로모션 상담 에이전트는 2026년 12월 환승 이벤트의 연장 한도 문의까지 1차 개발을 마쳤습니다." },
              ],
            }],
          },
        ],
      },
    ],
    relatedPosts: ["spring-ai-cs-automation"],
  },
  {
    slug: "payment-system",
    period: "2025.03 — 2025.09 · 이후 운영 개선",
    tech: ["Java", "Spring Boot", "MySQL", "PortOne"],
    intro: [
      "포도스피킹의 결제 시스템을 PHP에서 Java·Spring으로 옮길 때 가장 신경 쓴 건 결제와 수강권 발급 사이에 생기는 틈이었습니다. 카드 승인은 끝났는데 수강권이 없다면, 결제부터 다시 시작해도 될까요?",
      "저는 주문과 승인 금액 검증, 수강권 발급, 갱신일 계산, 환불 검증과 중단된 작업의 자동 복구를 맡았습니다. 결제 정책과 정산은 동료와 운영팀이 담당했습니다.",
    ],
    parts: [
      {
        title: "주문과 금액 확인",
        sections: [
          {
            kind: "problem",
            points: [{
              title: "주문번호와 금액을 화면에서 정했습니다", toc: "브라우저에서 만든 주문",
              blocks: [
                { type: "sequence", actors: ["웹", "결제 서버", "PortOne", "DB"], messages: [
                  { from: 0, to: 0, label: "주문번호와 금액 결정", mark: 1 },
                  { from: 0, to: 2, label: "화면이 정한 번호와 금액으로 결제" },
                  { from: 2, to: 1, label: "승인 알림 (같은 알림이 또 올 수 있음)", mark: 3 },
                  { from: 1, to: 2, label: "승인 내역 조회" },
                  { from: 1, to: 3, label: "결제 기록 저장 (비교할 주문이 없음)", mark: 2 },
                ] },
                { type: "table", numbered: true, rows: [
                  ["위변조 위험", "번호와 금액을 브라우저에서 만들어, 중간에 바꿔 보낼 수 있었습니다."],
                  ["늦은 확인", "서버에 주문이 없어, 결제가 끝난 뒤에야 금액을 계산해 맞춰 봤습니다."],
                  ["중복 처리", "같은 승인 알림이 두 번 오면 수강권도 두 번 발급될 수 있었습니다."],
                ] },
              ],
            }],
          },
          {
            kind: "decision",
            points: [{
              title: "서버가 주문을 먼저 만들고, 화면은 받은 번호로만 결제합니다", toc: "서버에서 주문 생성",
              blocks: [
                { type: "sequence", actors: ["웹", "결제 서버", "PortOne", "DB"], messages: [
                  { from: 0, to: 1, label: "상품과 쿠폰 선택" },
                  { from: 1, to: 3, label: "금액 계산, 주문 저장" },
                  { from: 1, to: 0, label: "주문번호와 금액", dashed: true },
                  { from: 0, to: 2, label: "받은 번호로 결제" },
                  { from: 2, to: 1, label: "승인 알림" },
                  { from: 1, to: 2, label: "승인 내역 조회" },
                  { from: 1, to: 1, label: "저장한 주문과 대조" },
                  { from: 1, to: 3, label: "일치할 때만 발급" },
                ] },
                { type: "text", text: "화면에 보인 금액이 서버 계산과 다르면 **주문을 만들지 않고**, 승인된 금액이 주문과 다르면 **수강권을 발급하지 않습니다.**" },
              ],
            }],
          },
        ],
      },
      {
        title: "검증 통합과 중복 방지",
        sections: [
          {
            kind: "problem",
            points: [{ title: "결제 방식마다 검증 코드가 따로 있었습니다", toc: "결제 방식별 검증", blocks: [{ type: "text", text: "구매, 연장, 정기결제 코드가 나뉘어 있어 **정책이 바뀔 때 한 곳을 빠뜨릴 위험**이 있었습니다." }] }],
          },
          {
            kind: "decision",
            points: [{
              title: "승인 검증은 한곳에 모으고, 발급 규칙은 상품별로 나눴습니다", toc: "공통 검증과 발급 규칙",
              blocks: [{
                type: "compare",
                before: { rows: [
                  { steps: [s("구매"), s("PHP 검증·저장")] },
                  { steps: [s("연장"), s("PHP 검증·저장")] },
                  { steps: [s("정기결제"), s("PHP 검증·저장")] },
                ], text: "결제 방식마다 검증과 저장을 따로 했습니다." },
                after: { rows: [{ steps: [{ label: "결제 방식", parallel: ["구매", "연장", "정기결제"] }, s("공통 검증", "금액, 상태, 중복", "strong"), { label: "발급은 따로", parallel: ["새로 발급", "기간 늘리기", "수강권 갱신"] }] }], text: "처음에는 메시지 큐로 나눴지만, 결제만 저장되고 발급이 빠질 수 있어 검증과 발급을 **한 트랜잭션으로** 묶었습니다." },
              }],
            }],
          },
          {
            kind: "work",
            points: [
              {
                title: "결제 요청은 상태를 바꿀 때만 짧게 잠급니다", toc: "결제 버튼 중복 클릭",
                blocks: [
                  { type: "scenario", prompt: "버튼을 연달아 누르면", options: [
                    { label: "첫 번째 요청", steps: [s("결제 요청"), s("주문 상태 변경", "결제 전 → 처리 중 · 짧게 DB 잠금", "strong"), s("결제 진행", "잠금은 이미 풀림")] },
                    { label: "두 번째 요청", steps: [s("결제 요청"), s("주문 상태 확인", "이미 처리 중", "strong"), s("바로 종료", "새로 결제하지 않음", "muted")] },
                  ] },
                  { type: "text", text: "버튼을 연달아 눌러도 **먼저 온 요청만** 결제를 시작하고, 다음 요청은 오래 기다리지 않고 끝납니다." },
                ],
              },
              {
                title: "승인 알림(웹훅)도 상태를 확인해 한 번만 발급합니다", toc: "중복 승인 알림",
                blocks: [
                  { type: "scenario", prompt: "같은 알림이 또 오면", options: [
                    { label: "첫 번째 알림", steps: [s("승인 알림", "승인 내역 조회"), s("주문 상태 변경", "처리 중 → 발급 대기 · 짧게 DB 잠금", "strong"), s("수강권 발급", "저장되면 완료로 변경")] },
                    { label: "다시 온 알림", steps: [s("승인 알림"), s("주문 상태 확인", "이미 완료", "strong"), s("바로 종료", "또 발급하지 않음", "muted")] },
                  ] },
                  { type: "text", text: "한 번 승인된 결제에도 같은 웹훅이 두 번 올 수 있습니다. PortOne에서 승인 내역을 조회한 뒤에 **주문 상태를 바꿀 때만 DB를 잠급니다.** 같은 알림이 다시 와도 이미 발급을 마친 주문이면 그대로 종료합니다." },
                ],
              },
            ],
          },
        ],
      },
      {
        title: "실패한 결제 복구",
        sections: [
          {
            kind: "problem",
            points: [{ title: "구매 기록을 되돌려도 카드 승인은 남습니다", toc: "롤백의 한계", blocks: [{ type: "text", text: "수강권 발급이 실패하면 DB의 구매 기록은 되돌릴 수 있지만, **결제사의 카드 승인과 다음 달 결제 예약**은 그대로 남아 따로 정리해야 했습니다." }] }],
          },
          {
            kind: "decision",
            points: [{
              title: "발급을 재시도할지, 승인을 취소할지 구분했습니다", toc: "발급 재시도와 환불",
              blocks: [
                { type: "text", text: "카드 승인이 확인됐고 일시적인 DB 오류라면 발급만 다시 시도합니다. 발급을 완료할 수 없으면 승인 취소를 요청하고, 응답이 오지 않을 때는 결제사 내역을 확인합니다." },
                { type: "scenario", prompt: "일시적인 DB 문제인가?", options: [
                  { label: "예", steps: [s("수강권 발급 실패"), s("승인은 그대로 두고 발급만 재시도", undefined, "strong")] },
                  { label: "아니오", steps: [s("수강권 발급 실패"), s("승인 취소 요청", undefined, "strong"), s("응답이 없으면", "결제사 내역 확인")] },
                ] },
                { type: "text", text: "환불 알림의 주문번호가 잘려서 오면 **거래 ID, 금액, 상품**을 대조해 어떤 결제인지 찾습니다." },
              ],
            }],
          },
          {
            kind: "work",
            points: [
              {
                title: "마지막으로 확인된 상태에서 결제를 이어갑니다", toc: "상태별 복구",
                blocks: [{ type: "text", text: "화면이 멈춘 것만으로는 결제 성공 여부를 알 수 없습니다. 사용자가 결제 화면에 돌아오면 PortOne 승인 내역과 서버에 남은 주문 상태를 대조합니다." },
                { type: "scenario", prompt: "어디서 멈췄나요?", options: [
                  { label: "결제창에서 끊김", steps: [s("처리 중, 승인 없음"), s("PortOne에 결제 여부 확인", "결제 화면에 있거나 다시 들어올 때", "strong"), s("같은 주문번호로 이어서 결제")] },
                  { label: "승인 알림이 오지 않음", steps: [s("처리 중, 승인됨"), s("PortOne에 결제 여부 확인", "결제 화면에 있거나 다시 들어올 때", "strong"), s("수강권 발급")] },
                  { label: "발급 중 서버가 멈춤", steps: [s("발급 대기, 승인됨"), s("PortOne에 결제 여부 확인", "결제 화면에 있거나 다시 들어올 때", "strong"), s("수강권 다시 발급", "저장하다 만 내용은 되돌림")] },
                ] }],
              },
              {
                title: "구매가 실패하면 다음 달 결제 예약도 자동으로 취소합니다", toc: "다음 달 예약 취소",
                blocks: [
                  { type: "flow", rows: [
                    { label: "구매", steps: [s("결제·수강권 저장", "아직 확정 전"), s("복구 정보 저장", "별도 트랜잭션", "strong"), s("다음 달 결제 예약", "PortOne에 요청"), s("구매 확정")] },
                    { label: "복구", steps: [s("복구 작업", "10초마다 확인"), s("예약 취소", "실패하면 다시 시도", "strong"), s("담당자 확인", "상태가 불분명할 때")] },
                  ] },
                  { type: "text", text: "구매와 같은 트랜잭션에 복구 정보를 저장하면 구매를 되돌릴 때 취소할 예약의 단서까지 사라집니다. 그래서 **복구 기록을 별도 트랜잭션에 먼저 저장**했습니다. 서버가 멈춰도 남은 기록으로 예약 취소를 이어갈 수 있습니다." },
                ],
              },
            ],
          },
          {
            kind: "result",
            points: [{
              title: "주문과 금액이 다르면 발급되지 않고, 중복 저장도 없었습니다", toc: "중복 저장 검증",
              blocks: [
                { type: "text", text: "2026년 11월 결제 완료 내역에서 같은 주문번호가 두 번 저장된 건은 없었습니다. 공통 검증을 한 번 고치면 구매, 연장, 정기결제에 모두 적용됩니다." },
                { type: "text", text: "31일에 시작한 정기결제는 2월에 28일로 당겨져도 3월에는 다시 31일에 결제됩니다." },
              ],
            }],
          },
        ],
      },
    ],
    relatedPosts: ["payment-system-migration-php-to-spring", "payment-system-redesign-sync-api"],
  },
  {
    slug: "ai-agent-workflow",
    period: "2026년",
    tech: ["Slack", "GitHub Apps", "Codex App Server", "Hermes Agent", "SQLite", "Langfuse"],
    intro: [
      "팀원이 Slack에 요청하면 AI가 맥락을 읽고 개발, 코드 리뷰, QA를 이어서 진행합니다. 리뷰 요청 연동과 이슈 추적, 중복 방지, 중단된 QA를 이어 가는 기능을 만들었습니다.",
      "코드를 병합하고 배포할지는 담당자가 결정합니다.",
    ],
    parts: [{
      sections: [
        {
          kind: "problem",
          points: [{
            title: "AI를 써도 요청은 제가 옮기고 있었습니다", toc: "요청 전달의 병목",
            blocks: [{
              type: "compare",
              before: { rows: [{ steps: [s("요청자", "Slack 요청"), s("개발자", "요청을 옮김", "strong"), s("Codex", "분석과 개발"), s("개발자", "결과를 전달", "strong")] }], text: "요청과 결과가 모두 개발자를 거쳤습니다." },
              after: { rows: [{ steps: [s("요청자", "Slack 요청"), s("에이전트", "분석부터 PR까지"), s("담당자", "병합과 배포", "strong")] }], text: "요청은 에이전트가 바로 받고, 담당자가 병합과 배포를 결정합니다." },
            }],
          }],
        },
        {
          kind: "decision",
          points: [
            {
              title: "개발은 한 대화로 잇고, 리뷰는 따로 맡겼습니다", toc: "독립 리뷰",
              blocks: [
                { type: "flow", rows: [
                  { label: "개발 요청", steps: [s("코드 작성"), s("독립 리뷰와 QA"), s("담당자 병합·배포", undefined, "strong")] },
                  { label: "리뷰 요청", steps: [s("기존 코드 지정"), s("독립 리뷰", "수정 없음"), s("의견만 전달", undefined, "strong")] },
                ] },
                { type: "text", text: "단계별로 에이전트를 나눴을 때는 개발 에이전트에 저장소 쓰기 권한이 없어 분석이 끝난 뒤 작업이 멈추기도 했습니다." },
                { type: "text", text: "요청자가 한 대화에서 수정과 테스트까지 이어갈 수 있도록 분석·개발·자체 검증을 한 에이전트에 맡겼습니다. 누락된 적이 있던 **코드 리뷰는 별도 에이전트에 맡겼습니다.**" },
              ],
            },
            {
              title: "개발에는 평소 쓰던 Codex를 Slack에 연결했습니다", toc: "Codex 연결",
              blocks: [
                {
                  type: "exchange",
                  nodes: [s("Slack", "요청과 대화"), s("연결 서버", "Slack 대화와 Codex 대화를 짝지어 기록", "strong"), s("Codex App Server", "분석과 개발 실행")],
                  links: [{ protocol: "WebSocket" }, { protocol: "JSON-RPC" }],
                },
                { type: "text", text: "연결 서버는 Slack과 **WebSocket**으로 통신하고, Codex App Server에는 **JSON-RPC**로 작업을 요청합니다. Codex는 저장소와 개발 도구를 사용해 코드를 수정하고 테스트합니다." },
                { type: "text", text: "개발은 쓰던 지침과 도구를 살리려고 Codex로, 리뷰는 **코드를 쓴 쪽과 분리하려고 Hermes Agent로** 만들었습니다." },
              ],
            },
            {
              title: "직접 부를 때만 답하게 했습니다", toc: "호출 조건",
              blocks: [
                { type: "scenario", prompt: "에이전트를 불렀는가", options: [
                  { label: "예", steps: [s("채널에 글이 올라옴"), s("작업 시작", undefined, "strong")] },
                  { label: "아니오", steps: [s("채널에 글이 올라옴"), s("답하지 않음", undefined, "muted")] },
                ] },
                { type: "text", text: "처음에는 채널의 글에 자동으로 답했지만, 직접 물어볼 때만 답하면 좋겠다는 **팀원의 의견을 받아** 고쳤습니다." },
              ],
            },
          ],
        },
        {
          kind: "work",
          points: [
            {
              title: "중간에 끊겨도 같은 일을 두 번 하지 않게 했습니다", toc: "중복 방지와 QA 재개",
              blocks: [{ type: "table", head: ["상황", "확인하는 것", "예", "아니오"], rows: [
                ["GitHub 이벤트 도착", "처음 받은 이벤트 ID인가?", "처리", "건너뜀"],
                ["응답이 끊김", "조회만 하던 요청인가?", "다시 시도", "자동 재시도 멈춤"],
                ["QA가 중단됨", "제품 코드가 그대로인가?", "이어서 실행", "이어서 실행하지 않음"],
              ] }],
            },
            {
              title: "요청한 사람이 에이전트와 바로 이야기했습니다", toc: "직접 요청",
              blocks: [
                { type: "sequence", actors: ["요청자", "에이전트", "담당자"], messages: [
                  { from: 0, to: 1, label: "문제 설명" },
                  { from: 1, to: 1, label: "원인 분석, 수정, PR 생성" },
                  { from: 2, to: 2, label: "확인과 배포" },
                  { from: 0, to: 0, label: "다운로드 확인" },
                ] },
                { type: "text", text: "관리 화면의 엑셀 다운로드 오류를 요청자가 직접 설명했고, 결과 확인까지 같은 대화에서 이어졌습니다." },
              ],
            },
            {
              title: "누가 어디에 AI를 얼마나 쓰는지 확인합니다", toc: "사용량과 비용",
              blocks: [{ type: "flow", rows: [{ steps: [s("AI 사용", "제품 기능과 개발 작업"), s("Langfuse", "사용량과 비용 기록", "strong"), s("제품별, 구성원별 확인")] }] }],
            },
          ],
        },
        {
          kind: "result",
          points: [{
            title: "첫 답글까지 기다리는 시간이 줄고, AI가 쓴 코드도 대부분 병합됐습니다", toc: "첫 답변과 PR 병합률",
            blocks: [
              { type: "metrics", items: [
                { value: "약 35분 → 약 3분", label: "첫 답글까지 걸린 시간", note: "요청부터 첫 답글까지 걸린 시간의 중앙값입니다." },
                { value: "약 67% 직접 요청", label: "도입 후 요청", note: "개발자를 거치지 않고 에이전트만 부른 비율입니다." },
                { value: "89% 병합", label: "AI가 작성한 PR", note: "담당자가 확인한 뒤 병합했습니다." },
              ] },
              { type: "note", text: "같은 업무 채널 두 곳에서 에이전트 도입 전후 각 2주간의 첫 답글 시간과 직접 요청 비율을 비교했습니다." },
              { type: "note", text: "병합률은 2026년 AI가 작성한 PR 100건 기준이며 실험용 저장소는 제외하고, 10월에 운영을 마친 이전 버전을 포함합니다." },
            ],
          }],
        },
      ],
    }],
    relatedPosts: ["odin-ax-transformation"],
  },
  {
    slug: "stt-mac-studio",
    period: "2026.09",
    tech: ["Go", "MLX", "Mac Studio", "Amazon EKS"],
    intro: [
      "학생과 튜터의 녹음으로 자막을 만들던 클라우드 GPU 서버를 사내 Mac Studio로 대체했습니다. 음성 인식 게이트웨이를 만들어 두 환경의 품질을 비교하고, 실패한 음원만 다시 처리하게 했습니다.",
      "배포 전 검토와 기존 GPU 노드 정리는 동료와 함께했습니다.",
    ],
    parts: [{
      sections: [
        {
          kind: "problem",
          points: [{
            title: "수업 자막을 만드는 데 매달 약 100만 원이 들었습니다", toc: "기존 GPU 비용",
            blocks: [
              { type: "flow", rows: [{ steps: [s("수업 녹음"), s("클라우드 GPU 서버", "월 약 100만 원", "strong"), s("수업 자막")] }] },
              { type: "text", text: "사내에 Mac Studio가 있었지만, 옮기는 동안 자막이 빠질 수 있어 **비용만 보고 바로 옮기기는 어려웠습니다.**" },
            ],
          }],
        },
        {
          kind: "decision",
          points: [
            {
              title: "끝내지 못한 작업은 기존 서버가 이어받게 했습니다", toc: "미처리 작업 인계",
              blocks: [
                { type: "scenario", prompt: "Mac Studio가 끝냈는가", options: [
                  { label: "끝낸 작업", steps: [s("수업 녹음"), s("Mac Studio", "MLX로 음성 인식", "strong"), s("수업 자막")] },
                  { label: "끝내지 못한 작업 (첫날 밤 약 7%)", steps: [s("수업 녹음"), s("Mac Studio", "끝내지 못함", "muted"), s("기존 GPU 서버", "Amazon EKS", "strong"), s("수업 자막")] },
                ] },
                { type: "text", text: "바로 껐다면 자막이 빠질 수 있어, **실패한 음원만 다시 처리**하는 구조를 만든 뒤 종료하기로 했습니다." },
              ],
            },
            {
              title: "품질은 같은 음원으로 비교하고, 실제 수업으로 한 번 더 확인했습니다", toc: "인식 품질 비교",
              blocks: [
                { type: "flow", rows: [{ steps: [s("같은 낭독 음원", "언어별 20개"), { label: "두 환경에서 인식", parallel: ["기존 GPU 서버", "Mac Studio"] }, s("정답과 비교", "오류율 계산"), s("실제 수업 녹음", "자막 형식 확인", "strong")] }] },
                { type: "table", mobile: "compact", head: ["평가 지표", "기존 GPU 서버", "Mac Studio", "차이"], rows: [["영어 단어 오류율", "약 3.4%", "약 3.1%", "**약 0.3%p 감소**"], ["일본어 문자 오류율", "약 4.2%", "약 4.5%", "**약 0.3%p 증가**"]] },
                { type: "note", text: "FLEURS 낭독 음원을 사용했습니다." },
              ],
            },
          ],
        },
        {
          kind: "work",
          points: [
            {
              title: "한쪽이 실패해도 끝난 결과는 다시 사용합니다", toc: "음원별 재시도",
              blocks: [
                {
                  type: "audio-retry", prompt: "음원별 인식 결과",
                  options: ["둘 다 성공", "한쪽만 실패", "재시도도 실패"],
                  source: "게이트웨이가 음원별로 Mac Studio에 인식을 요청하고 결과를 저장합니다.",
                  tracks: ["학생 음원", "튜터 음원"],
                  success: "인식 성공", failure: "인식 실패", reuse: "저장한 결과 재사용", retry: "이 음원만 재시도",
                  merged: "둘 다 성공하면 시간순으로 합쳐 수업 자막 완성",
                  failed: "한쪽 음원 인식에 실패해 자막 생성 중단",
                },
                { type: "text", text: "생성 회차, 음원, 모델 버전이 모두 같을 때만 재사용합니다. 다시 시도해도 한쪽이 실패하면 불완전한 자막을 만들지 않고 실패로 남깁니다." },
              ],
            },
            {
              title: "세 단계로 옮겼습니다", toc: "이전 순서",
              blocks: [{ type: "table", head: ["단계", "Mac Studio", "기존 GPU 서버"], rows: [["먼저 처리", "먼저 처리", "끝내지 못한 작업"], ["품질 확인", "실제 수업 자막 확인", "자동 전환 종료"], ["기존 서버 정리", "모든 작업 처리", "노드 그룹 정리"]] }],
            },
          ],
        },
        {
          kind: "result",
          points: [{
            title: "GPU 서버 없이 수업 자막을 만들고 있습니다", toc: "비용과 처리량",
            blocks: [
              { type: "metrics", items: [
                { value: "월 약 100만 원 절감", label: "GPU 서버 비용", note: "기존 GPU 노드 그룹을 종료했습니다." },
                { value: "월 약 2만 건 처리", label: "음성 인식 작업", note: "사내 Mac Studio가 맡고 있습니다." },
              ] },
              { type: "note", text: "Mac Studio 장비비와 전기료는 포함하지 않았습니다. 처리 건수는 재시도를 제외했습니다." },
              { type: "text", text: "실제 수업에는 사람이 만든 정답 자막이 없어 **수업에서의 오류율은 아직 측정하지 못했습니다.**" },
            ],
          }],
        },
      ],
    }],
  },
  {
    slug: "notification-server",
    period: "2025.05 — 2025.12 · 이후 운영 개선",
    tech: ["Java", "Spring Boot", "Amazon SQS", "Pub/Sub", "DynamoDB"],
    intro: ["채널마다 다른 PHP 파일에 흩어진 발송 코드를 한 서버로 모으고, 예약 발송과 이력 관리를 구현했습니다. 다른 사업부에서도 쓸 수 있도록 동료와 논의해 서비스별로 발신 설정을 나눴습니다."],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "알림 기능에 문제가 생기면 서비스 전체에 영향을 줬습니다", toc: "발송 지연의 영향", blocks: [
          { type: "flow", rows: [{ steps: [s("발송사", "응답이 늦어짐"), s("발송 배치", "응답을 기다림"), s("알림 테이블", "잠긴 상태", "strong"), s("예약·결제", "저장하지 못하고 대기")] }] },
          { type: "text", text: "알림과 예약·결제가 같은 DB를 써서, 발송사 응답이 늦어지면 **예약과 결제까지 멈췄습니다.**" },
        ] }] },
        { kind: "decision", points: [{ title: "알림은 조금 늦어도 되지만, 결제는 멈추면 안 됩니다", toc: "메시지 큐 분리", blocks: [
          { type: "flow", rows: [{ steps: [
            s("예약·결제 서버", "요청만 남기고 계속 처리"),
            s("큐", "Amazon SQS · Pub/Sub", "strong"),
            s("알림 서버", "발송 채널 선택·결과 기록", "strong"),
            { label: "발송", parallel: ["알림톡", "SMS", "이메일", "앱 푸시", "Slack"] },
          ] }] },
          { type: "text", text: "알림 서버는 **DynamoDB**에 예약, 발송 이력, 발신 설정을 저장합니다. 계속 실패하는 요청은 큐에서 따로 분리해 확인합니다." },
          { type: "text", text: "코드만 백엔드로 옮기면 같은 문제가 남아, **백엔드는 큐에 요청만 남기고** 발송은 별도 서버에 맡겼습니다." },
        ] }] },
        { kind: "work", points: [{ title: "한 번만 보내고, 보낼 수 없는 요청은 다시 하지 않습니다", toc: "발송과 재시도 기준", blocks: [{ type: "table", head: ["상황", "확인하는 것", "예", "아니오"], rows: [
          ["예약 시각이 됨", "먼저 ‘처리 중’으로 바꿨는가?", "발송", "건너뜀"],
          ["발송 요청", "보낼 채널이 있는가?", "발송", "재시도 없이 종료"],
          ["발송 실패", "계속 실패하는가?", "따로 모아 확인", "간격을 늘려 재시도"],
        ] }] }] },
        { kind: "result", points: [{ title: "분리한 뒤로 알림 때문에 예약과 결제가 멈춘 일은 없었습니다", toc: "분리 후 결과", blocks: [{ type: "text", text: "예약 발송은 공통 API로 등록하고, 수업이 취소되면 수업 전 알림도 함께 취소합니다." }] }] },
      ],
    }],
    relatedPosts: ["multi-channel-notification-server"],
  },
  {
    slug: "student-experience",
    period: "2026년",
    tech: ["Java", "Spring Boot", "Python", "TypeScript"],
    intro: ["2026년 8월 일본 출시를 지원하기 위해 언어 설정, 다국어 문서 발급, 체험 수업 후 상담방 연결을 개발했습니다. 무료 체험 재신청과 챌린지 미션 제출·검수를 구현하고, 수강권 일시정지는 직접 제안해 만들었습니다."],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "학생의 상황은 다양한데 이용 방법은 한 가지였습니다", toc: "기존 이용 방식", blocks: [{ type: "table", head: ["기능", "당시 방식", "불편한 점"], rows: [["화면과 문서 언어", "한국어 화면, 이미지로 만든 문서", "새 언어를 추가하기 어려움"], ["수강권 일시정지", "고객센터에 요청", "학생이 직접 처리할 수 없음"]] }] }] },
        { kind: "decision", points: [{ title: "학생 정보를 먼저 확인하고 알맞은 기능을 보여주기로 했습니다", toc: "신청 자격 확인", blocks: [{ type: "flow", rows: [{ steps: [s("학생 정보 확인", "언어, 이력, 수강권", "strong"), s("알맞은 화면", "이용할 수 있는 기능"), s("학생이 신청", "앱에서 직접"), s("서버가 다시 확인", "그사이 바뀌었는지", "strong"), s("처리", "결과 안내")] }] }] }] },
        { kind: "work", points: [{ title: "언어 설정부터 수강 관리까지 같은 기준으로 만들었습니다", toc: "학생이 직접 할 수 있는 일", blocks: [{ type: "table", head: ["기능", "확인하는 정보", "학생이 할 수 있는 일"], rows: [
          ["언어와 문서", "언어, 시간대 설정", "고른 언어로 화면과 수강확인증 이용"],
          ["무료 체험 재신청", "신청 이력, 남은 체험권, 결제 이력", "조건이 맞으면 카드에서 바로 신청"],
          ["수강권 일시정지", "남은 일수와 횟수, 예약한 수업", "겹치는 수업을 보고 기간 선택"],
          ["학습 챌린지", "수강권 종류와 남은 기간", "참여 신청과 미션 제출"],
        ] }] }] },
        { kind: "result", points: [{ title: "수강권 일시정지 신청 경로", toc: "직접 신청 비율", blocks: [
          { type: "bars", rows: [{ label: "신청 경로", value: 94.7, text: "학생이 직접 신청 94.7%" }] },
          { type: "note", text: "2026년 11월에 접수한 일시정지 신청 약 490건 기준이며, 접수 후 취소한 건도 포함했습니다." },
        ] }] },
      ],
    }],
    relatedPosts: ["i18n-01-foundation", "i18n-02-language-pack-gcs", "i18n-05-document-render"],
  },
  {
    slug: "cloud-resource-optimization",
    period: "2026년",
    tech: ["GCP", "GKE", "Kubernetes", "OpenTofu"],
    intro: ["서비스를 AWS에서 GCP로 옮긴 뒤, 서비스별로 나뉘어 있던 GKE 노드 그룹을 하나로 합쳤습니다. 사내용 화면부터 핵심 서비스까지 차례로 옮긴 다음, 비어 있는 기존 그룹을 정리했습니다."],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "노드 그룹이 나뉘어 있어 여유분도 그룹마다 따로 남았습니다", toc: "유휴 자원", blocks: [
          { type: "table", mobile: "compact", head: ["노드 그룹", "장비 종류", "노드 수"], rows: [["백엔드", "n2-highmem-2", "2대"], ["프론트엔드", "e2-standard-2", "2대"], ["알림", "n2d-highmem-2", "2대"], ["기존 PHP", "e2-small", "3대"]] },
          { type: "text", text: "알림 그룹은 가장 바쁠 때도 메모리의 약 13%만 썼지만, 남는 자리를 다른 서비스가 쓸 수 없었습니다." },
        ] }] },
        { kind: "decision", points: [{ title: "함께 쓰되, 한 대가 멈춰도 서비스는 이어지게 했습니다", toc: "가용성 확보", blocks: [{ type: "table", rows: [["노드를 몇 대 둘까", "최소 4대로 운영하고, 사용량이 늘면 8대까지 자동으로 확장"], ["노드 한 대가 멈추면", "같은 서비스의 복제본을 서로 다른 노드에 배치"]] }] }] },
        { kind: "work", points: [{ title: "공용 노드 그룹을 만들어 여러 서비스가 나눠 쓰게 했습니다", toc: "공용 노드 배치", blocks: [
          { type: "table", head: ["노드", "배치 예시"], rows: [["노드 1", "백엔드, 웹 화면"], ["노드 2", "백엔드, 알림"], ["노드 3", "PHP, 웹 화면"], ["노드 4", "PHP, 알림"]] },
          { type: "note", text: "운영 공용 노드 그룹은 e2-standard-4이며, 개발·관리용은 따로 유지합니다." },
        ] }] },
        { kind: "result", points: [{ title: "노드 크기를 키워 합치고, 최소 9대를 4대로 줄였습니다", toc: "비용 변화", blocks: [{ type: "metrics", items: [{ value: "35.5% 절감", label: "Compute Engine 비용", note: "노드를 줄이기 전과 후의 평일을 비교했습니다." }] }] }] },
      ],
    }],
    relatedPosts: ["aws-to-gcp-migration", "ecs-to-eks-migration"],
  },
  {
    slug: "student-web-csr",
    period: "2026.11",
    tech: ["React", "TypeScript", "Vite", "Nginx", "Spring Boot"],
    intro: ["학생 웹을 SSR에서 CSR로 전환하면서 100개가 넘는 화면의 주소와 디자인은 그대로 유지했습니다."],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "화면 서버와 백엔드가 일을 나눠 맡아 관리하기 어려웠습니다", toc: "기존 렌더링 구조", blocks: [
          {
            type: "exchange",
            nodes: [s("브라우저", "결과 표시"), s("Next.js 서버", "서버에서 화면 생성", "strong"), s("백엔드 API", "데이터 조회")],
            links: [{ request: "화면 요청", response: "렌더링한 화면" }, { request: "데이터 요청", response: "데이터" }],
          },
          { type: "text", text: "브라우저가 화면을 요청하면 Next.js가 백엔드 API에서 데이터를 받아 **화면을 만들어 브라우저에 돌려줬습니다.** Next.js 서버는 100여 개 화면의 렌더링과 로그인 상태 복구, 결제 후 화면 복귀, 파일 전달을 맡았습니다." },
          { type: "text", text: "기능에 따라 Next.js와 Java 백엔드가 처리를 나눠 맡았습니다. 화면 서버가 실제로 사용한 CPU는 미리 확보한 양의 **약 2%**였습니다." },
        ] }] },
        { kind: "decision", points: [{ title: "SSR로 얻는 이점이 크지 않아, 화면은 브라우저가 만들게 했습니다", toc: "CSR 전환", blocks: [
          { type: "flow", rows: [
            { label: "파일", steps: [s("브라우저", "화면 생성", "strong"), s("Nginx", "완성된 파일만 전달")] },
            { label: "데이터", steps: [s("브라우저", "화면 생성", "strong"), s("백엔드", "데이터, 로그인 상태, 결제 후 복귀")] },
          ] },
          { type: "text", text: "로그인 유지용 토큰은 화면 코드에서 읽지 못하게 하고, 결제 후에는 누구의 주문인지 다시 확인합니다." },
        ] }] },
        { kind: "work", points: [{ title: "보내는 파일을 줄이고, 배포 중에도 화면이 열리게 했습니다", toc: "배포와 캐시", blocks: [{ type: "table", rows: [["JavaScript", "미리 압축"], ["일본어 글꼴", "WOFF2로 변환"], ["캐시", "바뀐 파일만 새로 받음"], ["이전 파일 보관", "열려 있던 화면 유지"]] }] }] },
        { kind: "result", points: [{ title: "요청은 늘었지만 전송량과 서버 자원은 줄었습니다", toc: "전송량과 CPU", blocks: [
          { type: "metrics", items: [{ value: "44.6% 감소", label: "학생 웹 전송량", note: "같은 시간대 기준이며, 요청은 약 10% 늘었습니다." }, { value: "8분의 1", label: "서버가 확보하는 CPU", note: "메모리는 16분의 1로 줄였습니다." }] },
          { type: "text", text: "서버를 늘리는 기준도 **실제 CPU 사용량**으로 바꿨습니다." },
        ] }] },
      ],
    }],
  },
  {
    slug: "data-pipeline",
    period: "2021.01 — 2023.12",
    tech: ["Spring Boot", "Kafka Streams", "Apache Druid", "Kubernetes", "OpenAPI"],
    intro: ["DataSaker는 여러 고객사가 서버와 데이터베이스 상태를 확인하는 SaaS형 모니터링 서비스였습니다. 초기 개발부터 출시까지 참여했습니다. 지표 수집과 가공, 고객사별 사용자 관리와 SSO, 대시보드 API, 쿼리 보고 자동화를 개발했습니다."],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "서버는 제한됐는데 같은 계산을 반복했고, 수집은 메모리 부족으로 멈췄습니다", toc: "중복 계산과 수집 중단", blocks: [{ type: "flow", rows: [{ label: "계산", steps: [s("지표"), all("서비스마다 계산", ["서비스 1", "서비스 2", "서비스 3"])] }, { label: "수집", steps: [s("Kafka"), s("메모리", "기본 설정: 끝까지 쌓임", "strong"), s("수집 중단")] }] }] }] },
        { kind: "decision", points: [{ title: "계산은 한 번만 하고, 메모리는 넘치기 전에 비우기로 했습니다", toc: "메모리 관리", blocks: [
          { type: "flow", rows: [{ label: "계산", steps: [s("지표"), s("계산 한 번", "수집 단계", "strong"), { label: "서비스는 조회만", parallel: ["서비스 1", "서비스 2", "서비스 3"] }] }, { label: "수집", steps: [s("Kafka"), s("메모리", "정한 기준까지만", "strong"), s("파일로 저장", "메모리 비움")] }] },
          { type: "text", text: "데이터 한 건의 크기로 기준을 정하고, 저장 파일이 잘게 나뉘지 않도록 비우는 주기도 맞췄습니다." },
        ] }] },
        { kind: "work", points: [{ title: "수집부터 조회까지 역할을 나눴습니다", toc: "수집과 조회 분리", blocks: [{ type: "flow", rows: [{ steps: [s("지표 수집"), { label: "Kafka Streams", tone: "strong", parallel: ["일반 지표: 공통 형식으로 변환", "DB 활동: PostgreSQL, MySQL, MariaDB"] }, { label: "Apache Druid", tone: "strong", note: "각각 메모리 기준으로 확장", parallel: ["수집", "조회"] }, s("조회 API")] }] }] }] },
        { kind: "result", points: [{ title: "공식 권장 사양의 약 절반으로도 수집을 이어갔습니다", toc: "수집 성능 시험", blocks: [{ type: "metrics", items: [{ value: "초당 45,000건", label: "실시간 수집량", note: "조회 없이 수집만 시험한 결과입니다." }] }] }] },
      ],
    }],
    relatedLinks: [{ title: "Apache Druid 튜닝 기고문", url: "https://ex-em.com/ko/academy/Part.3-Druid" }],
  },
  {
    slug: "k8s-monitoring",
    period: "2020년 · 2024년",
    tech: ["Java", "Spring Boot", "QueryDSL", "MyBatis", "Prometheus", "PostgreSQL"],
    intro: ["Kubernetes 모니터링 제품 CloudMOA를 초기 개발부터 출시까지 함께하며 지표 조회를 개선했습니다. 이후 온프레미스 DB 모니터링 제품에서도 나뉘어 있던 대량 조회를 합쳤습니다."],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "조회할 대상이 늘수록 호출 횟수와 쿼리 크기도 커졌습니다", toc: "호출 수와 쿼리 크기", blocks: [{ type: "flow", rows: [{ label: "CloudMOA", steps: [s("조회 서버"), all("따로 요청", ["지표 1", "지표 2", "지표 N"]), s("Prometheus")] }, { label: "DB 모니터링", steps: [s("조회 서버"), s("나뉜 쿼리 여러 건", "조회할 값을 쿼리에 모두 나열", "strong"), s("DB", "크기 제한")] }] }] }] },
        { kind: "decision", points: [{ title: "요청은 묶고, 긴 값 목록은 DB 안에서 찾게 했습니다", toc: "묶음 조회", blocks: [{ type: "flow", rows: [{ label: "CloudMOA", steps: [s("조회 서버"), s("묶은 요청", "1~3번", "strong"), s("Prometheus")] }, { label: "DB 모니터링", steps: [s("조회 서버"), s("쿼리 하나", "서브쿼리로 값 조회", "strong"), s("DB")] }] }] }] },
        { kind: "work", points: [{ title: "제품마다 필요한 조회 기능을 만들었습니다", toc: "제품별 API", blocks: [{ type: "table", head: ["제품", "조회 개선", "함께 한 일"], rows: [["CloudMOA", "지표 요청 묶기, QueryDSL 도입", "감사 로그, 사용자 그룹 관리"], ["온프레미스 DB 모니터링", "쿼리 통합, 서브쿼리 적용", "DB 분석 기능"], ["ExemOne", "공통 조회 API", "DB 유형과 별칭 정의"]] }] }] },
        { kind: "result", points: [{ title: "호출은 줄고, 많은 데이터도 정한 시간 안에 응답합니다", toc: "조회 성능", blocks: [{ type: "metrics", items: [{ value: "최대 90% 감소", label: "CloudMOA 지표 호출", note: "조회 API는 부하 시험에서 약 50,000 TPS였습니다." }], summary: "온프레미스 DB 모니터링에서 대량 조회 응답 시간을 제품 목표인 **3초 이내**로 맞췄습니다." }] }] },
      ],
    }],
  },
]
