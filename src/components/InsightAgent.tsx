import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  X, 
  Send, 
  Sparkles, 
  ChevronRight, 
  BrainCircuit, 
  Target, 
  Zap, 
  ArrowUpRight,
  RefreshCcw,
  Bot
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";

interface InsightAgentProps {
  platformData: {
    events: any[];
    opportunities: any[];
    people: any[];
    userRole: string | null;
  };
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structuredData?: any;
  timestamp: Date;
}

interface EvaluationResult {
  isComplete: boolean;
  domain: string;
}

export default function InsightAgent({ platformData }: InsightAgentProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [followUpCount, setFollowUpCount] = useState<Record<string, number>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage: ChatMessage = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      // Step 1: Evaluation
      const evalPrompt = `
        Evaluate the following user input for a professional career platform.
        Input: "${input}"
        
        Determine if the input provides enough context to give a high-quality strategic roadmap (isComplete).
        Determine the primary domain (e.g., tech, business, design, networking).
        
        Platform Context:
        - Total Events: ${platformData.events.length}
        - Total Opportunities: ${platformData.opportunities.length}
        - Total People: ${platformData.people?.length || 0}
        
        Return JSON format:
        { "isComplete": boolean, "domain": string }
      `;

      const evalResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: evalPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isComplete: { type: Type.BOOLEAN },
              domain: { type: Type.STRING }
            },
            required: ["isComplete", "domain"]
          }
        }
      });

      const evaluation: EvaluationResult = JSON.parse(evalResponse.text || '{}');
      
      const domainKey = evaluation.domain.toLowerCase();
      const currentFollowUps = followUpCount[domainKey] || 0;

      if (!evaluation.isComplete && currentFollowUps < 1) {
        // Step 2: Ask follow-up
        const followUpPrompt = `
          The user is asking about: "${input}" (Domain: ${evaluation.domain}).
          The input is incomplete. Ask 1-2 smart follow-up questions to better tailor the professional advice.
          Keep it professional and helpful.
        `;

        const followUpResponse = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: followUpPrompt
        });

        const botMessage: ChatMessage = {
          id: Math.random().toString(36).substring(7),
          role: 'assistant',
          content: followUpResponse.text || "Could you tell me more about your goals?",
          timestamp: new Date()
        };

        setFollowUpCount(prev => ({ ...prev, [domainKey]: currentFollowUps + 1 }));
        setMessages(prev => [...prev, botMessage]);
      } else {
        // Step 3: Final Response
        const finalPrompt = `
          You are "InsightAgent", a strategic AI assistant for the Hirex career ecosystem.
          User input: "${input}"
          
          Context Data from Hirex:
          - Events: ${JSON.stringify(platformData.events.slice(0, 5))}
          - Opportunities: ${JSON.stringify(platformData.opportunities.slice(0, 5))}
          
          Generate a structured strategic response based on the user's input and platform data.
          If they ask for recommendations, use the data above.
          
          Return JSON format:
          {
            "score": number (0-100),
            "topic": string,
            "analysis": {
              "strengths": string[],
              "weaknesses": string[]
            },
            "strategic_insights": string[],
            "roadmap": string[] (exactly 5 steps)
          }
        `;

        const finalResponse = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: finalPrompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                topic: { type: Type.STRING },
                analysis: {
                  type: Type.OBJECT,
                  properties: {
                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["strengths", "weaknesses"]
                },
                strategic_insights: { type: Type.ARRAY, items: { type: Type.STRING } },
                roadmap: { 
                  type: Type.ARRAY, 
                  items: { type: Type.STRING },
                  minItems: 5,
                  maxItems: 5
                }
              },
              required: ["score", "topic", "analysis", "strategic_insights", "roadmap"]
            }
          }
        });

        const structuredData = JSON.parse(finalResponse.text || '{}');
        const botMessage: ChatMessage = {
          id: Math.random().toString(36).substring(7),
          role: 'assistant',
          content: `Here is your strategic analysis for: **${structuredData.topic}**`,
          structuredData,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
        // Reset follow-up count for this domain after final answer
        setFollowUpCount(prev => ({ ...prev, [domainKey]: 0 }));
      }
    } catch (error) {
      console.error("InsightAgent Error:", error);
      const errorMessage: ChatMessage = {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        content: "Protocols interrupted. Please let me recalibrate my strategic core.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[60]">
      {/* --- Toggle Button --- */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-2xl ${
          isOpen 
          ? 'bg-bg-deep text-text-main border border-glass-border rotate-90' 
          : 'bg-accent-blue text-white hover:scale-110 active:scale-95'
        }`}
      >
        {isOpen ? <X size={24} /> : <div className="relative"><Sparkles size={24} /><div className="absolute -top-1 -right-1 w-2 h-2 bg-purple-400 rounded-full animate-ping" /></div>}
      </button>

      {/* --- Chat Panel --- */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="absolute bottom-24 right-0 w-[480px] max-w-[calc(100vw-3rem)] h-[750px] max-h-[calc(100vh-10rem)] frosted-glass rounded-[2.5rem] border border-glass-border shadow-[0_32px_128px_-16px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-bg-deep to-white/5 p-6 border-b border-glass-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-blue/10 flex items-center justify-center text-accent-blue">
                  <BrainCircuit size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white leading-none mb-1">InsightAgent</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-accent-green rounded-full animate-pulse" />
                    <span className="text-xs text-slate-300 font-bold uppercase tracking-widest">Strategic Interface Online</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setMessages([])} className="p-2 hover:bg-white/5 rounded-lg text-text-muted transition-colors" title="Reset Session">
                  <RefreshCcw size={16} />
                </button>
              </div>
            </div>

            {/* Chat Area */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-glass-border"
            >
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted mb-4">
                    <Bot size={32} strokeWidth={1.5} />
                  </div>
                  <h4 className="text-white text-xl font-bold mb-2">Initialize Strategic Scan</h4>
                  <p className="text-slate-400 text-base italic">Request analysis on events, opportunities, or career progression. I am optimized for ecosystem navigation.</p>
                  
                  <div className="mt-8 grid grid-cols-1 gap-3 w-full">
                    {['Suggest AI hackathons', 'Optimize my tech career', 'Hiring trends in Singapore'].map((q) => (
                      <button 
                        key={q}
                        onClick={() => { setInput(q); }}
                        className="p-5 bg-white/5 hover:bg-white/10 rounded-2xl text-base text-slate-300 hover:text-white transition-all text-left border border-white/5 flex items-center justify-between group font-semibold"
                      >
                        {q} <ArrowUpRight size={18} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl p-4 ${
                    msg.role === 'user' 
                    ? 'bg-accent-blue text-white rounded-tr-none shadow-lg' 
                    : 'bg-white/10 border border-white/10 text-white rounded-tl-none'
                  }`}>
                    <div className="text-lg leading-relaxed whitespace-pre-wrap font-semibold tracking-tight">{msg.content}</div>
                    
                    {msg.structuredData && (
                      <div className="mt-6 space-y-6 border-t border-white/20 pt-6">
                        {/* Score & Analysis */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3 text-accent-blue font-black text-sm uppercase tracking-widest">
                            <Target size={18} /> Strategic Score
                          </div>
                          <div className="text-4xl font-black text-white font-mono">{msg.structuredData.score}</div>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                          <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
                            <div className="text-xs font-black uppercase text-accent-green mb-3 tracking-[0.2em] border-b border-accent-green/30 pb-2">Top Strengths</div>
                            <ul className="text-sm space-y-3">
                              {msg.structuredData.analysis.strengths.map((s: string, i: number) => <li key={i} className="flex gap-3 leading-relaxed text-slate-100 font-medium"><Sparkles size={14} className="shrink-0 mt-1 text-accent-green" /> {s}</li>)}
                            </ul>
                          </div>
                          <div className="p-5 bg-white/5 rounded-2xl border border-white/10">
                            <div className="text-xs font-black uppercase text-amber-500 mb-3 tracking-[0.2em] border-b border-amber-500/30 pb-2">Critical Opportunities</div>
                            <ul className="text-sm space-y-3">
                              {msg.structuredData.analysis.weaknesses.map((w: string, i: number) => <li key={i} className="flex gap-3 leading-relaxed text-slate-100 font-medium"><ChevronRight size={14} className="shrink-0 mt-1 text-amber-500" /> {w}</li>)}
                            </ul>
                          </div>
                        </div>

                        {/* Insights */}
                        <div className="space-y-4">
                          <div className="text-xs font-black uppercase text-slate-400 tracking-[0.3em]">Strategic Insights</div>
                          <div className="flex flex-wrap gap-2.5">
                            {msg.structuredData.strategic_insights.map((insight: string, i: number) => (
                              <span key={i} className="px-4 py-2 bg-accent-blue/10 rounded-xl text-xs font-bold text-white border border-accent-blue/20 hover:bg-accent-blue/20 transition-all">{insight}</span>
                            ))}
                          </div>
                        </div>

                        {/* Roadmap */}
                        <div className="space-y-5 pt-6 border-t border-white/10">
                          <div className="text-xs font-black uppercase text-accent-blue tracking-[0.3em] flex items-center gap-2">
                            <Zap size={18} fill="currentColor" /> Ecosystem Roadmap
                          </div>
                          <div className="space-y-4">
                            {msg.structuredData.roadmap.map((step: string, i: number) => (
                              <div key={i} className="flex items-center gap-5 group/step">
                                <div className="w-8 h-8 rounded-full bg-accent-blue text-white flex items-center justify-center text-sm font-black shrink-0 shadow-[0_0_20px_rgba(59,130,246,0.3)]">
                                  {i + 1}
                                </div>
                                <div className="text-base font-bold text-slate-200 leading-relaxed group-hover/step:text-white transition-colors">{step}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white/5 border border-glass-border rounded-2xl rounded-tl-none p-4 flex gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <motion.div 
                        key={i}
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        className="w-1 h-1 bg-accent-blue rounded-full"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-glass-border bg-black/40 backdrop-blur-3xl">
              <div className="relative">
                <input 
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask InsightAgent Strategic Core..."
                  className="w-full bg-white/10 border border-white/10 rounded-2xl py-5 pl-5 pr-16 text-lg text-white placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-accent-blue/20 transition-all shadow-xl"
                />
                <button 
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-accent-blue text-white rounded-xl flex items-center justify-center hover:bg-blue-500 disabled:opacity-50 disabled:grayscale transition-all shadow-xl shadow-accent-blue/30"
                >
                  <Send size={24} />
                </button>
              </div>
              <div className="mt-4 text-xs text-center text-slate-500 font-bold uppercase tracking-[0.3em] opacity-80">Strategic Core Matrix — Powered by Gemini</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
