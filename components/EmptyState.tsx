import React from 'react';
import { 
  Search, Briefcase, Code, PenTool, TrendingUp, Paintbrush, Store, 
  Coffee, ShoppingBag, Dumbbell, Scissors, Utensils, Shirt, 
  Stethoscope, Scale, Monitor, Bot, Package, FileImage, MapPin, Megaphone 
} from 'lucide-react';

interface Props {
  onSelectCategory: (category: string, mode: 'startup' | 'outsourcing') => void;
  mode: 'startup' | 'outsourcing';
}

export const EmptyState: React.FC<Props> = ({ onSelectCategory, mode }) => {
  const startupExamples = [
    { icon: <Coffee size={18} strokeWidth={1.8} />, label: "카페" },
    { icon: <Utensils size={18} strokeWidth={1.8} />, label: "음식점" },
    { icon: <Scissors size={18} strokeWidth={1.8} />, label: "네일샵" },
    { icon: <Shirt size={18} strokeWidth={1.8} />, label: "패션 쇼핑몰" },
    { icon: <ShoppingBag size={18} strokeWidth={1.8} />, label: "스마트스토어" },
    { icon: <Stethoscope size={18} strokeWidth={1.8} />, label: "병원 개원" },
    { icon: <Scale size={18} strokeWidth={1.8} />, label: "변호사 사무실" },
  ];

  const outsourcingExamples = [
    { icon: <PenTool size={18} strokeWidth={1.8} />, label: "로고 디자인" },
    { icon: <Monitor size={18} strokeWidth={1.8} />, label: "홈페이지 개발" },
    { icon: <Bot size={18} strokeWidth={1.8} />, label: "AI 모델" },
    { icon: <Package size={18} strokeWidth={1.8} />, label: "화장품 패키지" },
    { icon: <FileImage size={18} strokeWidth={1.8} />, label: "의류 상세페이지" },
    { icon: <MapPin size={18} strokeWidth={1.8} />, label: "네이버 플레이스 세팅" },
    { icon: <Megaphone size={18} strokeWidth={1.8} />, label: "맛집 인플루언서 바이럴" },
  ];

  const items = mode === 'startup' ? startupExamples : outsourcingExamples;
  const title = mode === 'startup' ? "다른 사장님들이 많이 찾는 분야" : "가장 많이 찾는 외주 분야";

  return (
    <div className="flex flex-col items-center justify-center py-8 text-center px-4 animate-fadeIn">
      <p className="text-sm text-slate-400 mb-6 font-bold uppercase tracking-widest flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${mode === 'startup' ? 'bg-black' : 'bg-[#92FA72]'}`}></span>
        {title}
      </p>

      <div className="flex flex-wrap justify-center gap-3 max-w-3xl">
        {items.map((item) => (
          <button
            key={item.label}
            onClick={() => onSelectCategory(item.label, mode)}
            className="group flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 font-semibold transition-all hover:border-black hover:bg-black hover:text-[#92FA72] hover:shadow-lg hover:-translate-y-1"
          >
            <span className="text-slate-400 group-hover:text-[#92FA72] transition-colors">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
};