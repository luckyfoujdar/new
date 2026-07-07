/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { ChatMessage, CivicService } from "../types";
import { Bot, User, Send, Sparkles, CheckSquare, ChevronRight, HelpCircle, AlertCircle } from "lucide-react";

interface AiCompanionProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  loading: boolean;
  services: CivicService[];
  onSyncServiceToLocker: (serviceId: string) => void;
  onSyncChecklistToLocker: (checklist: any) => void;
  contrastMode: "light" | "high-contrast";
}

const promptShortcuts = [
  { text: "How do I register my dog?", label: "🐶 Register Pet" },
  { text: "What support is available for seniors?", label: "👵 Senior Support" },
  { text: "Translate business license rules to Spanish", label: "🇪🇸 Traducir a Español" },
  { text: "What documents do I need for a building permit?", label: "🏗️ Building Permit Reqs" }
];

export default function AiCompanion({
  messages,
  onSendMessage,
  loading,
  services,
  onSyncServiceToLocker,
  onSyncChecklistToLocker,
  contrastMode
}: AiCompanionProps) {
  const [inputText, setInputText] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const isHighContrast = contrastMode === "high-contrast";

  // Scroll to bottom whenever messages or loading state changes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async () => {
    if (!inputText || !inputText.trim() || loading) return;
    const textToSend = inputText.trim();
    setInputText("");
    await onSendMessage(textToSend);
  };

  const handleShortcutClick = async (text: string) => {
    if (loading) return;
    await onSendMessage(text);
  };

  return (
    <div
      id="ai-companion-panel"
      className={`h-full flex flex-col rounded-xl border transition-all duration-300 ${
        isHighContrast
          ? "bg-black border-yellow-400 text-yellow-400"
          : "bg-white border-slate-200/90 shadow-lg"
      }`}
    >
      {/* Companion Title Banner */}
      <div
        id="companion-header"
        className={`p-4 rounded-t-xl border-b flex items-center justify-between shrink-0 ${
          isHighContrast
            ? "border-yellow-400 bg-neutral-900"
            : "bg-blue-900/5 border-blue-100 text-blue-950"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-blue-900 text-white shadow-2xs shrink-0">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1">
              Civic AI Companion
              <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
            </h3>
            <p className="text-[10px] text-slate-400">Multilingual support & permit assistance</p>
          </div>
        </div>

        <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>CIVIC GUIDE ONLINE</span>
        </div>
      </div>

      {/* Main Chat Conversation Thread */}
      <div className="grow overflow-y-auto p-4 space-y-4 text-xs leading-relaxed" id="companion-chat-scroller">
        {messages.length === 0 ? (
          <div id="chat-onboarding-card" className="space-y-4 pt-4 text-center max-w-sm mx-auto">
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl inline-block">
              <Bot className="w-8 h-8 text-blue-950" />
            </div>
            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 text-sm">Welcome to your City Concierge!</h4>
              <p className="text-slate-400 text-xs px-2 leading-relaxed">
                I can explain complex city codes, draft service checklists, translate document details, and assist with filing reports. How can I serve you today?
              </p>
            </div>

            {/* Quick shortcuts */}
            <div className="space-y-2 pt-2 text-left" id="shortcuts-panel">
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1 justify-center">
                <HelpCircle className="w-3 h-3 text-slate-400" />
                Select a quick conversation starter
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {promptShortcuts.map((sc, i) => (
                  <button
                    key={i}
                    id={`btn-shortcut-${i}`}
                    onClick={() => handleShortcutClick(sc.text)}
                    className={`text-left p-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer hover:border-slate-300 hover:bg-slate-50/50 transition-all ${
                      isHighContrast ? "border-yellow-400 text-yellow-400 bg-black" : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isModel = msg.role === "model";
            return (
              <div
                key={msg.id}
                id={`chat-msg-${msg.id}`}
                className={`flex gap-3 max-w-[90%] ${isModel ? "mr-auto" : "ml-auto flex-row-reverse"}`}
              >
                {/* Avatar */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-white ${
                    isModel ? "bg-blue-900" : "bg-slate-600"
                  }`}
                  id={`chat-avatar-${msg.id}`}
                >
                  {isModel ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                </div>

                {/* Bubble */}
                <div className="space-y-3 shrink-0 w-full" id={`chat-bubble-${msg.id}`}>
                  <div
                    id={`chat-text-container-${msg.id}`}
                    className={`p-3 rounded-2xl text-xs space-y-1 ${
                      isModel
                        ? isHighContrast
                          ? "bg-black border border-yellow-400 text-yellow-400"
                          : "bg-slate-100 text-slate-800 rounded-tl-none"
                        : isHighContrast
                          ? "bg-yellow-400 text-black border border-yellow-400 font-semibold"
                          : "bg-blue-900 text-white rounded-tr-none"
                    }`}
                  >
                    {/* Render message with line breaks / basic markdown translation */}
                    <div className="whitespace-pre-wrap leading-relaxed">
                      {msg.text}
                    </div>
                  </div>

                  {/* Contextual Recommendations Rendered as Widgets inside the chat */}
                  {isModel && (msg.recommendedServices?.length || 0) > 0 && (
                    <div className="space-y-2 mt-1" id={`chat-recomms-${msg.id}`}>
                      {msg.recommendedServices?.map((srvId) => {
                        const srv = services.find((s) => s.id === srvId);
                        if (!srv) return null;
                        return (
                          <div
                            key={srvId}
                            id={`chat-srv-card-${srvId}`}
                            className="p-2.5 rounded-lg border border-teal-100 bg-teal-50/40 text-[11px] flex justify-between items-center gap-3 shadow-2xs"
                          >
                            <div>
                              <p className="font-bold text-teal-900">Recommended Municipal Service</p>
                              <p className="text-slate-600 font-semibold text-[11px] mt-0.5">{srv.name}</p>
                            </div>
                            <button
                              id={`btn-sync-srv-${srvId}`}
                              onClick={() => onSyncServiceToLocker(srvId)}
                              className="px-2.5 py-1 text-[10px] font-bold bg-teal-600 text-white hover:bg-teal-700 rounded-lg flex items-center gap-0.5 shrink-0 cursor-pointer"
                            >
                              <span>Inspect Service</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Contextual Document Checklist generated by AI */}
                  {isModel && msg.suggestedChecklist && (
                    <div
                      id={`chat-checklist-${msg.id}`}
                      className="p-3 rounded-lg border border-blue-100 bg-blue-50/40 text-[11px] space-y-2 shadow-2xs"
                    >
                      <div className="flex justify-between items-center pb-1.5 border-b border-blue-100/60">
                        <div>
                          <p className="font-bold text-blue-900">AI Suggested Checklist</p>
                          <p className="text-[10px] text-slate-500 italic">{msg.suggestedChecklist.serviceName}</p>
                        </div>
                        <button
                          id={`btn-sync-checklist-${msg.id}`}
                          onClick={() => onSyncChecklistToLocker(msg.suggestedChecklist)}
                          className="px-2 py-1 text-[9px] font-bold bg-blue-900 text-white hover:bg-blue-800 rounded-md flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <CheckSquare className="w-3 h-3" />
                          <span>Load Checklist</span>
                        </button>
                      </div>

                      <ul className="space-y-1 text-[10px] text-slate-700">
                        {msg.suggestedChecklist.items.map((it: any, idx: number) => (
                          <li key={idx} className="flex items-center gap-1.5 font-semibold">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                it.status === "supplied" ? "bg-green-500" : "bg-amber-500"
                              }`}
                            />
                            <span className={it.status === "supplied" ? "line-through text-slate-400" : ""}>
                              {it.name}
                            </span>
                            {it.status === "supplied" && (
                              <span className="text-[8px] bg-green-100 text-green-700 font-bold px-1 rounded ml-1">
                                Supplied
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Loading Indicator */}
        {loading && (
          <div id="chat-loading-row" className="flex gap-3 max-w-[80%]">
            <div className="w-6 h-6 rounded-full bg-blue-900 flex items-center justify-center shrink-0 text-white">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div
              className={`p-3 rounded-2xl rounded-tl-none ${
                isHighContrast ? "bg-black border border-yellow-400" : "bg-slate-100"
              }`}
              id="companion-typing-bubble"
            >
              <div className="flex items-center gap-1 px-1 py-0.5">
                <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" />
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Shortcuts toolbar for easy conversational prompts */}
      {messages.length > 0 && (
        <div className="px-4 py-2 border-t border-slate-100 overflow-x-auto whitespace-nowrap scrollbar-none flex gap-2 shrink-0 bg-slate-50/50" id="chat-sc-toolbar">
          {promptShortcuts.map((sc, i) => (
            <button
              key={i}
              id={`btn-shortcut-toolbar-${i}`}
              onClick={() => handleShortcutClick(sc.text)}
              className="px-2.5 py-1 rounded-full border border-slate-200 text-[10px] font-semibold bg-white hover:bg-slate-100 text-slate-600 cursor-pointer shrink-0"
            >
              {sc.label}
            </button>
          ))}
        </div>
      )}

      {/* Chat Submission Row */}
      <div
        id="companion-footer"
        className={`p-3 border-t shrink-0 ${
          isHighContrast ? "border-yellow-400 bg-black" : "bg-white border-slate-200"
        }`}
      >
        <div className="flex items-center gap-2" id="chat-submit-group">
          <input
            id="input-chat-message"
            type="text"
            placeholder="Ask anything or request checklists..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSend();
            }}
            disabled={loading}
            className={`grow text-xs p-2.5 rounded-lg border focus:outline-none focus:ring-1 ${
              isHighContrast
                ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400 placeholder-yellow-600"
                : "bg-slate-50 border-slate-300 text-slate-800 focus:ring-blue-900 placeholder-slate-400"
            }`}
          />
          <button
            id="btn-chat-send"
            onClick={handleSend}
            disabled={loading || !inputText.trim()}
            className={`p-2.5 rounded-lg cursor-pointer transition-all flex items-center justify-center shrink-0 ${
              loading || !inputText.trim()
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : isHighContrast
                  ? "bg-yellow-400 text-black font-bold"
                  : "bg-blue-900 hover:bg-blue-800 text-white"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
