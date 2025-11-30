
import { askAIStream } from '@/app/actions';
import { StreamingTextResponse, Message as VercelChatMessage } from 'ai';

export const runtime = 'edge';

export async function POST(req: Request) {
  try {
    const { messages, data } = await req.json();
    const lastMessage = messages[messages.length - 1];
    const query = lastMessage.content;
    const language = data?.language || 'en';

    if (!query) {
      return new Response(JSON.stringify({ error: 'Query is missing' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // askAIStream now has its own internal error handling
    return await askAIStream({ query, language });

  } catch (error: any) {
    console.error('[Chat API Error]', error);
    // This outer catch will handle errors from req.json() or other unexpected issues.
    return new Response(JSON.stringify({ error: error.message || 'An unexpected error occurred' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
