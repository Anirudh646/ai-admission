import { StreamingTextResponse } from 'ai';
import { answerAdmissionQueryStream } from '@/ai/flows/answer-admission-queries';
import { courses, contacts, generalInfo, faqs } from '@/lib/data';

export const maxDuration = 30;

async function getContextString() {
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
}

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
    const lastMessage = messages[messages.length - 1];
    const query = lastMessage.content.toLowerCase().trim();
    const language = data?.language || 'en';

    if (!query) {
      return new Response(JSON.stringify({ error: 'Query is missing' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    // Handle specific keywords that trigger UI actions
    if (query === 'course' || query === 'courses' || query === 'पाठ्यक्रम') {
      return createStream('ACTION_SELECT_COURSE_INFO');
    }
    if (query === 'fees' || query === 'fee' || query === 'शुल्क') {
      return createStream('ACTION_SELECT_FEE_TYPE');
    }
    if (query === 'hi' || query === 'hello' || query === 'नमस्ते' || query === 'namaste') {
        const response = language === 'en'
            ? "Hello! I am the university's AI admission counselor. How can I assist you today? You can ask me about courses, fees, eligibility, and more."
            : "नमस्ते! मैं विश्वविद्यालय का एआई एडमिशन काउंसलर हूं। मैं आज आपकी कैसे मदद कर सकता हूं? आप मुझसे पाठ्यक्रम, शुल्क, पात्रता आदि के बारे में पूछ सकते हैं।";
        return createStream(response);
    }
    const isCourseQuery = query.includes('course') || query.includes('program') || query.includes('पाठ्यक्रम');
    const hasSpecificCourse = /b\.a\.|bfa|bjmc|ba llb|b\.sc\.|b\.tech|be|bca|mbbs|bds|b\.pharm|b\.com|bba|bhm|b\.des/i.test(query);

    if (isCourseQuery && !hasSpecificCourse && query !== 'course' && query !== 'courses' && query !== 'पाठ्यक्रम') {
        return createStream('ACTION_SELECT_COURSE_INFO');
    }

    const context = await getContextString();
    
    const genkitStream = await answerAdmissionQueryStream({
        query,
        language,
        courseDetails: context,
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
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
