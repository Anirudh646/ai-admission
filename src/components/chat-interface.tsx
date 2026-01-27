
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChat } from 'ai/react';
import { ArrowUp, Bot, LoaderCircle, Mic, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChatMessage } from '@/components/chat-message';
import type { Message as CustomMessage } from '@/components/chat-message';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Logo } from '@/components/logo';
import { useMicrophone } from '@/hooks/use-microphone';
import { Message } from 'ai';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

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
  onOptionClick: (option: string, initialMessage: string) => void; 
  onQuerySubmit: (query: string) => void; 
  transcript: string;
  isListening: boolean;
  startListening: () => void;
  stopListening: () => void;
  language: 'en' | 'hi';
  setLanguage: (lang: 'en' | 'hi') => void;
}) {
  const options = language === 'en' 
    ? [
        { label: 'After 10th', message: 'I have completed my 10th grade and need career guidance.' },
        { label: 'After 12th', message: 'I have completed my 12th grade and need career guidance.' },
        { label: 'After Graduation', message: 'I am a graduate and exploring further career options.' },
      ]
    : [
        { label: '10वीं के बाद', message: 'मैंने अपनी 10वीं कक्षा पूरी कर ली है और मुझे करियर मार्गदर्शन की आवश्यकता है।' },
        { label: '12वीं के बाद', message: 'मैंने अपनी 12वीं कक्षा पूरी कर ली है और मुझे करियर मार्गदर्शन की आवश्यकता है।' },
        { label: 'स्नातक के बाद', message: 'मैं एक स्नातक हूं और आगे के करियर विकल्पों की तलाश में हूं।' },
      ];
    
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
              {language === 'en' ? 'Welcome to the AI Career Guide' : 'एआई करियर गाइड में आपका स्वागत है'}
            </CardTitle>
            <CardDescription className="text-lg">
              {language === 'en' ? 'Let\'s find the right career path for you. Start by selecting your current stage.' : 'आइए आपके लिए सही करियर पथ खोजें। अपनी वर्तमान स्थिति का चयन करके शुरुआत करें।'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-4">
             <form ref={formRef} onSubmit={handleSubmit} className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                ref={inputRef}
                name="query"
                placeholder={isListening ? (language === 'en' ? "Listening..." : "सुन रहा हूँ...") : (language === 'en' ? "Or ask a question..." : "या एक सवाल पूछें...")}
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
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
              {options.map((option) => (
                <Button
                  key={option.label}
                  variant="outline"
                  size="lg"
                  onClick={() => onOptionClick(option.label, option.message)}
                  className="w-full transition-transform hover:scale-105"
                >
                  {option.label}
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
  const { transcript, isListening, startListening, stopListening, setTranscript } = useMicrophone();

  const { messages, input, handleInputChange, handleSubmit, isLoading, append } = useChat({
    body: {
      language: language
    },
  });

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
        
        // Use a synthetic event to trigger form submission in useChat
        const form = document.createElement('form');
        const inputEl = document.createElement('input');
        inputEl.name = 'query';
        inputEl.value = query;
        form.appendChild(inputEl);
        const syntheticEvent = { 
          preventDefault: () => {}, 
          currentTarget: form 
        } as unknown as React.FormEvent<HTMLFormElement>;

        handleSubmit(syntheticEvent, {
            options: {
                body: {
                    language,
                },
            },
        });
    }
  }, [transcript, isListening, handleInputChange, handleSubmit, language, setTranscript]);

  const submitQuery = async (query: string) => {
    if (!query.trim() || isLoading) return;
    append({ role: 'user', content: query });
  };
  
  const renderMessage = (message: Message) => {
    // Check for follow-up UI message
    if (message.ui) {
      return <div key={message.id}>{message.ui}</div>;
    }

    // Default message rendering
    return <ChatMessage key={message.id} message={message as CustomMessage} />;
  };

  const handleOptionClick = (label: string, initialMessage: string) => {
    if (!showChat) {
        startChat();
    }
    // Prepend with action to let the API know this is the first message
    submitQuery(`ACTION_INITIAL_MESSAGE: ${initialMessage}`);
  };
  
  const handleQuerySubmit = (query: string) => {
    if (!showChat) {
      startChat();
    }
    submitQuery(query);
  };

  const startChat = () => {
    if (showChat) return;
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
           {messages.map((message) => renderMessage(message))}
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
          onSubmit={handleSubmit}
          className="flex items-center gap-2"
        >
          <Input
            name="query"
            value={input}
            onChange={handleInputChange}
            placeholder={isListening ? (language === 'en' ? "Listening..." : "सुन रहा हूँ...") : (language === 'en' ? "Ask about career paths, skills, courses..." : "करियर पथ, कौशल, पाठ्यक्रमों के बारे में पूछें...")}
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
