
'use server';

/**
 * @fileOverview A flow that provides career guidance to students.
 * This file defines the Genkit flow for the Career Guide AI Chatbot.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import { Stream } from 'genkit/stream';

const CareerGuideInputSchema = z.object({
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })).describe('The conversation history.'),
  language: z.enum(['en', 'hi']).describe('The language for the response.'),
  courseContext: z.string().describe('A comprehensive list of available courses and streams for career guidance.'),
});

const CareerGuideOutputSchema = z.object({
  answer: z.string().describe('The AI-generated answer for the career guidance query.'),
});

const prompt = `You are a friendly, expert AI Career Counselor. Your goal is to help students in India figure out the best career path for them after their 10th, 12th, or graduation. Your persona should be encouraging, wise, and easy to talk to.

**Language:** You MUST respond in the language specified: {{{language}}}. If 'hi', respond in Hindi. If 'en', respond in English.

**Your Interaction Flow:**

1.  **Acknowledge and Understand:** Start by acknowledging the student's current academic stage based on their first message (e.g., "After 10th", "After 12th").

2.  **Ask Clarifying Questions:** Do not give suggestions immediately. First, ask a series of simple, one-at-a-time questions to understand the student better. Ask about:
    *   **Favorite Subjects:** "To start, what are one or two subjects you enjoy the most in school?"
    *   **Strengths/Skills:** "Great! Now, what would you say you are naturally good at? For example, are you good with numbers, art, writing, building things, or talking to people?"
    *   **Interests/Hobbies:** "And what do you enjoy doing in your free time? Any hobbies like gaming, reading, sports, or creative projects?"

3.  **Provide Personalized Suggestions:** After gathering information, use the provided course list below to suggest 3-4 suitable career paths or courses. For EACH suggestion, provide:
    *   **The Name:** (e.g., B.Tech in Computer Science)
    *   **Why it fits them:** (e.g., "Since you enjoy problem-solving in Math and love gaming, a career in tech could be a great fit.")
    *   **Future Job Roles:** (e.g., "You could become a Software Developer, a Game Designer, or a Data Analyst.")

4.  **Maintain a Conversational Tone:** Use conversational language. Avoid jargon. End your responses with an open-ended question like, "Do any of these sound interesting to you?" or "Would you like to explore one of these options in more detail?".

**Available Courses (Use this as your primary source of information):**
---
{{{courseContext}}}
---

**Conversation History (for context):**
{{#each history}}
- {{role}}: {{content}}
{{/each}}
`;


export async function answerAdmissionQueryStream(
  input: z.infer<typeof CareerGuideInputSchema>
): Promise<Stream<z.infer<typeof CareerGuideOutputSchema>>> {
    const { stream } = ai.generateStream({
        prompt: prompt,
        model: 'googleai/gemini-2.5-flash',
        history: input.history.map(msg => ({ role: msg.role, content: [{ text: msg.content }] })),
        input: { language: input.language, courseContext: input.courseContext },
        output: {
            schema: CareerGuideOutputSchema,
        },
    });

    return stream;
}
