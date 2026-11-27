import type { GuidePlaybook } from '../types';
import { buildCompanyGuide, type CompanyBase, type LevelDelta } from './helpers';

const OPENAI_BASE: CompanyBase = {
  company: 'OpenAI',
  asOf: '2026-11',
  calibrationStatus: 'verified',
  sources: [
    'https://www.hellointerview.com/guides/openai',
    'https://openai.com/careers/',
  ],
  behavioralRubric: {
    framework: 'High-Agency Builder & AGI Mission Alignment',
    keySignals: [
      'Extreme ownership & velocity: moves ambiguous problems from prototype to production reliably',
      'Deep technical curiosity: peels back abstractions down to memory, network, or GPU limits',
      'Authentic AGI mission perspective: thoughtful views on scaling, safety guardrails, and deployment impact',
      'Low-ego collaboration: partners closely with research, infra, and safety teams',
    ],
  },
  trackVariants: [
    {
      name: 'Applied / Product vs Infrastructure / Research Engineering',
      description:
        'Applied/Product teams weight practical API/product design, take-home reviews, and real-time streaming; Infra teams weight distributed KV stores, GPU scheduling, and ML serving.',
    },
  ],
  sharedModules: [
    {
      moduleId: 'system-design/problem-breakdowns/chatgpt',
      tier: 'must-know',
      whyAsked: 'Direct OpenAI flagship architecture covering SSE token streaming, KV-cache routing, and tiered quotas.',
    },
    {
      moduleId: 'system-design/in-a-hurry/key-technologies',
      tier: 'must-know',
      whyAsked: 'Anchors storage, queue, and cache tradeoff justifications under high throughput.',
    },
    {
      moduleId: 'ai-coding/fundamentals/planning-your-approach',
      tier: 'must-know',
      whyAsked: 'OpenAI coding rounds demand high-volume, modular, maintainable production code.',
    },
    {
      moduleId: 'ai-coding/patterns/data-structure-design',
      tier: 'must-know',
      whyAsked: 'Mirrors OpenAI practical prompts like serializable KV stores, resumable iterators, and credit trackers.',
    },
    {
      moduleId: 'behavioral/course/answering-ai-questions',
      tier: 'must-know',
      whyAsked: 'Prepares authentic reasoning for "Why OpenAI" and AGI safety/deployment questions.',
    },
  ],
};

