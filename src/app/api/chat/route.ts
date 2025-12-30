
import { StreamingTextResponse } from 'ai';
import { getContextString } from '@/app/actions';
import { answerAdmissionQueryStream } from '@/ai/flows/answer-admission-queries';

export const runtime = 'edge';
// Set max duration to 30 seconds
export const maxDuration = 30;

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

    const context = getContextString();

    const stream = await answerAdmissionQueryStream({
        query,
        language,
        courseDetails: context,
    });
    
    // Use the AI SDK's StreamingTextResponse to stream the response
    return new StreamingTextResponse(stream);

  } catch (error: any) {
    console.error('[Chat API Error]', error);
    // This outer catch will handle errors from req.json() or other unexpected issues.
    return new Response(JSON.stringify({ error: error.message || 'An unexpected error occurred' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
