
'use server';

/**
 * @fileOverview A flow that answers admission-related queries using AI.
 * This file defines the Genkit flow responsible for generating text-based answers.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnswerAdmissionQueryInputSchema = z.object({
  query: z.string().describe('The admission-related query from the student.'),
  language: z.enum(['en', 'hi']).describe('The language for the response.'),
  courseDetails: z.string().describe('A comprehensive markdown string containing all university information, organized by sections.'),
});

const AnswerAdmissionQueryOutputSchema = z.object({
  answer: z.string().describe('The AI-generated answer to the admission query.'),
});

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
export const answerAdmissionQueryFlow = ai.defineFlow(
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