const OPENAI_DELTAS: LevelDelta[] = [
  {
    slug: 'openai/l4',
    level: 'L4 (SWE — Senior-Caliber Scope)',
    defaultLevelBar: 'mid',
    summary:
      'OpenAI L4 aligns roughly with a strong Big Tech L5: heavy practical coding volume (custom data structures / take-home review), real-world System Design, and a rigorous Project Deep Dive.',
    roundFocus: [
      'Practical Heavy-Implementation Coding (KV Store / Iterators)',
      'System Design (Streaming / Distributed Product)',
      'Project Deep Dive (or Take-Home Extension)',
      'Mission & Behavioral Alignment',
    ],
    priorityTracks: ['ai-coding', 'system-design', 'code', 'behavioral'],
    loopStages: [
      {
        name: 'Practical Implementation Coding (1–2 Rounds)',
        roundType: 'ai-coding',
        durationMin: 60,
        count: '1–2 rounds (+ screen or take-home)',
        format:
          'High-volume production-style coding (e.g., serializable KV store, resumable iterator, in-memory credit ledger) judged on modularity, edge cases, and tests.',
        gradingSignals: [
          'Writes clean, readable, modular code another engineer could immediately maintain',
          'Handles tricky serialization/edge cases and writes thorough test cases',
        ],
        redFlags: [
          'Hacky single-function scripts or ignoring error handling/edge cases',
          'Slow typing/over-thinking trivial syntax',
        ],
      },
      {
        name: 'System Design',
        roundType: 'system-design',
        durationMin: 60,
        count: '1 round',
        format:
          'Real-world product or AI-infra architecture probing streaming, rate limits, batching, and failure states.',
        gradingSignals: [
          'Anchors design in crisp requirements, sizing math, and clean API/data models',
          'Addresses GPU/latency constraints, backpressure, and moderation hooks',
        ],
        redFlags: [
          'Generic CRUD diagrams that ignore streaming or compute-cost bottlenecks',
        ],
      },
      {
        name: 'Project Deep Dive',
        roundType: 'project-deep-dive',
        durationMin: 45,
        count: '1 round',
        format:
          'Granular walkthrough of a complex production system you built, drilling into bugs, tradeoffs, and bottlenecks.',
        gradingSignals: [
          'True mastery of implementation details, telemetry, and postmortem lessons',
        ],
        redFlags: [
          'Vague high-level summaries unable to answer low-level technical follow-ups',
        ],
      },
      {
        name: 'Mission & Behavioral',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Tests high-agency shipping culture, handling fast-changing priorities, and authentic AGI mission alignment.',
        gradingSignals: [
          'Demonstrates bias for shipping safely in high-velocity, ambiguous teams',
        ],
        redFlags: [
          'Generic "AI is cool" answers or preference for slow bureaucratic consensus',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/api-design',
        tier: 'must-know',
        whyAsked: 'Covers streaming endpoints, idempotency keys, and pagination contracts.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-rate-limiter',
        tier: 'must-know',
        whyAsked: 'Token-per-minute (TPM) and RPM rate limiting is central to OpenAI API infra.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/ticketmaster',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 authored benchmark practicing contention control and SSE queues.',
      },
      {
        moduleId: 'code/two-pointers/trapping-rain-water',
        tier: 'high-frequency',
        whyAsked: 'Wave 1 coding module testing crisp invariant proof and boundary hygiene.',
      },
      {
        moduleId: 'ai-coding/problem-breakdowns/inventory-packer',
        tier: 'high-frequency',
        whyAsked: 'Representative multi-constraint stateful implementation exercise.',
      },
    ],
  },
  {
    slug: 'openai/l5',
    level: 'L5 (Senior / Staff-Caliber Scope)',
    defaultLevelBar: 'senior',
    summary:
      'OpenAI L5 operates at Staff-level expectations: deep distributed / ML-inference System Design, heavy practical coding, and an authoritative Project Deep Dive proving autonomous direction.',
    roundFocus: [
      'Distributed / ML-Infra System Design (GPU & Streaming Scale)',
      'Practical Systems Coding',
      'Project Deep Dive (Staff Ownership)',
      'Leadership & AGI Mission Alignment',
    ],
    priorityTracks: ['system-design', 'ml-system-design', 'ai-coding', 'behavioral'],
    loopStages: [
      {
        name: 'System Design & ML/LLM Infrastructure',
        roundType: 'ml-system-design',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Ambiguous high-scale systems (ChatGPT-scale inference, vector retrieval, training/eval pipelines) probing GPU utilization, batching, and hardware limits.',
        gradingSignals: [
          'Drives ambiguous requirements to concrete compute/memory/network bottlenecks',
          'Reasons fluently about KV-cache affinity, continuous batching, and safety guardrails',
          'Outlines phased execution milestones and build-vs-buy tradeoffs',
        ],
        redFlags: [
          'Treats LLM/ML infra like stateless web microservices without GPU/memory math',
        ],
      },
      {
        name: 'Practical Systems Coding',
        roundType: 'ai-coding',
        durationMin: 60,
        count: '1–2 rounds',
        format:
          'Clean, production-grade implementation of custom data structures, concurrent utilities, or stateful services.',
        gradingSignals: [
          'Leaves time to refactor cleanly, structure tests, and articulate design tradeoffs',
        ],
        redFlags: [
          'Brittle code or neglecting concurrency/serialization edge cases',
        ],
      },
      {
        name: 'Project Deep Dive (Ownership & Impact)',
        roundType: 'project-deep-dive',
        durationMin: 60,
        count: '1 round',
        format:
          'Evaluates how you carved out ambiguous technical direction, resolved hard failures, and led cross-functional peers.',
        gradingSignals: [
          'Proves autonomous technical leadership and deep systems debugging credibility',
        ],
        redFlags: [
          'Executed someone else’s spec without shaping architecture (down-levels to L4)',
        ],
      },
      {
        name: 'Leadership & Mission Behavioral',
        roundType: 'behavioral',
        durationMin: 45,
        count: '1 round',
        format:
          'Probes cross-team leadership, extreme ambiguity, and nuanced views on AGI safety and deployment.',
        gradingSignals: [
          'Balances rapid iteration with principled safety and reliability standards',
        ],
        redFlags: [
          'Narrow team focus or shallow mission engagement',
        ],
      },
    ],
    levelModules: [
      {
        moduleId: 'system-design/core-concepts/consistent-hashing',
        tier: 'must-know',
        whyAsked: 'Models sticky GPU worker routing, KV-cache locality, and shard rebalancing.',
      },
      {
        moduleId: 'system-design/deep-dives/vector-databases',
        tier: 'must-know',
        whyAsked: 'HNSW/IVF vector retrieval, embedding indexing, and hybrid filtering.',
      },
      {
        moduleId: 'ml-system-design/core-concepts/embeddings',
        tier: 'high-frequency',
        whyAsked: 'Core representation and retrieval quality fundamentals for applied AI/RAG.',
      },
      {
        moduleId: 'ml-system-design/problem-breakdowns/harmful-content',
        tier: 'role-specific',
        whyAsked: 'Connects moderation pipelines and real-time safety classifiers to LLM serving.',
      },
      {
        moduleId: 'system-design/problem-breakdowns/distributed-cache',
        tier: 'high-frequency',
        whyAsked: 'Covers semantic/prompt caching, stampede prevention, and eviction policies.',
      },
    ],
  },
];

export const OPENAI_GUIDES: GuidePlaybook[] = OPENAI_DELTAS.map((delta) =>
  buildCompanyGuide(OPENAI_BASE, delta)
);
