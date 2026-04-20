
import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { Exam, Hall } from '../types';

interface AiAssistantProps {
  exams: Exam[];
  halls: Hall[];
}

const AiAssistant: React.FC<AiAssistantProps> = ({ exams, halls }) => {
  const [messages, setMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([
    { role: 'assistant', content: "Hello! I'm your Exam Cloud Assistant. I can help you detect scheduling conflicts, optimize seating, or answer questions about the current exam session. What can I do for you today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      const context = `Exams: ${JSON.stringify(exams)}, Halls: ${JSON.stringify(halls)}`;
      const aiResponse = await geminiService.askAiAssistant(userMsg, context);
      setMessages(prev => [...prev, { role: 'assistant', content: aiResponse || "I couldn't process that. Please try again." }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Something went wrong with the AI connection." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const runAutoOptimization = async () => {
    setIsLoading(true);
    setMessages(prev => [...prev, { role: 'user', content: "Please run an auto-optimization on the current schedule." }]);
    try {
      const result = await geminiService.optimizeSchedule(exams, halls);
      const content = result.length > 0 
        ? `Optimization complete! I've realigned ${result.length} exams. Key change: ${result[0].examId} moved to Hall ${result[0].hallId}. Would you like to apply these changes?`
        : "The current schedule looks optimal. No major conflicts were found!";
      setMessages(prev => [...prev, { role: 'assistant', content }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Optimization failed due to API limitations." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] animate-fadeIn">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 rounded-t-xl text-white flex justify-between items-center shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="bg-white/20 p-2 rounded-full backdrop-blur-sm">
            <i className="fas fa-robot text-xl"></i>
          </div>
          <div>
            <h3 className="font-bold text-lg">EduExam Intelligent Assistant</h3>
            <p className="text-xs text-blue-100 opacity-80">Powered by Gemini AI</p>
          </div>
        </div>
        <button 
          onClick={runAutoOptimization}
          className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-semibold backdrop-blur-sm transition-all flex items-center"
        >
          <i className="fas fa-magic mr-2"></i> Auto-Optimize
        </button>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50 border-x border-slate-200"
      >
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm text-sm ${
              m.role === 'user' 
                ? 'bg-blue-600 text-white rounded-tr-none' 
                : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm flex space-x-2 items-center">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border border-slate-200 rounded-b-xl">
        <div className="flex space-x-3">
          <input 
            type="text" 
            placeholder="Ask anything about schedules, students, or halls..."
            className="flex-1 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          />
          <button 
            disabled={isLoading}
            onClick={handleSend}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white w-12 h-12 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100 transition-all active:scale-95"
          >
            <i className="fas fa-paper-plane"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AiAssistant;
