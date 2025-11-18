
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChat } from 'ai/react';
import { ArrowUp, Bot, LoaderCircle, Mic, Search } from 'lucide-react';

import { askAI } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChatMessage, Message as CustomMessage } from '@/components/chat-message';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { courses, faqs } from '@/lib/data';
import { ActionableMessage } from './actionable-message';
import { Logo } from '@/components/logo';
import { useMicrophone } from '@/hooks/use-microphone';
import { Message } from 'ai';
import { Avatar, AvatarFallback } from './ui/avatar';

function InitialOptions({ 
  onOptionClick, 
  onQuerySubmit,
  transcript,
  isListening,
  startListening,
  stopListening,
  language,
  setLanguage
}: { 
  onOptionClick: (option: string) => void; 
  onQuerySubmit: (query: string) => void; 
  transcript: string;
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  language: 'en' | 'hi';
  setLanguage: (lang: 'en' | 'hi') => void;
}) {
  const options = language === 'en' 
    ? ['Courses', 'Fees', 'FAQ', 'Placement']
    : ['पाठ्यक्रम', 'शुल्क', 'सामान्य प्रश्न', 'प्लेसमेंट'];
    
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  useEffect(() => {
    if (inputRef.current) {
        inputRef.current.value = transcript;
    }
    if (!isListening && transcript) {
        onQuerySubmit(transcript);
        if (formRef.current) formRef.current.reset();
        if (inputRef.current) inputRef.current.value = '';
    }
  }, [transcript, isListening, onQuerySubmit]);


  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const query = formData.get('query') as string;
    if (query.trim()) {
      onQuerySubmit(query);
      formRef.current?.reset();
    }
  };

  return (
    <div className="flex h-full flex-col items-center justify-center p-4">
      <div className="w-full max-w-lg text-center animate-fade-in-up">
        <Logo className="mb-8 justify-center" />
        <Card className="bg-card/80 backdrop-blur-sm">
          <CardHeader>
            <div className='flex justify-end gap-2 mb-4'>
                <Button variant={language === 'en' ? 'default' : 'outline'} size='sm' onClick={() => setLanguage('en')}>English</Button>
                <Button variant={language === 'hi' ? 'default' : 'outline'} size='sm' onClick={() => setLanguage('hi')}>हिन्दी</Button>
            </div>
            <CardTitle className="text-2xl font-bold">
              {language === 'en' ? 'Welcome to the AI Admission Counselor' : 'एआई एडमिशन काउंसलर में आपका स्वागत है'}
            </CardTitle>
            <CardDescription className="text-lg">
              {language === 'en' ? 'How can I help you today? Select an option below or type your question.' : 'मैं आज आपकी कैसे मदद कर सकता हूँ? नीचे एक विकल्प चुनें या अपना प्रश्न टाइप करें।'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4">
             <form ref={formRef} onSubmit={handleSubmit} className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                ref={inputRef}
                name="query"
                placeholder={isListening ? (language === 'en' ? "Listening..." : "सुन रहा हूँ...") : (language === 'en' ? "Ask a question..." : "एक सवाल पूछें...")}
                className="w-full rounded-full bg-background/80 pl-10 pr-12 py-3 text-lg"
                disabled={isListening}
              />
              <Button
                type="button"
                size="icon"
                variant={isListening ? 'destructive' : 'ghost'}
                onClick={handleVoiceInput}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full h-8 w-8"
              >
                <Mic className="h-5 w-5" />
                <span className="sr-only">{isListening ? 'Stop listening' : 'Start listening'}</span>
              </Button>
            </form>
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
              {options.map((option) => (
                <Button
                  key={option}
                  variant="outline"
                  size="lg"
                  onClick={() => onOptionClick(option)}
                  className="w-full transition-transform hover:scale-105"
                >
                  {option}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


export function ChatInterface() {
  const [showChat, setShowChat] = useState(false);
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { transcript, isListening, startListening, stopListening, setTranscript } = useMicrophone();

  const { messages, input, handleInputChange, handleSubmit, setMessages, isLoading, append } = useChat({
    onFinish(message) {
      // After a streaming response, add the follow-up options
      if (message.role === 'assistant') {
        // Use a temp ID that can be checked
        const followUpId = 'follow-up-options';
        const followUpMessage: Message = {
            id: followUpId,
            role: 'assistant',
            content: language === 'en' ? 'Thank you for your query! What would you like to know next?' : 'आपके प्रश्न के लिए धन्यवाद! आप आगे क्या जानना चाहेंगे?',
            ui: (
              <ActionableMessage
                message={{
                  id: followUpId,
                  role: 'assistant',
                  content: language === 'en' ? 'What would you like to know next?' : 'आप आगे क्या जानना चाहेंगे?',
                }}
                courses={language === 'en' ? ['Courses', 'Fees', 'FAQ', 'Placement'] : ['पाठ्यक्रम', 'शुल्क', 'सामान्य प्रश्न', 'प्लेसमेंट']}
                action={(option) => submitQuery(option)}
              />
            )
        };

        // Add follow-up only if it's not already the last message
        setMessages(prev => {
            if (prev[prev.length - 1]?.id === followUpId) {
                return prev;
            }
            return [...prev, followUpMessage];
        });
      }
    },
    body: {
      language: language
    }
  });
  
  const customSetMessages = (newMessages: CustomMessage[]) => {
    // Filter out any existing follow-up messages to prevent duplicates
    const filteredCurrentMessages = messages.filter(m => m.id !== 'follow-up-options');
  
    setMessages(
      [...filteredCurrentMessages, ...newMessages].map(m => ({
        id: m.id || String(Math.random()),
        role: m.role,
        content: m.content,
        ui: m.ui || (m.component && m.componentProps ? (
          <ActionableMessage
            message={m as any}
            {...m.componentProps}
            action={(q: string) => submitQuery(q)}
          />
        ) : undefined),
      }))
    );
  };
  

  useEffect(() => {
    if (scrollAreaRef.current) {
        setTimeout(() => {
            const viewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]');
            if (viewport) {
                viewport.scrollTop = viewport.scrollHeight;
            }
        }, 100);
    }
  }, [messages]);

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };
  
  useEffect(() => {
    if (transcript) {
        handleInputChange({ target: { value: transcript } } as any);
    }
    // Automatically submit the form when transcript is ready
    if (!isListening && transcript) {
        const query = transcript;
        setTranscript(''); // Reset transcript after using it
        
        const syntheticEvent = { preventDefault: () => {} } as React.FormEvent<HTMLFormElement>;
        handleSubmit(syntheticEvent, {
            options: {
                body: {
                    language,
                    query, // Pass the query explicitly if needed by the backend
                },
            },
        });
    }
}, [transcript, isListening, handleInputChange, handleSubmit, language, setTranscript]);



  const submitQuery = async (query: string) => {
    if (!query.trim() || isLoading) return;

    // Remove any existing follow-up UI before adding new messages
    setMessages(messages.filter(m => m.id !== 'follow-up-options'));

    // Use a temporary user message
    const userMessage: Message = { id: String(Math.random()), role: 'user', content: query };
    
    // Add user message to UI immediately
    append(userMessage);

    // Check for special action triggers before sending to AI
    const formData = new FormData();
    formData.append('query', query);
    formData.append('language', language);
    const result = await askAI({}, formData);

    if (result.answer?.startsWith('ACTION_')) {
      handleAction(result.answer, query);
    } else {
      // It's a regular query, let useChat handle it via the API route.
      // The `append` above has already started the process.
    }
  };

  const handleAction = (action: string, originalQuery: string) => {
     if (action === 'ACTION_SELECT_FEE_TYPE') {
        customSetMessages([
          { role: 'user', content: originalQuery },
          {
            id: 'fee-type-selector',
            role: 'assistant',
            content: language === 'en'
              ? 'I can help with that. Are you interested in course fees, hostel fees, or bus fees?'
              : 'मैं इसमें मदद कर सकता हूँ। क्या आप पाठ्यक्रम शुल्क, छात्रावास शुल्क, या बस शुल्क में دلچسپی رکھتے ہیں?',
            component: 'FeeTypeSelector',
            componentProps: {
              courses: language === 'en' ? ['Course Fees', 'Hostel Fees', 'Bus Fees'] : ['कोर्स शुल्क', 'हॉस्टल शुल्क', 'बस शुल्क'],
              action: (feeType: string) => submitQuery(feeType),
            }
          },
        ]);
      } else if (action === 'ACTION_SELECT_COURSE_INFO') {
        customSetMessages([
          { role: 'user', content: originalQuery },
          { 
            id: 'course-info-selector',
            role: 'assistant',
            content: language === 'en' ? 'Here are the courses we offer. Select one to learn more.' : 'यहां हमारे द्वारा提供的 पाठ्यक्रम हैं। अधिक जानने के लिए किसी एक का चयन करें।',
            component: 'CourseInfoSelector',
            componentProps: {
              courses: courses,
              action: (course: string) => submitQuery(course),
              displayEligibility: true,
            },
          },
        ]);
      }
  }

  const handleOptionClick = (option: string) => {
    if (!showChat) {
        startChat();
    }

    if (option === 'FAQ' || option === 'सामान्य प्रश्न') {
      customSetMessages([
        {
          id: 'faq-intro',
          role: 'assistant',
          content: language === 'en' 
            ? "Hello! I'm your AI admission counselor. Here are some frequently asked questions. Feel free to select one or ask your own question."
            : "नमस्ते! मैं आपका एआई एडमिशन काउंसलर हूं। यहां कुछ अक्सर पूछे जाने वाले प्रश्न दिए गए हैं। बेझिझک एक चुनें या अपना प्रश्न पूछें।",
        },
        {
          id: 'faq-selector',
          role: 'assistant',
          content: language === 'en' ? 'Frequently Asked Questions' : 'अक्सर पूछे जाने वाले प्रश्न',
          component: 'FaqSelector',
          componentProps: {
            courses: faqs.map(faq => faq.question),
            action: (question: string) => submitQuery(question),
          }
        }
      ]);
      return;
    }
     if (option === 'Placement' || option === 'प्लेसमेंट') {
        customSetMessages([
        {
          id: 'placement-intro',
          role: 'assistant',
          content: language === 'en' 
            ? "I can certainly help with that. Here is a summary of placement records for our popular courses. Select one to learn more."
            : "मैं इसमें निश्चित रूप से मदद कर सकता हूं। हमारे लोकप्रिय पाठ्यक्रमों के प्लेसमेंट रिकॉर्ड का خلاصہ यहां दिया गया है। अधिक जानने के लिए किसी एक का चयन करें।",
        },
        {
          id: 'placement-selector',
          role: 'assistant',
          content: language === 'en' ? 'Placement Records' : 'प्लेसमेंट रिकॉर्ड',
          component: 'PlacementInfoSelector',
          componentProps: {
            courses: courses,
            action: (course: string) => submitQuery(`Tell me more about placements for ${course}`),
            displayPlacementInfo: true,
          }
        }
      ]);
      return;
    }

    submitQuery(option);
  };
  
  const handleQuerySubmit = (query: string) => {
    if (!showChat) {
      startChat();
    }
    submitQuery(query);
  };

  const startChat = () => {
    if (showChat) return;

    const greetingMessage = {
      id: 'greeting',
      role: 'assistant',
      content: language === 'en' 
        ? "Hello! I am the university's AI admission counselor. How can I assist you today? You can ask me about courses, fees, eligibility, and more."
        : "नमस्ते! मैं विश्वविद्यालय का एआई एडमिशन काउंसलर हूं। मैं आज आपकी कैसे मदद कर सकता हूँ? आप मुझसे पाठ्यक्रम, शुल्क, पात्रता आदि के बारे में पूछ सकते हैं।"
    } as CustomMessage;
    
    customSetMessages([greetingMessage]);
    setShowChat(true);
  };
  
  if (!showChat) {
    return <InitialOptions 
      onOptionClick={handleOptionClick} 
      onQuerySubmit={handleQuerySubmit}
      transcript={transcript}
      isListening={isListening}
      startListening={startListening}
      stopListening={stopListening}
      language={language}
      setLanguage={setLanguage}
      />;
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <ScrollArea className="flex-1" ref={scrollAreaRef}>
        <div className="space-y-6 px-4 py-2">
          {messages.map((message, index) => {
             if (message.ui) {
                return <div key={message.id || index}>{message.ui}</div>
             }
             // Fallback for regular messages
            return <ChatMessage key={message.id || index} message={message as any} />;
          })}

           {isLoading && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex justify-start animate-pulse">
              <div className="flex items-center gap-2 rounded-lg bg-muted px-4 py-3">
                 <Avatar className="h-9 w-9 border">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                    <Bot className="h-5 w-5" />
                    </AvatarFallback>
                </Avatar>
                <LoaderCircle className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Thinking...</span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
      <div className="border-t p-4">
        <form
          onSubmit={(e) => {
             handleSubmit(e, {
                options: {
                    body: {
                        language: language,
                    },
                },
             });
          }}
          className="flex items-center gap-2"
        >
          <Input
            name="query"
            value={input}
            onChange={handleInputChange}
            placeholder={isListening ? (language === 'en' ? "Listening..." : "सुन रहा हूँ...") : (language === 'en' ? "Ask about courses, fees, eligibility..." : "पाठ्यक्रम, शुल्क, पात्रता के बारे में पूछें...")}
            autoComplete="off"
            className="flex-1"
            required
            disabled={isLoading || isListening}
          />
          <Button
            type="button"
            size="icon"
            variant={isListening ? 'destructive' : 'outline'}
            onClick={handleVoiceInput}
            disabled={isLoading}
          >
            <Mic />
            <span className="sr-only">{isListening ? 'Stop listening' : 'Start listening'}</span>
          </Button>
          <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
            <ArrowUp />
            <span className="sr-only">Send message</span>
          </Button>
        </form>
      </div>
    </div>
  );
}

    