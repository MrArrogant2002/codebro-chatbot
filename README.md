# CodeBro Chatbot

A coding-help chatbot built with Next.js that runs a small open model through Hugging Face Transformers.js. No paid API is needed.

## How it works

- `src/app/api/chat/route.ts` receives the chat message.
- `src/lib/ai-model.ts` loads `HuggingFaceTB/SmolLM2-135M-Instruct` with Transformers.js the first time it is needed, then reuses it.
- `src/lib/validation.ts` validates input with Zod.
- `src/lib/rate-limiter.ts` allows 10 requests per minute per client.
- `src/components/ChatInterface.tsx` is the chat UI, built with shadcn/ui components and wrapped in an error boundary.

SmolLM2-135M is a very small model. It is fast and free to run, but its answers are basic.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The first message takes longer while the model downloads.

## Tech stack

Next.js · TypeScript · Tailwind CSS · shadcn/ui (Radix) · Transformers.js · Zod
