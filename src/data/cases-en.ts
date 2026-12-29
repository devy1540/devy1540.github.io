import type { CaseStudy, FlowStep } from "./cases"

const s = (label: string, note?: string, tone?: FlowStep["tone"]): FlowStep => ({ label, note, tone })
const all = (label: string, parallel: string[], note?: string): FlowStep => ({ label, parallel, note, tone: "strong" })

export const EN_CASES: CaseStudy[] = [
  {
    slug: "ai-diagnostic-pipeline",
    period: "Oct 2025 - Jan 2026 · improved in operation since",
    tech: ["Java", "Spring AI", "Pub/Sub", "Langfuse"],
    intro: [
      "The service offers conversation lessons in which students and tutors talk in English or Japanese. After a lesson, it analyzes what the student said and provides corrective feedback and review exercises.",
      "I restructured the analysis steps and designed the parallel processing and retries. The team started logging AI calls. I connected the missing spans in those traces.",
    ],
    parts: [
      {
        title: "Processing structure",
        sections: [
          {
            kind: "problem",
            points: [{
              title: "One request waited until every AI call had finished", toc: "Sequential calls",
              blocks: [
                { type: "sequence", actors: ["Speech server", "Diagnostics", "AI", "DB"], messages: [
                  { from: 0, to: 1, label: "Subtitles ready", mark: 1 },
                  { from: 1, to: 2, label: "Request feedback on all subtitles", mark: 4 },
                  { from: 2, to: 1, label: "Several feedback items", dashed: true },
                  { from: 1, to: 2, label: "Request one exercise (repeated for feedback items × exercise types)", mark: 2 },
                  { from: 2, to: 1, label: "One exercise", dashed: true },
                  { from: 1, to: 3, label: "Save all results at once", mark: 3 },
                  { from: 1, to: 0, label: "Response", dashed: true },
                ] },
                { type: "table", numbered: true, rows: [
                  ["Backlog under load", "With no queue or concurrency limit, load spiked when lessons ended together."],
                  ["One call at a time", "Each call waited for the previous answer, so one report took about 11 minutes."],
                  ["Starting over", "Results were saved only at the end, so one failed exercise repeated the whole analysis."],
                  ["Unstable answers", "A single large prompt caused omissions and format errors, and changing models required code changes."],
                ] },
              ],
            }],
          },
          {
            kind: "decision",
            points: [
              {
                title: "Accept requests first, then process only as many as we can handle", toc: "Request queue",
                blocks: [
                  { type: "flow", rows: [{ steps: [s("Speech server", "subtitles ready"), s("Accept request", "respond immediately"), s("Pub/Sub", "queue", "strong"), s("Diagnostics", "up to 50 per server", "strong")] }] },
                  { type: "text", text: "Messages are **removed from the queue only after processing**, so a stopped server does not lose requests. Temporary errors are retried after 1, 2, then 4 seconds and so on, and when requests for the same lesson overlap, only the one holding the Redis lock runs." },
                  { type: "table", head: ["Storage", "What we store and when"], rows: [
                    ["Redis", "Manages a per-lesson lock and caches **segment splits and corrected subtitles for one minute**."],
                    ["Database", "Saves **metrics, feedback, and practice exercises** as each stage finishes."],
                  ] },
                ],
              },
              {
                title: "Never repeat a finished step", toc: "Resume on failure",
                blocks: [{ type: "scenario", prompt: "Where did it stop?", options: [
                  { label: "First run", steps: [s("Subtitle analysis", "run", "strong"), s("Feedback", "run", "strong"), s("Exercises", "run", "strong"), s("Notification", "run", "strong")] },
                  { label: "Failed at exercises", steps: [s("Subtitle analysis", "use saved result", "muted"), s("Feedback", "use saved result", "muted"), s("Exercises", "run", "strong"), s("Notification", "run", "strong")] },
                  { label: "Stopped before notification", steps: [s("Subtitle analysis", "use saved result", "muted"), s("Feedback", "use saved result", "muted"), s("Exercises", "use saved result", "muted"), s("Notification", "run", "strong")] },
                ] }],
              },
              {
                title: "Spring AI instead of LangChain", toc: "Why Spring AI",
                blocks: [
                  { type: "text", text: "Each stage that calls AI reads its **model and prompt settings from the database**. Spring AI lets us call OpenAI and Gemini through the same code while choosing a different model for each stage." },
                  { type: "table", head: ["Option", "Reasoning"], rows: [
                    ["Direct HTTP calls", "Authentication and request/response formats must be handled separately for each AI provider."],
                    ["LangChain", "Built for Python and JavaScript, so it needs a separate AI server."],
                    ["LangChain4j", "I considered it because it could call models from our existing Java server."],
                    ["Spring AI", "I could add AI features to our lesson server using the Spring Boot auto-configuration and dependency injection patterns our team already used."],
                  ] },
                ],
              },
            ],
          },
          {
            kind: "work",
            points: [
              {
                title: "Kept the order of steps and ran work within a step concurrently", toc: "Parallel processing",
                blocks: [
                  { type: "flow", rows: [{ steps: [s("Read SRT subtitles", "no AI"), s("Split by topic", "gpt-5-mini"), all("Correct subtitles", ["Segment 1", "Segment 2", "Segment N"], "gpt-5-mini"), s("Compute metrics", "rules only, no AI"), all("Feedback", ["Segment 1", "Segment 2", "Segment N"], "configured model"), all("Exercises", ["Feedback 1", "Feedback 2", "Feedback N"], "configured model"), s("Notify", "push and Kakao AlimTalk, no AI")] }] },
                  { type: "text", text: "Steps are chained with **CompletableFuture**, and AI calls for each segment run concurrently on **virtual threads**." },
                ],
              },
              {
                title: "Had the AI return only the sentences it changed", toc: "Subtitle changes",
                blocks: [
                  { type: "samples", items: [
                    { title: "Subtitles sent to the AI", lines: ["1 I went to the libary", "2 The weather was nice", "3 I red a book"] },
                    { title: "Before: rewrite everything", lines: ["1 I went to the library", "2 The weather was nice", "3 I read a book"] },
                    { title: "After: changed sentences only", lines: ["1 I went to the library", "3 I read a book"], strong: true },
                  ] },
                  { type: "text", text: "Sentence numbers map the answer back to the original, and timestamps come from the values already on the server." },
                ],
              },
              {
                title: "Handled each kind of failure differently", toc: "Retry rules",
                blocks: [
                  { type: "scenario", prompt: "Where did it fail?", options: [
                    { label: "AI call", steps: [s("Timeout or error"), s("Back to the queue", "up to 9 times", "strong")] },
                    { label: "Format check", steps: [s("Broken JSON"), s("Repair commas, then ask again", "up to 3 times", "strong")] },
                    { label: "Content check", steps: [s("Bad subtitle correction"), s("Use the original subtitle", undefined, "strong")] },
                    { label: "Exercises", steps: [s("Some exercises failed"), s("Finish without them", undefined, "strong")] },
                    { label: "Notification", steps: [s("Delivery failed"), s("Report still completes", "alert in Slack", "strong")] },
                  ] },
                  { type: "text", text: "Errors that would repeat anyway, such as a lesson with no subtitles, stop without a retry." },
                ],
              },
            ],
          },
          {
            kind: "result",
            points: [{ title: "Students got reports sooner, with less AI usage", toc: "Time and token use", blocks: [{ type: "metrics", items: [
              { value: "52.6% shorter", label: "Report completion time", note: "Compared before and after using live service records." },
              { value: "About 60% fewer", label: "Subtitle-correction tokens", note: "Average over the same subtitle segments before and after." },
            ] }] }],
          },
        ],
      },
      {
        title: "Report accuracy",
        sections: [
          {
            kind: "problem",
            points: [
              {
                title: "Tutor speech was sometimes read as the student's answer", toc: "Speaker attribution",
                blocks: [
                  { type: "text", text: "When a tutor corrected a student's sentence, the report took the tutor's words as the student's answer and missed the error." },
                  { type: "table", head: ["Speaker", "Utterance", "Role in the report"], rows: [["Student", "I **go** to the park yesterday.", "Evaluated"], ["Tutor", "I **went** to the park yesterday.", "Context only"]] },
                  { type: "text", text: "I passed the student ID along with the full conversation so that **only the student's speech is evaluated**. Expressions corrected during the lesson stay in the report for further practice." },
                ],
              },
              { title: "It recommended expressions students already used well", toc: "Vocabulary selection", blocks: [{ type: "text", text: "“Stay home” was picked as review vocabulary even though it had been used correctly, so I revised the prompt twice to check the final utterance as well." }] },
            ],
          },
          { kind: "decision", points: [{ title: "Did not judge by the lessons used for tuning alone", toc: "Evaluation setup", blocks: [{ type: "flow", rows: [{ steps: [s("Tuning lessons", "10"), s("Revise the prompt", "twice"), s("Add validation lessons", "10 unseen", "strong"), s("Three versions", "answered by the same model"), s("Compare", "version names hidden", "strong")] }] }] }] },
          {
            kind: "result",
            points: [{ title: "No improvement on validation lessons, so the existing version stayed", toc: "Release decision", blocks: [
              { type: "table", mobile: "compact", head: ["Pass rate", "Live version", "First revision", "Final revision"], rows: [["Tuning lessons", "40%", "**60%**", "40%"], ["Validation lessons", "**70%**", "70%", "60%"]] },
              { type: "text", text: "The first revision improved only on the lessons used for tuning. The final revision dropped expressions the tutor had corrected and sometimes changed the meaning of Japanese examples, so **neither revision was released.**" },
            ] }],
          },
        ],
      },
    ],
    relatedPosts: ["spring-ai-pipeline-real-world"],
  },
  {
    slug: "cs-automation",
    period: "2026",
    tech: ["Java", "Spring Boot", "Spring AI", "Python", "LangGraph", "Langfuse"],
    intro: [
      "It drafts replies from member information and FAQs, and the AI answers directly when promotion policy alone is enough. I built inquiry classification, draft generation and evaluation, and the conditions for handing over to a person.",
      "The operations team manages inquiry policies and FAQs, and support agents review drafts before sending them.",
    ],
    parts: [
      {
        title: "Drafts for support agents",
        sections: [
          { kind: "problem", points: [{ title: "Agents answered even simple questions one by one", toc: "Incoming inquiries", blocks: [
            { type: "bars", rows: [{ label: "One year", value: 43, text: "Simple lookups and procedures, about 43%" }] },
            { type: "note", text: "Based on about 22,000 inquiries received in the year up to July 2026." },
            { type: "text", text: "The same question can have different answers depending on the student's pass, so we first had to find out how far to trust the AI." },
          ] }] },
          { kind: "decision", points: [{ title: "Recorded what agents chose before automating delivery", toc: "Agent feedback", blocks: [
            { type: "flow", rows: [{ steps: [s("Inquiry received", "save, then publish event"), s("Pub/Sub", "separate from intake"), { label: "Gather evidence", note: "concurrently, up to 3 s", parallel: ["Member information", "FAQ"] }, s("Draft", "Redis lock per inquiry", "strong"), s("AI self-review", "score and evidence"), s("Agent review", "check the draft", "strong"), { label: "Recorded per draft", parallel: ["Sent as is", "Sent after edits", "Not used"] }] }] },
            { type: "text", text: "We did not know whether the AI's scores meant anything in practice, so we first recorded **whether each draft was sent as is or edited**." },
          ] }] },
          { kind: "result", points: [{ title: "Most drafts were edited, even with high scores", toc: "Scores and edits", blocks: [
            { type: "bars", rows: [{ label: "90 or above", value: 29, text: "As written ≈ 29%", remainder: "After edits ≈ 71%" }, { label: "Below 90", value: 7, text: "As written ≈ 7%", remainder: "After edits ≈ 93%" }] },
            { type: "text", text: "Some edits only changed the tone, but scores alone were not enough, so we decided to choose **automatic replies by inquiry type**." },
            { type: "note", text: "Scores combined use of evidence, completeness, safety, and stated uncertainty. Based on about 180 replies sent using a draft." },
          ] }] },
        ],
      },
      {
        title: "Questions answered directly",
        sections: [
          { kind: "decision", points: [{ title: "Split by whether member history is needed, not by score", toc: "Handoff rules", blocks: [{ type: "scenario", prompt: "What is the question?", options: [
            { label: "“How many days can I extend if I transfer?”", steps: [s("Promotion inquiry"), s("Can policy alone answer it?", "yes", "strong"), s("Automatic reply")] },
            { label: "“Why wasn't my pass extended?”", steps: [s("Promotion inquiry"), s("Can policy alone answer it?", "no", "strong"), s("Hand over to an agent")] },
          ] }] }] },
          { kind: "work", points: [
            { title: "Fetched common information at once, without the AI", toc: "Parallel lookups", blocks: [{ type: "flow", rows: [
              { label: "Before", steps: [s("Inquiry"), s("AI", undefined, "strong"), s("Lookup 1"), s("AI", undefined, "strong"), s("Lookup 2"), s("AI", undefined, "strong"), s("Reply")] },
              { label: "After", steps: [s("Inquiry"), all("Look up at once", ["Passes", "Lesson history", "Payments and more"]), s("One AI call", undefined, "strong"), s("Reply")] },
            ] }] },
            { title: "Remembered the original question after asking a follow-up", toc: "Follow-up questions", blocks: [{ type: "flow", rows: [
              { label: "First question", steps: [s("Asks about extension limit"), s("Classify inquiry", "saved in LangGraph", "strong"), s("“Which promotion?”")] },
              { label: "Customer reply", steps: [s("“The transfer event”"), s("Look up transfer benefits", "saved type restored", "strong"), s("Explain the limit")] },
            ] }] },
            { title: "Changed the rules instead of the model", toc: "Three failure cases", blocks: [
              { type: "text", text: "Changing the model and reasoning effort still failed on the same three inquiries, so I traced the cause of each step in **Langfuse execution records**." },
              { type: "table", head: ["Inquiry", "Cause found in the records", "Changed rule"], mobileLabels: ["Cause", "New rule"], rows: [
                ["Coupon and extension benefits", "Could not find the conditions and handed over at once", "Check eligibility and conditions separately"],
                ["Extension days on transfer", "Read “period” as the event schedule", "Check “how many days” first"],
                ["Review video cashback", "Could not find the promotion and asked again", "Explain the payout by number of videos"],
              ] },
            ] },
          ] },
          { kind: "result", points: [{ title: "All three inquiries met the reply criteria", toc: "Retest results", blocks: [
            { type: "text", text: "I compared before and after with questions based on real support cases, evaluating reply content and handover decisions **separately**." },
            { type: "note", text: "As of December 2026, the first version of the promotion agent covers extension-limit questions for the transfer event." },
          ] }] },
        ],
      },
    ],
    relatedPosts: ["spring-ai-cs-automation"],
  },
  {
    slug: "payment-system",
    period: "Mar 2025 - Sep 2025 · improved in operation since",
    tech: ["Java", "Spring Boot", "MySQL", "PortOne"],
    intro: [
      "I redesigned the payment system while moving it from PHP to Java and Spring. I built payment verification, pass issuance, renewal-date calculation, refund verification, and automatic recovery of interrupted work.",
      "Colleagues and the operations team were responsible for payment policy and settlement.",
    ],
    parts: [
      {
        title: "Verifying orders and amounts",
        sections: [
          { kind: "problem", points: [{ title: "The browser decided the order number and amount", toc: "Client-side orders", blocks: [
            { type: "sequence", actors: ["Web", "Payment server", "PortOne", "DB"], messages: [
              { from: 0, to: 0, label: "Set order number and amount", mark: 1 },
              { from: 0, to: 2, label: "Pay with the browser's number and amount" },
              { from: 2, to: 1, label: "Approval notice (may arrive again)", mark: 3 },
              { from: 1, to: 2, label: "Fetch approval details" },
              { from: 1, to: 3, label: "Save payment (no order to compare)", mark: 2 },
            ] },
            { type: "table", numbered: true, rows: [
              ["Tampering risk", "The number and amount were created in the browser and could be altered in transit."],
              ["Late check", "With no order on the server, the amount was calculated and compared only after payment."],
              ["Duplicate handling", "If the same approval notice arrived twice, the pass could be issued twice."],
            ] },
          ] }] },
          { kind: "decision", points: [{ title: "The server creates the order first, and the browser pays with that number only", toc: "Server-side orders", blocks: [
            { type: "sequence", actors: ["Web", "Payment server", "PortOne", "DB"], messages: [
              { from: 0, to: 1, label: "Choose product and coupon" },
              { from: 1, to: 3, label: "Calculate amount, save order" },
              { from: 1, to: 0, label: "Order number and amount", dashed: true },
              { from: 0, to: 2, label: "Pay with the issued number" },
              { from: 2, to: 1, label: "Approval notice" },
              { from: 1, to: 2, label: "Fetch approval details" },
              { from: 1, to: 1, label: "Compare with saved order" },
              { from: 1, to: 3, label: "Issue only if it matches" },
            ] },
            { type: "text", text: "If the displayed amount differs from the server's calculation, **no order is created**. If the approved amount differs from the order, **no pass is issued.**" },
          ] }] },
        ],
      },
      {
        title: "Shared checks and duplicate prevention",
        sections: [
          { kind: "problem", points: [{ title: "Each payment type had its own verification code", toc: "Separate checks", blocks: [{ type: "text", text: "Purchases, extensions, and subscriptions were handled in separate code, so **a policy change could easily miss one of them**." }] }] },
          { kind: "decision", points: [{ title: "Separated what must be the same from what must differ", toc: "Shared verification", blocks: [{
            type: "compare",
            before: { rows: [{ steps: [s("Purchase"), s("PHP verify and save")] }, { steps: [s("Extension"), s("PHP verify and save")] }, { steps: [s("Subscription"), s("PHP verify and save")] }], text: "Each payment type verified and saved on its own." },
            after: { rows: [{ steps: [{ label: "Payment type", parallel: ["Purchase", "Extension", "Subscription"] }, s("Shared checks", "amount, status, duplicates", "strong"), { label: "Separate issuance", parallel: ["Issue new pass", "Extend period", "Renew pass"] }] }], text: "I first split the work with a message queue, but a payment could be saved without issuing the pass, so checks and issuance now share **one transaction**." },
          }] }] },
          { kind: "work", points: [
            { title: "Payment requests lock only while the status changes", toc: "Repeated clicks", blocks: [
              { type: "scenario", prompt: "When the button is pressed twice", options: [
                { label: "First request", steps: [s("Payment request"), s("Change order status", "unpaid → processing · short DB lock", "strong"), s("Continue payment", "lock already released")] },
                { label: "Second request", steps: [s("Payment request"), s("Check order status", "already processing", "strong"), s("End immediately", "no new payment", "muted")] },
              ] },
              { type: "text", text: "However often the button is pressed, **only the first request** starts a payment, and the next one ends without a long wait." },
            ] },
            { title: "Approval notices (webhooks) also issue a pass only once", toc: "Duplicate webhooks", blocks: [
              { type: "scenario", prompt: "When the same notice arrives again", options: [
                { label: "First notice", steps: [s("Approval notice", "fetch approval details"), s("Change order status", "processing → ready to issue · short DB lock", "strong"), s("Issue pass", "mark complete once saved")] },
                { label: "Repeated notice", steps: [s("Approval notice"), s("Check order status", "already complete", "strong"), s("End immediately", "not issued again", "muted")] },
              ] },
              { type: "text", text: "PortOne can deliver the same webhook twice for a single payment approval. We fetch the approval details **before locking the database** and skip fulfillment if the order is already complete." },
            ] },
          ] },
        ],
      },
      {
        title: "Recovering failed payments",
        sections: [
          { kind: "problem", points: [{ title: "Rolling back a purchase does not undo the card approval", toc: "Rollback limits", blocks: [{ type: "text", text: "If issuing a pass fails, the purchase record in the DB can be rolled back, but **the card approval and next month's scheduled payment** remain with the provider and need separate cleanup." }] }] },
          { kind: "decision", points: [{ title: "Separated failures to retry from failures to refund", toc: "Retry or refund", blocks: [
            { type: "scenario", prompt: "Is it a temporary DB problem?", options: [
              { label: "Yes", steps: [s("Pass issuance failed"), s("Keep the approval and retry issuance only", undefined, "strong")] },
              { label: "No", steps: [s("Pass issuance failed"), s("Request cancellation", undefined, "strong"), s("If there is no response", "check the provider's records")] },
            ] },
            { type: "text", text: "If a refund notice arrives with a truncated order number, the payment is identified by **transaction ID, amount, and product**." },
          ] }] },
          { kind: "work", points: [
            { title: "Interrupted payments continue from their remaining state", toc: "Recovery by status", blocks: [{ type: "scenario", prompt: "Where did it stop?", options: [
              { label: "Payment window closed", steps: [s("Processing, not approved"), s("Ask PortOne about the payment", "while on or returning to the payment page", "strong"), s("Continue with the same order number")] },
              { label: "No approval notice", steps: [s("Processing, approved"), s("Ask PortOne about the payment", "while on or returning to the payment page", "strong"), s("Issue pass")] },
              { label: "Server stopped while issuing", steps: [s("Ready to issue, approved"), s("Ask PortOne about the payment", "while on or returning to the payment page", "strong"), s("Issue pass again", "partial changes rolled back")] },
            ] }] },
            { title: "Next month's scheduled payment is cancelled if the purchase fails", toc: "Renewal cancellation", blocks: [
              { type: "flow", rows: [
                { label: "Purchase", steps: [s("Save payment and pass", "not yet committed"), s("Save recovery record", "separate transaction", "strong"), s("Schedule next payment", "request to PortOne"), s("Commit purchase")] },
                { label: "Recovery", steps: [s("Recovery job", "checks every 10 s"), s("Cancel schedule", "retry on failure", "strong"), s("Manual check", "when the state is unclear")] },
              ] },
              { type: "text", text: "The recovery record survives even if the purchase is rolled back or the server stops." },
            ] },
          ] },
          { kind: "result", points: [{ title: "No pass is issued on a mismatch, and no duplicates were saved", toc: "Checking for duplicates", blocks: [
            { type: "text", text: "No order number was saved twice among payments completed in November 2026. A single fix to the shared checks applies to purchases, extensions, and subscriptions." },
            { type: "text", text: "A subscription that starts on the 31st moves to the 28th in February and returns to the 31st in March." },
          ] }] },
        ],
      },
    ],
    relatedPosts: ["payment-system-migration-php-to-spring", "payment-system-redesign-sync-api"],
  },
  {
    slug: "ai-agent-workflow",
    period: "2026",
    tech: ["Slack", "GitHub Apps", "Codex App Server", "Hermes Agent", "SQLite", "Langfuse"],
    intro: [
      "When a teammate asks in Slack, the AI reads the context and continues through development, code review, and QA. I built the review-request integration, issue tracking, duplicate prevention, and resuming of interrupted QA.",
      "The person in charge decides whether to merge and deploy.",
    ],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "Even with AI, I was still relaying requests", toc: "Manual handoffs", blocks: [{
          type: "compare",
          before: { rows: [{ steps: [s("Requester", "asks in Slack"), s("Developer", "relays the request", "strong"), s("Codex", "analysis and development"), s("Developer", "relays the result", "strong")] }], text: "Requests and results both went through a developer." },
          after: { rows: [{ steps: [s("Requester", "asks in Slack"), s("Agent", "from analysis to PR"), s("Person in charge", "merge and deploy", "strong")] }], text: "The agent takes requests directly, and the person in charge decides on merging and deployment." },
        }] }] },
        { kind: "decision", points: [
          { title: "Development stays in one conversation, and review is separate", toc: "Independent review", blocks: [
            { type: "flow", rows: [
              { label: "Development", steps: [s("Write code"), s("Independent review and QA"), s("Merge and deploy by a person", undefined, "strong")] },
              { label: "Review", steps: [s("Point to existing code"), s("Independent review", "no edits"), s("Comments only", undefined, "strong")] },
            ] },
            { type: "text", text: "When we split the work across agents, development sometimes stalled after analysis because the coding agent lacked write access to the repository." },
            { type: "text", text: "I put one agent in charge of analysis, implementation, and testing so the requester could follow up in the same conversation. Since code review had sometimes been skipped, **I assigned it to a separate agent.**" },
          ] },
          { title: "Connected the Codex we already used to Slack", toc: "Connecting Codex", blocks: [
            {
              type: "exchange",
              nodes: [s("Slack", "requests and conversation"), s("Connector", "maps Slack threads to Codex threads", "strong"), s("Codex App Server", "runs analysis and development")],
              links: [{ protocol: "WebSocket" }, { protocol: "JSON-RPC" }],
            },
            { type: "text", text: "The connector uses **WebSocket** to communicate with Slack and **JSON-RPC** to request work from Codex App Server. Codex uses the repository and development tools to make and test changes." },
            { type: "text", text: "Development uses Codex to keep our existing instructions and tools. Review runs on **Hermes Agent to keep it separate from whoever wrote the code**." },
          ] },
          { title: "Answers only when called", toc: "Mentions", blocks: [
            { type: "scenario", prompt: "Was the agent called?", options: [
              { label: "Yes", steps: [s("Message posted in channel"), s("Start work", undefined, "strong")] },
              { label: "No", steps: [s("Message posted in channel"), s("Stay silent", undefined, "muted")] },
            ] },
            { type: "text", text: "It first replied to channel messages automatically. I changed that after **teammates said** they preferred replies only when asked." },
          ] },
        ] },
        { kind: "work", points: [
          { title: "Interruptions do not repeat the same work", toc: "Retries and QA", blocks: [{ type: "table", head: ["Situation", "Check", "Yes", "No"], rows: [
            ["GitHub event arrives", "Is this event ID new?", "Process", "Skip"],
            ["Response is cut off", "Was it a read-only request?", "Retry", "Stop automatic retries"],
            ["QA is interrupted", "Is the product code unchanged?", "Resume", "Do not resume"],
          ] }] },
          { title: "Requesters talked to the agent directly", toc: "Direct requests", blocks: [
            { type: "sequence", actors: ["Requester", "Agent", "Person in charge"], messages: [
              { from: 0, to: 1, label: "Describe the problem" },
              { from: 1, to: 1, label: "Find the cause, fix, open a PR" },
              { from: 2, to: 2, label: "Check and deploy" },
              { from: 0, to: 0, label: "Confirm the download" },
            ] },
            { type: "text", text: "A requester described an Excel download error in the admin page, and the same conversation continued until the result was confirmed." },
          ] },
          { title: "Tracks who uses AI, where, and how much", toc: "Usage and cost", blocks: [{ type: "flow", rows: [{ steps: [s("AI usage", "product features and development"), s("Langfuse", "records usage and cost", "strong"), s("View by product and member")] }] }] },
        ] },
        { kind: "result", points: [{ title: "First replies came sooner, and most AI-written code was merged", toc: "Response time and PRs", blocks: [
          { type: "metrics", items: [
            { value: "About 35 → 3 min", label: "Time to first reply", note: "Median time from a request to its first reply." },
            { value: "About 67% direct", label: "Requests after adoption", note: "Share that called only the agent, without a developer." },
            { value: "89% merged", label: "PRs written by AI", note: "Merged after a person checked them." },
          ] },
          { type: "note", text: "For both first response time and the share of direct requests, we compared two weeks before and two weeks after adoption in the same two Slack channels." },
          { type: "note", text: "The merge rate covers 100 AI-written PRs in 2026, excluding experimental repositories and including the previous version retired in October." },
        ] }] },
      ],
    }],
    relatedPosts: ["odin-ax-transformation"],
  },
  {
    slug: "stt-mac-studio",
    period: "Sep 2026",
    tech: ["Go", "MLX", "Mac Studio", "Amazon EKS"],
    intro: [
      "I replaced the cloud GPU servers that transcribed student and tutor recordings with an in-house Mac Studio. I built a speech recognition gateway to compare quality between the two and to reprocess only failed audio.",
      "Colleagues shared the pre-release review and the cleanup of the old GPU nodes.",
    ],
    parts: [{
      sections: [
        { kind: "problem", points: [{ title: "Lesson subtitles cost about KRW 1 million a month", toc: "GPU costs", blocks: [
          { type: "flow", rows: [{ steps: [s("Lesson recording"), s("Cloud GPU server", "about KRW 1M a month", "strong"), s("Subtitles")] }] },
          { type: "text", text: "We already had a Mac Studio, but subtitles could go missing during the move, so **cost alone was not enough reason to switch at once.**" },
        ] }] },
        { kind: "decision", points: [
          { title: "The old servers picked up unfinished jobs", toc: "Fallback server", blocks: [
            { type: "scenario", prompt: "Did the Mac Studio finish?", options: [
              { label: "Finished", steps: [s("Lesson recording"), s("Mac Studio", "transcribes with MLX", "strong"), s("Subtitles")] },
              { label: "Unfinished (about 7% on the first night)", steps: [s("Lesson recording"), s("Mac Studio", "did not finish", "muted"), s("Old GPU server", "Amazon EKS", "strong"), s("Subtitles")] },
            ] },
            { type: "text", text: "Switching off immediately could have lost subtitles, so we first built a way to **reprocess only failed audio**." },
          ] },
          { title: "Compared quality on the same audio, then checked real lessons", toc: "Accuracy checks", blocks: [
            { type: "flow", rows: [{ steps: [s("Same read-aloud audio", "20 clips per language"), { label: "Transcribe in both", parallel: ["Old GPU server", "Mac Studio"] }, s("Compare with reference", "error rate"), s("Real lesson recordings", "check subtitle format", "strong")] }] },
            { type: "table", mobile: "compact", head: ["Metric", "Old GPU server", "Mac Studio", "Difference"], rows: [["English word error rate", "about 3.4%", "about 3.1%", "**about 0.3%p lower**"], ["Japanese character error rate", "about 4.2%", "about 4.5%", "**about 0.3%p higher**"]] },
            { type: "note", text: "Measured on FLEURS read-aloud audio." },
          ] },
        ] },
        { kind: "work", points: [
          { title: "Finished results are reused when the other side fails", toc: "Per-track retries", blocks: [
            {
              type: "audio-retry", prompt: "Result per recording",
              options: ["Both succeed", "One fails", "Retry fails"],
              source: "The gateway sends each track to the Mac Studio for transcription and saves each result.",
              tracks: ["Student audio", "Tutor audio"],
              success: "Transcribed", failure: "Transcription failed", reuse: "Reuse saved result", retry: "Retry this track only",
              merged: "Once both tracks succeed, merge them by timestamp to produce the subtitles.",
              failed: "One track is missing. Stop without generating subtitles.",
            },
            { type: "text", text: "Results are reused only when the generation run, audio, and model version all match. If one side still fails after retries, the job is marked as failed instead of producing incomplete subtitles." },
          ] },
          { title: "Moved in three stages", toc: "Migration stages", blocks: [{ type: "table", head: ["Stage", "Mac Studio", "Old GPU server"], rows: [["Go first", "Processes first", "Unfinished jobs"], ["Check quality", "Real lesson subtitles checked", "Automatic fallback ended"], ["Clean up", "Processes everything", "Node group removed"]] }] },
        ] },
        { kind: "result", points: [{ title: "Lesson subtitles are now made without GPU servers", toc: "Cost savings", blocks: [
          { type: "metrics", items: [
            { value: "About KRW 1M saved monthly", label: "GPU server cost", note: "The old GPU node group was shut down." },
            { value: "About 20,000 a month", label: "Speech recognition jobs", note: "Handled by the in-house Mac Studio." },
          ] },
          { type: "note", text: "Mac Studio hardware and electricity costs are not included. Job counts exclude retries." },
          { type: "text", text: "Real lessons have no human-made reference subtitles, so **the error rate in actual lessons has not been measured yet.**" },
        ] }] },
      ],
    }],
  },
  {
    slug: "notification-server",
    period: "May 2025 - Dec 2025 · improved in operation since",
    tech: ["Java", "Spring Boot", "Amazon SQS", "Pub/Sub", "DynamoDB"],
    intro: ["I gathered delivery code scattered across PHP files into one server and built scheduled delivery and history. After discussing it with colleagues, I separated sender settings by service so other business units could use it too."],
    parts: [{ sections: [
      { kind: "problem", points: [{ title: "Notification problems affected the whole service", toc: "Shared failure", blocks: [
        { type: "flow", rows: [{ steps: [s("Provider", "responds slowly"), s("Delivery batch", "waits for a response"), s("Notification table", "locked", "strong"), s("Booking and payment", "cannot save, waits")] }] },
        { type: "text", text: "Notifications shared a DB with booking and payment, so a slow provider **stopped bookings and payments too.**" },
      ] }] },
      { kind: "decision", points: [{ title: "Notifications can be a little late, but payments must not stop", toc: "Message queue", blocks: [
        { type: "flow", rows: [{ steps: [
          s("Booking and payment", "enqueue and continue"),
          s("Queue", "Amazon SQS · Pub/Sub", "strong"),
          s("Notification server", "select a channel and record delivery", "strong"),
          { label: "Delivery", parallel: ["KakaoTalk", "SMS", "Email", "App push", "Slack"] },
        ] }] },
        { type: "text", text: "The notification server stores schedules, delivery history, and sender settings in **DynamoDB**. Requests that keep failing are set aside for review." },
        { type: "text", text: "Moving only the code into the backend would have kept the same problem, so **the backend just leaves a request in the queue** and a separate server delivers it." },
      ] }] },
      { kind: "work", points: [{ title: "Sends once, and does not retry what cannot be sent", toc: "Delivery rules", blocks: [{ type: "table", head: ["Situation", "Check", "Yes", "No"], rows: [
        ["Scheduled time arrives", "Was it first to mark “processing”?", "Send", "Skip"],
        ["Delivery requested", "Is there a channel to use?", "Send", "End without retry"],
        ["Delivery fails", "Does it keep failing?", "Set aside for review", "Retry with longer gaps"],
      ] }] }] },
      { kind: "result", points: [{ title: "Notifications have not stopped bookings or payments since the split", toc: "Service isolation", blocks: [{ type: "text", text: "Scheduled notifications are registered through a shared API, and cancelling a lesson also cancels its reminders." }] }] },
    ] }],
    relatedPosts: ["multi-channel-notification-server"],
  },
  {
    slug: "student-experience",
    period: "2026",
    tech: ["Java", "Spring Boot", "Python", "TypeScript"],
    intro: ["For the August 2026 launch in Japan, I built language settings, multilingual documents, and a link to a support chat after trial lessons. I also built free-trial reapplication and challenge submission and review, and proposed and built self-service pass pausing."],
    parts: [{ sections: [
      { kind: "problem", points: [{ title: "Students' situations varied, but there was only one way to use the service", toc: "User constraints", blocks: [{ type: "table", head: ["Feature", "How it worked", "Inconvenience"], rows: [["Screen and document language", "Korean screens, image-based documents", "Hard to add a language"], ["Pausing a pass", "Ask customer support", "Students could not do it themselves"]] }] }] },
      { kind: "decision", points: [{ title: "Check student information first, then show the right features", toc: "Eligibility checks", blocks: [{ type: "flow", rows: [{ steps: [s("Check student information", "language, history, pass", "strong"), s("Suitable screen", "available features"), s("Student applies", "in the app"), s("Server checks again", "in case anything changed", "strong"), s("Process", "show the result")] }] }] }] },
      { kind: "work", points: [{ title: "Applied the same approach from language settings to pass management", toc: "Self-service flows", blocks: [{ type: "table", head: ["Feature", "Information checked", "What students can do"], rows: [
        ["Language and documents", "Language and time zone settings", "Use screens and certificates in their language"],
        ["Free-trial reapplication", "Application history, remaining trials, payments", "Apply from a card when eligible"],
        ["Pausing a pass", "Remaining days and count, booked lessons", "Choose dates while seeing conflicting lessons"],
        ["Learning challenge", "Pass type and remaining period", "Join and submit missions"],
      ] }] }] },
      { kind: "result", points: [{ title: "How students requested a pass pause", toc: "Adoption", blocks: [
        { type: "bars", rows: [{ label: "Requests", value: 94.7, text: "Made by students, 94.7%" }] },
        { type: "note", text: "Based on about 490 pause requests received in November 2026, including those later cancelled." },
      ] }] },
    ] }],
    relatedPosts: ["i18n-01-foundation", "i18n-02-language-pack-gcs", "i18n-05-document-render"],
  },
  {
    slug: "cloud-resource-optimization",
    period: "2026",
    tech: ["GCP", "GKE", "Kubernetes", "OpenTofu"],
    intro: ["After moving from AWS to GCP, I merged GKE node groups that had been split by service. I moved internal pages first and core services last, then removed the empty groups."],
    parts: [{ sections: [
      { kind: "problem", points: [{ title: "Split node groups left spare capacity in each one", toc: "Unused capacity", blocks: [
        { type: "table", mobile: "compact", head: ["Node group", "Machine type", "Nodes"], rows: [["Backend", "n2-highmem-2", "2"], ["Frontend", "e2-standard-2", "2"], ["Notifications", "n2d-highmem-2", "2"], ["Legacy PHP", "e2-small", "3"]] },
        { type: "text", text: "Even at its busiest, the notification group used only about 13% of its memory, but no other service could use the rest." },
      ] }] },
      { kind: "decision", points: [{ title: "Share nodes, but keep services running if one stops", toc: "Availability", blocks: [{ type: "table", rows: [["How many nodes?", "Run at least 4 and scale automatically up to 8 as usage grows"], ["If one node stops", "Place replicas of the same service on different nodes"]] }] }] },
      { kind: "work", points: [{ title: "Created a shared node group for several services", toc: "Shared node pool", blocks: [
        { type: "table", head: ["Node", "Example placement"], rows: [["Node 1", "Backend, web"], ["Node 2", "Backend, notifications"], ["Node 3", "PHP, web"], ["Node 4", "PHP, notifications"]] },
        { type: "note", text: "The shared production group uses e2-standard-4. Development and management nodes remain separate." },
      ] }] },
      { kind: "result", points: [{ title: "Larger shared nodes cut the minimum from 9 to 4", toc: "Compute costs", blocks: [{ type: "metrics", items: [{ value: "35.5% lower", label: "Compute Engine cost", note: "Compared weekdays before and after reducing nodes." }] }] }] },
    ] }],
    relatedPosts: ["aws-to-gcp-migration", "ecs-to-eks-migration"],
  },
  {
    slug: "student-web-csr",
    period: "Nov 2026",
    tech: ["React", "TypeScript", "Vite", "Nginx", "Spring Boot"],
    intro: ["I moved the student web from SSR to CSR while keeping the URLs and design of more than 100 pages."],
    parts: [{ sections: [
      { kind: "problem", points: [{ title: "Work split between the page server and backend was hard to manage", toc: "Split responsibilities", blocks: [
        {
          type: "exchange",
          nodes: [s("Browser", "displays the page"), s("Next.js server", "renders the page", "strong"), s("Backend API", "retrieves data")],
          links: [{ request: "Page request", response: "Rendered page" }, { request: "Data request", response: "Data" }],
        },
        { type: "text", text: "When the browser requested a page, Next.js fetched the data from the backend API and **returned the rendered page to the browser**. The server rendered over 100 screens, restored sign-in state, handled returns from payment, and served files." },
        { type: "text", text: "Next.js and the Java backend handled different features. The rendering server used **about 2%** of its reserved CPU capacity." },
      ] }] },
      { kind: "decision", points: [{ title: "SSR brought little benefit, so the browser renders the pages", toc: "Client rendering", blocks: [
        { type: "flow", rows: [
          { label: "Files", steps: [s("Browser", "renders pages", "strong"), s("Nginx", "built files only")] },
          { label: "Data", steps: [s("Browser", "renders pages", "strong"), s("Backend", "data, sign-in, return from payment")] },
        ] },
        { type: "text", text: "Page code cannot read the token that keeps users signed in, and the order's owner is checked again after payment." },
      ] }] },
      { kind: "work", points: [{ title: "Sent smaller files and kept pages working during deployments", toc: "Cache and delivery", blocks: [{ type: "table", rows: [["JavaScript", "Compressed in advance"], ["Japanese fonts", "Converted to WOFF2"], ["Cache", "Only changed files are downloaded"], ["Previous files kept", "Open pages keep working"]] }] }] },
      { kind: "result", points: [{ title: "Requests rose, but transfer and server resources fell", toc: "Data transfer and CPU", blocks: [
        { type: "metrics", items: [{ value: "44.6% less", label: "Student web transfer", note: "Same time window; requests rose by about 10%." }, { value: "One eighth", label: "Reserved server CPU", note: "Memory was cut to one sixteenth." }] },
        { type: "text", text: "I also changed the scaling rule to use **actual CPU usage**." },
      ] }] },
    ] }],
  },
  {
    slug: "data-pipeline",
    period: "Jan 2021 - Dec 2023",
    tech: ["Spring Boot", "Kafka Streams", "Apache Druid", "Kubernetes", "OpenAPI"],
    intro: ["DataSaker was a SaaS monitoring service that let customers track server and database health. I worked on it from early development through launch. I built metric collection and processing, per-customer user management and SSO, dashboard APIs, and automated query reports."],
    parts: [{ sections: [
      { kind: "problem", points: [{ title: "Calculations were repeated on limited servers, and ingestion ran out of memory", toc: "Repeated calculations", blocks: [{ type: "flow", rows: [{ label: "Calculation", steps: [s("Metrics"), all("Calculated per service", ["Service 1", "Service 2", "Service 3"])] }, { label: "Ingestion", steps: [s("Kafka"), s("Memory", "default setting: fills up", "strong"), s("Ingestion stops")] }] }] }] },
      { kind: "decision", points: [{ title: "Calculate once, and clear memory before it overflows", toc: "Memory limits", blocks: [
        { type: "flow", rows: [{ label: "Calculation", steps: [s("Metrics"), s("Calculated once", "during ingestion", "strong"), { label: "Services only read", parallel: ["Service 1", "Service 2", "Service 3"] }] }, { label: "Ingestion", steps: [s("Kafka"), s("Memory", "up to a set limit", "strong"), s("Write to file", "memory freed")] }] },
        { type: "text", text: "I set the limit from the size of a single record and adjusted the flush interval so that files would not be split too finely." },
      ] }] },
      { kind: "work", points: [{ title: "Divided roles from ingestion to queries", toc: "Data pipeline", blocks: [{ type: "flow", rows: [{ steps: [s("Collect metrics"), { label: "Kafka Streams", tone: "strong", parallel: ["General metrics: common format", "DB activity: PostgreSQL, MySQL, MariaDB"] }, { label: "Apache Druid", tone: "strong", note: "each scales on memory", parallel: ["Ingestion", "Query"] }, s("Query API")] }] }] }] },
      { kind: "result", points: [{ title: "Kept ingesting on about half the official recommendation", toc: "Ingestion benchmark", blocks: [{ type: "metrics", items: [{ value: "45,000 per second", label: "Real-time ingestion", note: "Measured with ingestion only, without queries." }] }] }] },
    ] }],
    relatedLinks: [{ title: "Apache Druid tuning article (Korean)", url: "https://ex-em.com/ko/academy/Part.3-Druid" }],
  },
  {
    slug: "k8s-monitoring",
    period: "2020 · 2024",
    tech: ["Java", "Spring Boot", "QueryDSL", "MyBatis", "Prometheus", "PostgreSQL"],
    intro: ["I worked on CloudMOA, a Kubernetes monitoring product, from early development to launch and improved its metric queries. I later combined large split queries in an on-premise DB monitoring product."],
    parts: [{ sections: [
      { kind: "problem", points: [{ title: "More targets meant more calls and larger queries", toc: "Query size", blocks: [{ type: "flow", rows: [{ label: "CloudMOA", steps: [s("Query server"), all("Separate requests", ["Metric 1", "Metric 2", "Metric N"]), s("Prometheus")] }, { label: "DB monitoring", steps: [s("Query server"), s("Several split queries", "every value listed in the query", "strong"), s("DB", "size limit")] }] }] }] },
      { kind: "decision", points: [{ title: "Combine requests and look up long value lists inside the DB", toc: "Batching", blocks: [{ type: "flow", rows: [{ label: "CloudMOA", steps: [s("Query server"), s("Combined request", "1 to 3 calls", "strong"), s("Prometheus")] }, { label: "DB monitoring", steps: [s("Query server"), s("One query", "values found by subquery", "strong"), s("DB")] }] }] }] },
      { kind: "work", points: [{ title: "Built the queries each product needed", toc: "Product APIs", blocks: [{ type: "table", head: ["Product", "Query improvement", "Other work"], rows: [["CloudMOA", "Combined metric requests, introduced QueryDSL", "Audit logs, user group management"], ["On-premise DB monitoring", "Combined queries, applied subqueries", "DB analysis features"], ["ExemOne", "Shared query API", "Defined DB types and aliases"]] }] }] },
      { kind: "result", points: [{ title: "Fewer calls, with large data returned within the target time", toc: "Query performance", blocks: [{ type: "metrics", items: [{ value: "Up to 90% fewer", label: "CloudMOA metric calls", note: "The query API reached about 50,000 TPS in load tests." }], summary: "Large queries in the on-premises database monitoring product met the response time target of **3 seconds or less**." }] }] },
    ] }],
  },
]
