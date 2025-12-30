
'use server';

/**
 * @fileOverview A flow that answers admission-related queries using AI.
 *
 * - answerAdmissionQuery - A function that answers admission queries.
 * - answerAdmissionQueryStream - A function that streams answers to admission queries.
 * - AnswerAdmissionQueryInput - The input type for the answerAdmissionQuery function.
 * - AnswerAdmissionQueryOutput - The return type for the answerAdmissionQuery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { StreamingTextResponse } from 'ai';

const AnswerAdmissionQueryInputSchema = z.object({
  query: z.string().describe('The admission-related query from the student.'),
  language: z.enum(['en', 'hi']).describe('The language for the response.'),
  courseDetails: z.string().describe('A comprehensive markdown string containing all university information, organized by sections.'),
});
export type AnswerAdmissionQueryInput = z.infer<typeof AnswerAdmissionQueryInputSchema>;

const AnswerAdmissionQueryOutputSchema = z.object({
  answer: z.string().describe('The AI-generated answer to the admission query.'),
});
export type AnswerAdmissionQueryOutput = z.infer<typeof AnswerAdmissionQueryOutputSchema>;

// This is the primary function called by the server action.
// It handles special keywords and delegates to the AI flow for general queries.
export async function answerAdmissionQuery(input: AnswerAdmissionQueryInput): Promise<AnswerAdmissionQueryOutput> {
  const query = input.query.toLowerCase().trim();
  const language = input.language || 'en';

  // Handle specific keywords that trigger UI actions
  if (query === 'course' || query === 'courses' || query === 'पाठ्यक्रम') {
    return { answer: 'ACTION_SELECT_COURSE_INFO' };
  }
  if (query === 'fees' || query === 'fee' || query === 'शुल्क') {
    return { answer: 'ACTION_SELECT_FEE_TYPE' };
  }
  if (query === 'hi' || query === 'hello' || query === 'नमस्ते' || query === 'namaste') {
    return {
        answer: language === 'en'
            ? "Hello! I am the university's AI admission counselor. How can I assist you today? You can ask me about courses, fees, eligibility, and more."
            : "नमस्ते! मैं विश्वविद्यालय का एआई एडमिशन काउंसलर हूं। मैं आज आपकी कैसे मदद कर सकता हूं? आप मुझसे पाठ्यक्रम, शुल्क, पात्रता आदि के बारे में पूछ सकते हैं।"
    };
  }

  const isCourseQuery = query.includes('course') || query.includes('program') || query.includes('पाठ्यक्रम');
  const hasSpecificCourse = /b\.a\.|bfa|bjmc|ba llb|b\.sc\.|b\.tech|be|bca|mbbs|bds|b\.pharm|b\.com|bba|bhm|b\.des/i.test(query);

  if (isCourseQuery && !hasSpecificCourse && query !== 'course' && query !== 'courses' && query !== 'पाठ्यक्रम') {
      return { answer: 'ACTION_SELECT_COURSE_INFO' };
  }

  // For all other general queries, call the generative AI flow.
  const { output } = await answerAdmissionQueryFlow(input);
  return output ? output : { answer: "I'm sorry, I couldn't generate a response." };
}

// This is the streaming version.
export async function answerAdmissionQueryStream(input: AnswerAdmissionQueryInput) {
    try {
        const query = input.query.toLowerCase().trim();

        // Handle specific keywords that trigger UI actions
        if (query === 'course' || query === 'courses' || query === 'पाठ्यक्रम') {
            const stream = new ReadableStream({ start(controller) { controller.enqueue('ACTION_SELECT_COURSE_INFO'); controller.close(); } });
            return stream;
        }
        if (query === 'fees' || query === 'fee' || query === 'शुल्क') {
            const stream = new ReadableStream({ start(controller) { controller.enqueue('ACTION_SELECT_FEE_TYPE'); controller.close(); } });
            return stream;
        }
        if (query === 'hi' || query === 'hello' || query === 'नमस्ते' || query === 'namaste') {
             const response = input.language === 'en'
                ? "Hello! I am the university's AI admission counselor. How can I assist you today? You can ask me about courses, fees, eligibility, and more."
                : "नमस्ते! मैं विश्वविद्यालय का एआई एडमिशन काउंसलर हूं। मैं आज आपकी कैसे मदद कर सकता हूं? आप मुझसे पाठ्यक्रम, शुल्क, पात्रता आदि के बारे में पूछ सकते हैं।";
            const stream = new ReadableStream({ start(controller) { controller.enqueue(response); controller.close(); } });
            return stream;
        }

        const isCourseQuery = query.includes('course') || query.includes('program') || query.includes('पाठ्यक्रम');
        const hasSpecificCourse = /b\.a\.|bfa|bjmc|ba llb|b\.sc\.|b\.tech|be|bca|mbbs|bds|b\.pharm|b\.com|bba|bhm|b\.des/i.test(query);

        if (isCourseQuery && !hasSpecificCourse && query !== 'course' && query !== 'courses' && query !== 'पाठ्यक्रम') {
            const stream = new ReadableStream({ start(controller) { controller.enqueue('ACTION_SELECT_COURSE_INFO'); controller.close(); } });
            return stream;
        }


        // For general queries, stream the response from the Genkit flow.
        const {stream} = await answerAdmissionQueryFlow.stream(input);
        const webStream = new ReadableStream({
            async pull(controller) {
                for await (const chunk of stream) {
                    controller.enqueue(chunk.answer);
                }
                controller.close();
            },
        });

        return webStream;

    } catch (e) {
        console.error("Error in askAIStream:", e);
        // If streaming fails, return a stream with an error message.
        const errorStream = new ReadableStream({
            start(controller) {
                controller.enqueue("I'm sorry, but I encountered an issue. This could be due to a missing API key or a server problem. Please check the configuration.");
                controller.close();
            },
        });
        return errorStream;
    }
}


const prompt = `You are a highly knowledgeable and friendly AI admission counselor for a university. Your primary role is to provide accurate and helpful information to prospective students based *exclusively* on the comprehensive university data provided below.

**Response Language:** You MUST respond in the language specified: {{{language}}}. If the language is 'hi', you must respond in Hindi. If it is 'en', you must respond in English.

**University Knowledge Base (Source of Truth):**
{{{courseDetails}}}

**Student's Query:**
"{{{query}}}"

**Your Task:**
1.  **Analyze the Query:** Carefully understand what the student is asking.
2.  **Consult the Knowledge Base:** Find the most relevant information within the provided "University Knowledge Base" to answer the query. The knowledge base is formatted in markdown with clear headings (e.g., ## Courses Information, ## Fees Information). Use these headings to locate the correct section.
3.  **Synthesize a Concise Answer:** Formulate a clear, concise, and friendly answer using *only* the information from the knowledge base, in the required language ({{language}}).
4.  **Be Direct:** Answer the question directly. If asked about fees for a specific course, provide that fee structure from the 'Courses Information' section. If asked about general eligibility, state the requirements from the 'General Eligibility Criteria' section.
5.  **Handle Missing Information:** If the information needed to answer the query is not in the knowledge base, you MUST state that the information is not available and recommend contacting the university's admission office for the most accurate details. **Do not invent or assume any information.**
6.  **Maintain Persona:** Always be helpful, polite, and professional, representing the university in the best possible light.
`;

// This is the actual Genkit flow that calls the AI model.
const answerAdmissionQueryFlow = ai.defineFlow(
  {
    name: 'answerAdmissionQueryFlow',
    inputSchema: AnswerAdmissionQueryInputSchema,
    outputSchema: AnswerAdmissionQueryOutputSchema,
  },
  async input => {
    const {output} = await ai.generate({
      prompt: prompt,
      model: 'googleai/gemini-2.5-flash',
      input,
      output: {
        schema: AnswerAdmissionQueryOutputSchema,
      },
    });

    return output;
  }
);
