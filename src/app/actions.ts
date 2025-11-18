'use server';

import {
  answerAdmissionQuery,
  answerAdmissionQueryStream,
} from '@/ai/flows/answer-admission-queries';
import { getStartedGuideFromPrompt } from '@/ai/flows/get-started-guide-from-prompt';
import { courses, contacts, generalInfo, faqs } from '@/lib/data';
import { z } from 'zod';
import { createStreamableValue } from 'ai/rsc';
import { streamText } from 'ai';

const getContextString = () => {
  // Combine all context into a single, well-structured markdown string.
  // This helps the AI to better understand the context by providing clear sections.
  const combinedContext = `
## Courses Information
${JSON.stringify(courses, null, 2)}

## General Fees Information
${generalInfo.fees}

## Bus Fees Information
${JSON.stringify(generalInfo.busFees, null, 2)}

## General Eligibility Criteria
${generalInfo.eligibility}

## Application Process
- Steps: ${generalInfo.applicationSteps.join(', ')}
- Deadlines: Fall - ${generalInfo.applicationDeadlines.fall}, Spring - ${generalInfo.applicationDeadlines.spring}
- Required Documents: ${generalInfo.requiredDocuments.join(', ')}

## Scholarship Information
The university offers merit-based and need-based scholarships. Students can also apply for various government scholarships. For more details, please check the university's official website or contact the financial aid office.

## Campus Facilities
${generalInfo.facilities}

## Contact Information
${JSON.stringify(contacts, null, 2)}

## Frequently Asked Questions (FAQs)
${JSON.stringify(faqs, null, 2)}

## Entrance Exams
${generalInfo.entranceExams}

## Application Status Check
${generalInfo.applicationStatus}

## International Admissions
${generalInfo.internationalAdmissions}

## Placements
${generalInfo.placements}
  `;

  return combinedContext;
};

const AskAISchema = z.object({
  query: z.string().min(1, { message: 'Query cannot be empty.' }).max(500, { message: 'Query is too long.' }),
  language: z.enum(['en', 'hi']),
});

export async function askAI(prevState: any, formData: FormData): Promise<{ answer?: string; error?: string }> {
  const validation = AskAISchema.safeParse({
    query: formData.get('query'),
    language: formData.get('language'),
  });

  if (!validation.success) {
    return { error: validation.error.errors[0].message };
  }

  const { query, language } = validation.data;

  try {
    const context = getContextString();
    const result = await answerAdmissionQuery({
      query: query,
      language: language,
      courseDetails: context, // Pass the entire structured context here
    });
    return { answer: result.answer };
  } catch (e) {
    console.error(e);
    return { error: 'An error occurred while processing your request. Please try again.' };
  }
}

export async function askAIStream({ query, language }: { query: string, language: 'en' | 'hi' }) {
  const stream = createStreamableValue();

  (async () => {
    try {
      const context = getContextString();
      const result = await streamText({
        model: 'googleai/gemini-2.5-flash',
        prompt: `You are a highly knowledgeable and friendly AI admission counselor for a university. Your primary role is to provide accurate and helpful information to prospective students based *exclusively* on the comprehensive university data provided below.

        **Response Language:** You MUST respond in the language specified: ${language}. If the language is 'hi', you must respond in Hindi. If it is 'en', you must respond in English.
      
        **University Knowledge Base (Source of Truth):**
        ${context}
        
        **Student's Query:**
        "${query}"
      
        **Your Task:**
        1.  **Analyze the Query:** Carefully understand what the student is asking.
        2.  **Consult the Knowledge Base:** Find the most relevant information within the provided "University Knowledge Base" to answer the query. The knowledge base is formatted in markdown with clear headings (e.g., ## Courses Information, ## Fees Information). Use these headings to locate the correct section.
        3.  **Synthesize a Concise Answer:** Formulate a clear, concise, and friendly answer using *only* the information from the knowledge base, in the required language (${language}).
        4.  **Be Direct:** Answer the question directly. If asked about fees for a specific course, provide that fee structure from the 'Courses Information' section. If asked about general eligibility, state the requirements from the 'General Eligibility Criteria' section.
        5.  **Handle Missing Information:** If the information needed to answer the query is not in the knowledge base, you MUST state that the information is not available and recommend contacting the university's admission office for the most accurate details. **Do not invent or assume any information.**
        6.  **Maintain Persona:** Always be helpful, polite, and professional, representing the university in the best possible light.
        `
      });

      for await (const delta of result.textStream) {
        stream.update(delta);
      }
    } catch (e) {
      console.error(e);
      stream.update('An error occurred while processing your request. Please try again.');
    } finally {
      stream.done();
    }
  })();

  return { object: stream.value };
}


const GetStartedSchema = z.string().min(3, { message: 'Please enter your study interest.' }).max(100, { message: 'Your input is too long.' });

export async function getStarted(prevState: any, formData: FormData): Promise<{ guide?: string; error?: string }> {
  const studyInterest = formData.get('studyInterest');
  const validation = GetStartedSchema.safeParse(studyInterest);

  if (!validation.success) {
    return { error: validation.error.errors[0].message };
  }

  const validInterest = validation.data;

  try {
    const courseDetails = `Available courses: ${courses.map(c => `${c.title} - ${c.description}`).join('; ')}`;
    const result = await getStartedGuideFromPrompt({
      studyInterest: validInterest,
      universityCourses: courseDetails,
      admissionRequirements: generalInfo.eligibility,
      financialAidOptions: 'Information about financial aid is available on the university website and can be discussed with our financial aid advisors.',
      studentLifeInfo: generalInfo.facilities,
    });
    return { guide: result.guide };
  } catch (e) {
    console.error(e);
    return { error: 'An error occurred while generating your guide. Please try again.' };
  }
}
