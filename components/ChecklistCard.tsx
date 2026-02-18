import React, { useState } from 'react';
import { ChecklistItem } from '../types';
import { CheckCircle2, AlertTriangle, FileCheck, MessageSquare, ChevronDown, ExternalLink } from 'lucide-react';

interface Props {
  item: ChecklistItem;
  index: number;
  forceExpanded?: boolean;
  topic?: string;
}

export const ChecklistCard: React.FC<Props> = ({ item, index, forceExpanded = false, topic }) => {
  const [isChecked, setIsChecked] = useState(false);
  const [isExpandedLocal, setIsExpandedLocal] = useState(false);

  const isExpanded = forceExpanded || isExpandedLocal;

  // Search query logic: Combine the main topic with the specific checklist item for better results
  const searchQuery = topic ? `${topic} ${item.check}` : item.check;
  const kmongSearchUrl = `https://kmong.com/search?keyword=${encodeURIComponent(searchQuery)}`;

  return (
    <div 
      className={`bg-white rounded-2xl transition-all duration-300 border ${
        isChecked 
          ? 'border-black shadow-none opacity-60' 
          : 'border-slate-200 shadow-sm hover:border-slate-300 hover:shadow-md'
      }`}
    >
      {/* Header / Main Check */}
      <div 
        className="p-6 flex items-start gap-5 cursor-pointer select-none"
        onClick={() => !forceExpanded && setIsChecked(!isChecked)}
      >
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsChecked(!isChecked);
          }}
          className={`mt-0.5 flex-shrink-0 transition-all duration-300 ${
            isChecked ? 'text-black scale-110' : 'text-slate-300 hover:text-[#92FA72]'
          }`}
        >
          <CheckCircle2 size={28} fill={isChecked ? "#92FA72" : "transparent"} strokeWidth={1.8} />
        </button>

        <div className="flex-grow pt-1">
          <h3 className={`text-xl font-bold leading-snug transition-colors duration-300 ${isChecked ? 'text-slate-400 line-through decoration-slate-300' : 'text-black'}`}>
            {item.check}
          </h3>
          <p className={`text-base mt-2 transition-colors duration-300 leading-relaxed ${isChecked ? 'text-slate-300' : 'text-slate-500'}`}>{item.why}</p>
        </div>

        {!forceExpanded && (
          <button 
            onClick={(e) => {
                e.stopPropagation();
                setIsExpandedLocal(!isExpandedLocal);
            }}
            className={`mt-1 transition-transform duration-300 p-1 rounded-md hover:bg-slate-50 ${isExpanded ? 'rotate-180 text-black' : 'text-slate-300'}`}
          >
            <ChevronDown size={24} strokeWidth={1.8} />
          </button>
        )}
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-6 pb-6 pt-2 animate-fadeIn">
          <div className="h-px w-full bg-slate-100 mb-6"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Ask Vendor */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2.5 mb-4 text-black font-bold text-sm">
                <div className="w-7 h-7 rounded-lg bg-black text-[#92FA72] flex items-center justify-center">
                   <MessageSquare size={16} fill="currentColor" strokeWidth={1.8} className="ml-0.5" />
                </div>
                <span>업체에 문의하기</span>
              </div>
              <ul className="space-y-3">
                {item.ask_vendor.map((q, i) => (
                  <li key={i} className="text-[15px] text-slate-700 flex items-start gap-3">
                    <span className="text-slate-300 mt-2 w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0"></span>
                    <span className="leading-relaxed">{q}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Proof / Deliverable */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2.5 mb-4 text-black font-bold text-sm">
                 <div className="w-7 h-7 rounded-lg bg-black text-[#92FA72] flex items-center justify-center">
                   <FileCheck size={16} strokeWidth={1.8} />
                 </div>
                <span>확인할 서류/증빙</span>
              </div>
              <ul className="space-y-3">
                {item.proof_or_deliverable.map((p, i) => (
                  <li key={i} className="text-[15px] text-slate-700 flex items-start gap-3">
                    <span className="text-slate-300 mt-2 w-1.5 h-1.5 rounded-full bg-slate-300 flex-shrink-0"></span>
                    <span className="leading-relaxed">{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Red Flags - Keep subtle red for semantic meaning but minimal style */}
          <div className="mt-4 bg-white p-6 rounded-2xl border border-red-100 shadow-[0_4px_20px_rgba(239,68,68,0.03)]">
            <div className="flex items-center gap-2.5 mb-4 text-red-600 font-bold text-sm">
              <div className="bg-red-50 p-1.5 rounded-md">
                 <AlertTriangle size={18} strokeWidth={1.8} />
              </div>
              <span>주의 사항 (Red Flags)</span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
              {item.red_flags.map((flag, i) => (
                <li key={i} className="text-[15px] text-slate-700 flex items-start gap-2.5">
                  <span className="text-red-500 font-bold min-w-[12px] mt-0.5">!</span>
                  <span className="leading-relaxed">{flag}</span>
                </li>
              ))}
            </ul>
          </div>
          
          {/* CONTEXTUAL CTA: Directly connects pain point (complexity) to solution (Kmong) */}
          {!forceExpanded && topic && (
             <div className="mt-6">
                <a 
                   href={kmongSearchUrl} 
                   target="_blank" 
                   rel="noreferrer"
                   className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-bold hover:bg-black hover:text-[#92FA72] hover:border-black transition-all group"
                >
                   <span>이 항목 전문가 찾기</span>
                   <ExternalLink size={16} strokeWidth={1.8} className="group-hover:translate-x-0.5 transition-transform" />
                </a>
             </div>
          )}
        </div>
      )}
    </div>
  );
};