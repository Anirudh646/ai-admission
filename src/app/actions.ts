'use server';

import {
  answerAdmissionQuery,
  answerAdmissionQueryStream,
} from '@/ai/flows/answer-admission-queries';
import { getStartedGuideFromPrompt } from '@/ai/flows/get-started-guide-from-prompt';
import { courses, contacts, generalInfo, faqs } from '@/lib/data';
import { z } from 'zod';
import { StreamingTextResponse } from 'ai';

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
    const context = getContextString();
    try {
        const stream = await answerAdmissionQueryStream({
            query,
            language,
            courseDetails: context,
        });

        const webStream = new ReadableStream({
            async pull(controller) {
                for await (const chunk of stream) {
                    controller.enqueue(chunk);
                }
                controller.close();
            },
        });

        return new StreamingTextResponse(webStream);
    } catch (e) {
        console.error("Error in askAIStream:", e);
        // If streaming fails, return a stream with an error message.
        const errorStream = new ReadableStream({
            start(controller) {
                controller.enqueue("I'm sorry, but I encountered an issue. This could be due to a missing API key or a server problem. Please check the configuration.");
                controller.close();
            },
        });
        return new StreamingTextResponse(errorStream);
    }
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
