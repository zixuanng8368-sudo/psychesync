"use client";

import RichTextEditor from "@/components/tiptap-editor/rich-text-editor";
import { useForm, Controller } from "react-hook-form";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

// const initialContent = {
//   type: "doc",
//   content: [
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 1,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Engineering Resilient Distributed Systems: A Modern Architecture Manual",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Designing software systems capable of operating at global scale demands a fundamental transition from monolithic intuition toward decentralized resilience. In contemporary application architecture, failure is not an anomaly to be avoided at all costs; it is an inevitable runtime certainty that must be gracefully absorbed. When engineers construct systems under the assumption that networks will degrade, disk operations will stall, and third-party dependencies will intermittently fail, the resulting architecture becomes inherently self-healing, adaptive, and resilient under unpredictable loads.",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Historically, traditional engineering workflows relied on ",
//         },
//         {
//           type: "text",
//           marks: [
//             {
//               type: "strike",
//             },
//           ],
//           text: "monolithic deployments and synchronous inter-process calls",
//         },
//         {
//           type: "text",
//           text: " as standard operating procedure. Today, modern distributed architecture prioritizes decoupled domain boundaries, asynchronous messaging queues, and state isolation. By eliminating tight coupling across critical execution paths, systems maintain high availability even when downstream services experience total outages.",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 2,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Foundational Architectural Principles",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Building scalable software requires a systematic adherence to core operational principles. These guidelines dictate how data flows across service boundaries, how distributed state remains synchronized, and how failure domains are strictly segregated.",
//         },
//       ],
//     },
//     {
//       type: "blockquote",
//       content: [
//         {
//           type: "paragraph",
//           attrs: {
//             textAlign: "left",
//           },
//           content: [
//             {
//               type: "text",
//               text: '"A distributed system is one in which the failure of a computer you didn\'t even know existed can render your own computer unusable. Resilient systems are deliberately constructed to survive that exact scenario through radical isolation and graceful degradation."',
//             },
//           ],
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Every tier in an architecture—from ingress load balancers and reverse proxies down to transaction databases and caching clusters—must maintain explicit boundaries. When boundaries are blurred, latency spikes in one subsystem cascade across the entire infrastructure, producing catastrophic outages.",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 2,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Data Consistency and Storage Strategies",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Decentralizing persistence is one of the most critical steps in modern software engineering. While shared relational databases simplify initial feature delivery, they inevitably turn into insurmountable operational bottlenecks as traffic scales exponentially.",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 3,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Database Partitioning and Event Sourcing",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "To prevent database contention under heavy write throughput, applications must shift toward event-driven persistence models. Rather than mutating a single database row repeatedly, state transitions are committed as an append-only log of immutable domain events.",
//         },
//       ],
//     },
//     {
//       type: "bulletList",
//       content: [
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Immutable Event Logs:",
//                 },
//                 {
//                   type: "text",
//                   text: " Every domain event is recorded sequentially, providing an undeniable audit trail and enabling effortless temporal querying across historical states.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Optimistic Concurrency Control:",
//                 },
//                 {
//                   type: "text",
//                   text: " Write conflicts are detected and resolved using monotonic version tokens such as ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "version_id",
//                 },
//                 {
//                   type: "text",
//                   text: " or ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "etag",
//                 },
//                 {
//                   type: "text",
//                   text: " without taking long-lived table locks.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Materialized Query Views:",
//                 },
//                 {
//                   type: "text",
//                   text: " Read operations query dedicated projections pre-computed from the event stream, allowing lightning-fast access without complex multi-table joins.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Eventual Consistency Guarantees:",
//                 },
//                 {
//                   type: "text",
//                   text: " Asynchronous event handlers process incoming domain notifications independently, ensuring background operations never block real-time client interactions.",
//                 },
//               ],
//             },
//           ],
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 2,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Managing Concurrency and Network Latency",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Network interactions across microservice topologies introduce non-deterministic latency and intermittent packet drops. Engineers must employ defensive programming patterns at every client and server boundary.",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 3,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Fault-Tolerant Communication Patterns",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "When communicating across distributed nodes, synchronous requests must be wrapped with protective middleware to isolate transient failures. The following sequential workflow illustrates how an enterprise gateway safely routes outgoing traffic:",
//         },
//       ],
//     },
//     {
//       type: "orderedList",
//       attrs: {
//         start: 1,
//         type: null,
//       },
//       content: [
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Token Verification:",
//                 },
//                 {
//                   type: "text",
//                   text: " Validate incoming authentication headers and inspect user claims against a distributed cryptographic store before forwarding downstream.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Circuit Breaker Evaluation:",
//                 },
//                 {
//                   type: "text",
//                   text: " Intercept the outbound request to verify whether the target endpoint is in an ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "OPEN",
//                 },
//                 {
//                   type: "text",
//                   text: ", ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "HALF-OPEN",
//                 },
//                 {
//                   type: "text",
//                   text: ", or ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "CLOSED",
//                 },
//                 {
//                   type: "text",
//                   text: " state based on rolling error thresholds.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Exponential Backoff Dispatch:",
//                 },
//                 {
//                   type: "text",
//                   text: " Attempt network execution with jittered delays to prevent the thundering herd problem when services recover from temporary throttling.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Fallback Invocation:",
//                 },
//                 {
//                   type: "text",
//                   text: " If consecutive timeouts exceed configured threshold limits, return a cached baseline payload or trigger an asynchronous background retry worker.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Distributed Trace Emission:",
//                 },
//                 {
//                   type: "text",
//                   text: " Inject standardized correlation identifiers like ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "x-correlation-id",
//                 },
//                 {
//                   type: "text",
//                   text: " and ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "traceparent",
//                 },
//                 {
//                   type: "text",
//                   text: " to preserve complete observability across distributed hops.",
//                 },
//               ],
//             },
//           ],
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 2,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Implementing Asynchronous Background Pipelines",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Offloading non-critical tasks from user-facing HTTP request-response cycles is fundamental to maintaining sub-millisecond response times. Processing tasks like image compression, email notifications, and statistical aggregations must happen asynchronously.",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "TypeScript",
//         },
//       ],
//     },
//     {
//       type: "codeBlock",
//       attrs: {
//         language: null,
//       },
//       content: [
//         {
//           type: "text",
//           text: "interface TaskPayload {\n  readonly taskId: string;\n  readonly payload: Record<string, unknown>;\n  readonly maxRetries: number;\n}\n\nasync function processTask(task: TaskPayload): Promise<void> {\n  const { taskId, payload, maxRetries } = task;\n  let attempt = 0;\n\n  while (attempt < maxRetries) {\n    try {\n      await executeJob(taskId, payload);\n      return;\n    } catch (error) {\n      attempt += 1;\n      if (attempt >= maxRetries) {\n        await routeToDeadLetterQueue(taskId, error);\n      }\n    }\n  }\n}\n",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 4,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Dead Letter Queue Management",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "When background execution permanently fails after exceeding its retry ceiling, tasks must never simply disappear from the pipeline. Diverting unprocessable events into a dedicated dead letter queue (",
//         },
//         {
//           type: "text",
//           marks: [
//             {
//               type: "code",
//             },
//           ],
//           text: "DLQ",
//         },
//         {
//           type: "text",
//           text: ") allows developers to inspect failed payloads, patch underlying bugs, and safely replay the messages without data loss.",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 2,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Observability, Telemetry, and Incident Response",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Maintaining visibility into hundreds of running microservice containers requires robust telemetry pipelines that aggregate logs, traces, and metrics in real time.",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 3,
//       },
//       content: [
//         {
//           type: "text",
//           text: "The Three Pillars of Modern Observability",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Comprehensive system insight depends on three core dimensions of operational telemetry:",
//         },
//       ],
//     },
//     {
//       type: "bulletList",
//       content: [
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Structured JSON Logging:",
//                 },
//                 {
//                   type: "text",
//                   text: " Emitting structured metadata instead of plain strings ensures log pipelines can index, filter, and alert on specific fields like ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "user_id",
//                 },
//                 {
//                   type: "text",
//                   text: " or ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "status_code",
//                 },
//                 {
//                   type: "text",
//                   text: ".",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Distributed Tracing:",
//                 },
//                 {
//                   type: "text",
//                   text: " Propagating trace context across disparate services enables visualization of the entire execution lifespan of a transaction through waterfall flame graphs.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "High-Cardinality Metrics:",
//                 },
//                 {
//                   type: "text",
//                   text: " Gathering dimensional time-series data such as ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "http_requests_total",
//                 },
//                 {
//                   type: "text",
//                   text: " allows real-time calculation of percentile latencies (",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "p95",
//                 },
//                 {
//                   type: "text",
//                   text: ", ",
//                 },
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "code",
//                     },
//                   ],
//                   text: "p99",
//                 },
//                 {
//                   type: "text",
//                   text: ").",
//                 },
//               ],
//             },
//           ],
//         },
//       ],
//     },
//     {
//       type: "blockquote",
//       content: [
//         {
//           type: "paragraph",
//           attrs: {
//             textAlign: "left",
//           },
//           content: [
//             {
//               type: "text",
//               marks: [
//                 {
//                   type: "italic",
//                 },
//               ],
//               text: "Proactive alerting based on Service Level Objectives (SLOs) and customer-facing error budgets is significantly more effective than reacting to low-level CPU and memory thresholds.",
//             },
//           ],
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 2,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Security Hardening and Defense in Depth",
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Zero-trust architecture mandates that network perimeter security is insufficient on its own. Every service must independently authenticate, authorize, and encrypt all communication channels.",
//         },
//       ],
//     },
//     {
//       type: "heading",
//       attrs: {
//         textAlign: "left",
//         level: 4,
//       },
//       content: [
//         {
//           type: "text",
//           text: "Production Deployment Checklist",
//         },
//       ],
//     },
//     {
//       type: "orderedList",
//       attrs: {
//         start: 1,
//         type: null,
//       },
//       content: [
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Mutual TLS Enforcement:",
//                 },
//                 {
//                   type: "text",
//                   text: " Enforce cryptographic identity verification on all east-west traffic between microservices using rotating certificates.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Least-Privilege Role Policies:",
//                 },
//                 {
//                   type: "text",
//                   text: " Restrict database and storage credentials so services only access the explicit tables and object buckets necessary for their domain.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Automated Vulnerability Scanning:",
//                 },
//                 {
//                   type: "text",
//                   text: " Integrate container and dependency security audits into every continuous integration pipeline to catch critical vulnerabilities before staging.",
//                 },
//               ],
//             },
//           ],
//         },
//         {
//           type: "listItem",
//           content: [
//             {
//               type: "paragraph",
//               attrs: {
//                 textAlign: "left",
//               },
//               content: [
//                 {
//                   type: "text",
//                   marks: [
//                     {
//                       type: "bold",
//                     },
//                   ],
//                   text: "Secret Isolation:",
//                 },
//                 {
//                   type: "text",
//                   text: " Remove all plaintext configuration files, ensuring keys and connection strings are injected dynamically at runtime from an encrypted secret engine.",
//                 },
//               ],
//             },
//           ],
//         },
//       ],
//     },
//     {
//       type: "paragraph",
//       attrs: {
//         textAlign: "left",
//       },
//       content: [
//         {
//           type: "text",
//           text: "Engineering high-performance distributed architectures is an ongoing discipline of balance. By combining event-driven data flow, isolated microservices, and continuous telemetry pipelines, organizations can build robust software platforms that scale gracefully to meet massive global demand while maintaining unbroken service reliability.",
//         },
//       ],
//     },
//   ],
// };

const initialContent = {
  type: "doc",
  content: [
    {
      type: "paragraph",
    },
  ],
};

const formSchema = z.object({
  content: z.object({
    type: z.string(),
    content: z.array(z.any()),
  }),
});

type FormValues = z.infer<typeof formSchema>;

export default function TestPage() {
  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: {
      content: initialContent,
    },
  });

  const onSubmit = (data: FormValues) => {
    console.log("Submitted data: ", data.content);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Tiptap + React Hook Form</h1>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Controller
          name="content"
          control={control}
          render={({ field, fieldState }) => (
            <>
              <RichTextEditor
                initialContent={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
              {fieldState.error && (
                <p className="text-sm text-destructive">Invalid content.</p>
              )}
            </>
          )}
        />

        <button
          type="submit"
          className="mt-4 rounded-md bg-primary px-4 py-2 text-primary-foreground"
        >
          Submit
        </button>
      </form>
    </div>
  );
}
