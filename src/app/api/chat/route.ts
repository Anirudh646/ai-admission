import { StreamingTextResponse } from 'ai';
import { answerAdmissionQueryStream } from '@/ai/flows/answer-admission-queries';

export const maxDuration = 30;

function createStream(text: string) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });
  return new StreamingTextResponse(stream);
}

export async function POST(req: Request) {
  try {
    const { messages, data } = await req.json();
    const language = data?.language || 'en';

    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Messages are missing' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (messages[0].content.startsWith('ACTION_INITIAL_MESSAGE:')) {
        const initialQuery = messages[0].content.replace('ACTION_INITIAL_MESSAGE:', '').trim();
        messages[0].content = initialQuery;
    }

    const genkitStream = await answerAdmissionQueryStream({
        history: messages,
        language,
    });
    
    const encoder = new TextEncoder();
    const webStream = new ReadableStream({
        async pull(controller) {
            for await (const chunk of genkitStream) {
                if (chunk.answer) {
                  controller.enqueue(encoder.encode(chunk.answer));
                }
            }
            controller.close();
        },
    });

    return new StreamingTextResponse(webStream);

  } catch (error: any) {
    console.error('[Chat API Error]', error);
    const errorMessage = error.cause?.message || error.message || "I'm sorry, but I encountered an issue. This could be due to a missing API key or a server problem. Please check the configuration.";
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
        start(controller) {
            controller.enqueue(encoder.encode(JSON.stringify({ error: errorMessage })));
            controller.close();
        }
    });
    return new Response(stream, {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
