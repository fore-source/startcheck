import React, { useState, useCallback, useRef, useEffect } from 'react';
import { generateChecklist } from './services/geminiService';
import { GeneratorState } from './types';
import { ChecklistCard } from './components/ChecklistCard';
import { EmptyState } from './components/EmptyState';
import { ArrowRight, Loader2, ShieldCheck, LayoutGrid, ChevronDown, ChevronUp, Link as LinkIcon, Briefcase, Store, Search, ExternalLink, Share2 } from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<GeneratorState>({
    loading: false,
    data: null,
    error: null,
    currentTopic: '',
    currentMode: 'outsourcing',
    kmongServices: [],
    kmongLoading: false,
  });

  const [inputVal, setInputVal] = useState('');
  const [activeMode, setActiveMode] = useState<'startup' | 'outsourcing'>('outsourcing');
  const [hasStarted, setHasStarted] = useState(false);
  const [expandedSection, setExpandedSection] = useState<number | null>(null);
  const [showStickyCTA, setShowStickyCTA] = useState(false);

  const topRef = useRef<HTMLDivElement>(null);

  // Scroll listener for Sticky CTA
  useEffect(() => {
    const handleScroll = () => {
      if (!state.data) {
        setShowStickyCTA(false);
        return;
      }
      // Show sticky CTA after scrolling down a bit (e.g., 300px)
      if (window.scrollY > 300) {
        setShowStickyCTA(true);
      } else {
        setShowStickyCTA(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [state.data]);

  const handleSearch = useCallback(async (topic: string, mode: 'startup' | 'outsourcing') => {
    if (!topic.trim()) return;
    
    setHasStarted(true);
    setActiveMode(mode);
    
    // Reset data and start loading
    setState(prev => ({ 
      ...prev, 
      loading: true, 
      error: null, 
      currentTopic: topic, 
      currentMode: mode,
      kmongServices: [],
      kmongLoading: false 
    }));
    setInputVal(topic);

    // Update URL immediately to reflect user intent
    try {
      const pendingUrl = new URL(window.location.href);
      pendingUrl.searchParams.set('topic', topic);
      pendingUrl.searchParams.set('mode', mode);
      window.history.replaceState({}, '', pendingUrl.toString());
    } catch (e) {
      console.warn("URL update failed (sandbox environment):", e);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      // 1. Fetch Checklist
      const result = await generateChecklist(topic, mode);
      
      // Update state with result and normalize the currentTopic to the Korean one returned by AI
      setState(prev => ({
        ...prev,
        loading: false,
        data: result,
        currentTopic: result.topic, // Use normalized Korean topic
      }));
      
      // Also update the input field to show the normalized Korean topic
      setInputVal(result.topic);

      // Update URL with normalized topic for sharing
      try {
        const finalUrl = new URL(window.location.href);
        finalUrl.searchParams.set('topic', result.topic);
        finalUrl.searchParams.set('mode', mode);
        window.history.pushState({}, '', finalUrl.toString());
      } catch (e) {
        console.warn("URL update failed (sandbox environment):", e);
      }

    } catch (error: any) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message || '전문가 연결 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
        kmongLoading: false
      }));
    }
  }, []);

  // Handle URL params on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const topicParam = params.get('topic');
    const modeParam = params.get('mode');

    if (topicParam && (modeParam === 'startup' || modeParam === 'outsourcing')) {
        handleSearch(topicParam, modeParam as 'startup' | 'outsourcing');
    }
  }, [handleSearch]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(inputVal, activeMode);
  };

  const resetState = () => {
    setState({ loading: false, data: null, error: null, currentTopic: '', currentMode: 'outsourcing', kmongServices: [], kmongLoading: false });
    setInputVal('');
    setHasStarted(false);
    setActiveMode('outsourcing');
    setShowStickyCTA(false);
    
    // Clear URL params
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('topic');
      url.searchParams.delete('mode');
      window.history.pushState({}, '', url.toString());
    } catch (e) {
      console.warn("URL update failed (sandbox environment):", e);
    }
  };

  const toggleSection = (idx: number) => {
    setExpandedSection(expandedSection === idx ? null : idx);
  };

  const handleShare = async () => {
    const currentUrl = window.location.href;
    const shareData = {
      title: '외주, 놓치지 않을거에요',
      text: `${state.currentTopic} 필수 점검 가이드를 확인해보세요.`,
      url: currentUrl,
    };

    const copyToClipboard = async () => {
      try {
        await navigator.clipboard.writeText(currentUrl);
        alert('링크가 복사되었습니다. 원하시는 곳에 붙여넣기 해주세요.');
      } catch (clipboardErr) {
        console.error('Clipboard failed:', clipboardErr);
        alert('링크 복사에 실패했습니다. URL을 직접 복사해주세요.');
      }
    };

    try {
      // Check if navigator.share exists and the URL is http/https (some browsers reject other protocols)
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        await copyToClipboard();
      }
    } catch (err) {
      console.warn('Share API failed, falling back to clipboard:', err);
      // Fallback to clipboard if share fails (e.g. Invalid URL or user cancellation)
      await copyToClipboard();
    }
  };

  // Initial Landing Screen
  if (!hasStarted) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-black selection:bg-[#92FA72] selection:text-black">
        <header className="absolute top-0 w-full p-6 flex justify-between items-center z-10">
          <div className="flex items-center gap-2.5 group cursor-pointer" onClick={resetState}>
             <div className="bg-black text-[#92FA72] p-1.5 rounded-lg">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
             </div>
          </div>
        </header>

        <main className="flex-grow flex flex-col items-center justify-center px-4 animate-fadeIn">
          <div className="text-center mb-12 mt-10 md:mt-0">
            {/* H1 */}
            <h1 className="text-4xl md:text-6xl font-black text-black mb-5 tracking-tighter leading-[1.15]">
              외주,<br/>
              놓치지 않을거에요.
            </h1>

            {/* H2 */}
            <h2 className="text-xl md:text-2xl font-bold text-slate-800 mb-8">
              전문가 수준으로 <span className="inline-block relative">
                <span className="relative z-10">완벽하게</span>
                <span className="absolute bottom-1 left-0 w-full h-3 bg-[#92FA72] -z-0"></span>
              </span> 점검해 보세요.
            </h2>

            {/* H3 / Description */}
            <p className="text-base md:text-lg text-slate-600 max-w-xl mx-auto leading-relaxed">
              맞춤형 체크리스트를 통해<br/>
              예상치 못한 문제와 추가 비용을<br/>
              사전에 방지할 수 있습니다.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 w-full max-w-4xl">
            <button
              onClick={() => {
                setHasStarted(true);
                setActiveMode('startup');
              }}
              className="group relative bg-white border-2 border-slate-100 hover:border-black p-8 rounded-3xl text-left transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              <div className="bg-slate-100 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-black group-hover:text-[#92FA72] transition-colors">
                <Store size={28} strokeWidth={1.8} />
              </div>
              <h3 className="text-2xl font-bold text-black mb-2 group-hover:underline decoration-2 decoration-[#92FA72] underline-offset-4">
                창업 준비,<br/>무엇을 놓쳤는지 확인하기
              </h3>
              <p className="text-slate-500 mt-4 flex items-center gap-2 text-sm font-medium">
                창업 체크리스트 시작하기 <ArrowRight size={16} strokeWidth={1.8} className="group-hover:translate-x-1 transition-transform" />
              </p>
            </button>

            <button
              onClick={() => {
                setHasStarted(true);
                setActiveMode('outsourcing');
              }}
              className="group relative bg-white border-2 border-slate-100 hover:border-black p-8 rounded-3xl text-left transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
            >
              <div className="bg-[#92FA72] w-14 h-14 rounded-2xl flex items-center justify-center mb-6 text-black border border-black/10">
                <Briefcase size={28} strokeWidth={1.8} />
              </div>
              <h3 className="text-2xl font-bold text-black mb-2 group-hover:underline decoration-2 decoration-[#92FA72] underline-offset-4">
                외주 의뢰,<br/>무엇을 놓쳤는지 확인하기
              </h3>
              <p className="text-slate-500 mt-4 flex items-center gap-2 text-sm font-medium">
                용역 관리 체크리스트 시작하기 <ArrowRight size={16} strokeWidth={1.8} className="group-hover:translate-x-1 transition-transform" />
              </p>
            </button>
          </div>
        </main>
      </div>
    );
  }

  // Main App Screen (Search + Results)
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans text-black selection:bg-[#92FA72] selection:text-black">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2.5 group cursor-pointer" 
            onClick={resetState} 
            role="button"
          >
            <div className="bg-black text-[#92FA72] p-1.5 rounded-lg group-hover:bg-[#92FA72] group-hover:text-black transition-colors duration-300">
              <ShieldCheck className="w-5 h-5" strokeWidth={1.8} />
            </div>
          </div>
          
          <div className="flex bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveMode('startup')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeMode === 'startup' ? 'bg-white shadow-sm text-black' : 'text-slate-500 hover:text-slate-800'}`}
              >
                창업
              </button>
              <button
                onClick={() => setActiveMode('outsourcing')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${activeMode === 'outsourcing' ? 'bg-white shadow-sm text-black' : 'text-slate-500 hover:text-slate-800'}`}
              >
                외주
              </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow px-4 pb-20" ref={topRef}>
        <div className="max-w-4xl mx-auto mt-8">
          
          {/* Search Bar Area */}
          <div className={`transition-all duration-500 ease-out ${state.data ? 'mb-10 opacity-100' : 'mb-0 opacity-100'}`}>
             <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-black mb-2">
                   {activeMode === 'startup' ? '창업 준비,' : '외주 관리,'} 완벽하게 챙겨드릴게요.
                </h2>
             </div>

             <form onSubmit={handleFormSubmit} className="relative group max-w-2xl mx-auto">
                <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400">
                    <Search size={20} strokeWidth={1.8} />
                </div>
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={activeMode === 'startup' ? "준비 중인 사업 분야를 입력해 주세요." : "찾고 계신 외주 분야를 입력해 주세요."}
                  className="w-full p-5 pl-14 pr-20 text-lg rounded-full border-2 border-slate-200 shadow-sm focus:border-black focus:ring-0 transition-all outline-none placeholder:text-slate-400 bg-white"
                  disabled={state.loading}
                  autoFocus
                />
                <button 
                  type="submit" 
                  disabled={state.loading || !inputVal.trim()}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-3 bg-[#92FA72] text-black rounded-full hover:bg-[#87F967] hover:scale-105 disabled:bg-slate-100 disabled:text-slate-300 disabled:scale-100 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  {state.loading ? <Loader2 className="animate-spin w-5 h-5" strokeWidth={1.8} /> : <ArrowRight className="w-5 h-5" strokeWidth={1.8} />}
                </button>
             </form>
          </div>

          {/* Content Area */}
          <div className="min-h-[400px]">
            {state.loading ? (
              <div className="flex flex-col items-center justify-center py-32 text-center animate-fadeIn">
                <div className="relative mb-10">
                  {/* Glow effect */}
                  <div className="absolute inset-0 bg-[#92FA72] rounded-3xl blur-2xl opacity-40 animate-pulse"></div>
                  
                  {/* Loading Container */}
                  <div className="relative w-24 h-24 bg-white rounded-3xl overflow-hidden shadow-xl border border-slate-100 z-10">
                    {/* Liquid Animation Layer */}
                    <div className="liquid-shape"></div>
                    
                    {/* K Logo Layer */}
                    <div className="absolute inset-0 flex items-center justify-center z-20">
                      <span className="font-black text-6xl text-black pb-1 font-sans">k</span>
                    </div>
                  </div>
                </div>

                <h3 className="text-2xl md:text-3xl font-bold text-black mb-2">
                  AI가 분석중입니다.
                </h3>
                 <p className="text-lg text-slate-600 font-medium mb-4">
                  생각보다 금방 끝나요. 잠시만 기다려주세요.
                </p>
                <p className="text-slate-400 text-sm leading-relaxed">
                  <span className="font-semibold text-slate-600">"{inputVal}"</span> 관련 필수 항목을 정리하고,<br/>
                  법률/윤리적 리스크가 없는지 확인하고 있습니다.
                </p>
              </div>
            ) : state.error ? (
              <div className="bg-white border-2 border-slate-100 rounded-3xl p-10 text-center shadow-sm">
                <p className="text-red-600 font-bold mb-3 text-lg">오류가 발생했습니다.</p>
                <p className="text-slate-500 mb-6">{state.error}</p>
                <button 
                  onClick={() => handleSearch(inputVal, activeMode)}
                  className="px-6 py-3 bg-black text-[#92FA72] font-bold rounded-xl text-sm hover:bg-slate-800 transition-colors"
                >
                  다시 시도하기
                </button>
              </div>
            ) : state.data ? (
              <div className="space-y-12 animate-fadeIn pb-20">
                
                {/* PDF Download removed to simplify dependencies */}
                <div className="flex justify-end gap-2 mb-4 print:hidden">
                   <button
                    onClick={handleShare}
                    className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-50 transition-all shadow-sm active:scale-95"
                  >
                    <Share2 size={16} strokeWidth={1.8} />
                    공유하기
                  </button>
                </div>

                {/* VISIBLE CHECKLIST (User Interactive) */}
                <div id="checklist-content">
                  {/* Header Section */}
                  <div className="text-center md:text-left mb-8 px-4">
                    <div className="inline-block bg-[#92FA72] px-3 py-1 rounded-full text-xs font-bold mb-2 uppercase tracking-wide text-black">
                      {state.data.mode === 'startup' ? 'Startup Checklist' : 'Outsourcing Checklist'}
                    </div>
                    <h2 className="text-3xl md:text-4xl font-bold text-black tracking-tight leading-tight">
                      <span className="underline decoration-4 decoration-[#92FA72] underline-offset-4">{state.data.topic}</span> 필수 점검 가이드
                    </h2>
                    <p className="text-slate-500 mt-3 text-lg">
                      총 {state.data.top_10.length + state.data.sections.reduce((acc, sec) => acc + sec.items.length, 0)}개의 체크포인트가 발견되었습니다.
                    </p>
                  </div>

                  {/* TOP 10 Section */}
                  <section className="px-4">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="bg-black text-white p-2 rounded-lg">
                        <LayoutGrid size={20} strokeWidth={1.8} />
                      </div>
                      <h3 className="text-2xl font-bold text-black">핵심 TOP 10</h3>
                    </div>
                    <div className="grid gap-4">
                      {state.data.top_10.map((item, index) => (
                        <ChecklistCard key={`top10-${index}`} item={item} index={index} topic={state.data!.topic} />
                      ))}
                    </div>
                  </section>

                  {/* Detailed Sections */}
                  <section className="px-4 mt-12">
                     <div className="flex items-center gap-3 mb-6">
                      <div className="bg-white border border-slate-200 text-black p-2 rounded-lg">
                        <LayoutGrid size={20} strokeWidth={1.8} />
                      </div>
                      <h3 className="text-2xl font-bold text-black">상세 체크리스트</h3>
                    </div>
                    
                    <div className="space-y-4">
                      {state.data.sections.map((section, idx) => (
                        <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition-all">
                          <button 
                            onClick={() => toggleSection(idx)}
                            className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50 transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              <span className="bg-slate-100 text-slate-600 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">
                                {idx + 1}
                              </span>
                              <h4 className="text-xl font-bold text-slate-800">{section.title}</h4>
                              <span className="text-sm text-slate-400 font-medium bg-slate-50 px-2 py-1 rounded">
                                {section.items.length}개 항목
                              </span>
                            </div>
                            {expandedSection === idx ? <ChevronUp className="text-slate-400" strokeWidth={1.8} /> : <ChevronDown className="text-slate-400" strokeWidth={1.8} />}
                          </button>
                          
                          {expandedSection === idx && (
                            <div className="p-6 pt-0 border-t border-slate-100 bg-slate-50/30">
                              <div className="mt-6 space-y-4">
                                {section.items.map((item, itemIdx) => (
                                  <ChecklistCard key={`sec-${idx}-${itemIdx}`} item={item} index={itemIdx} topic={state.data!.topic} />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Related Nodes - Only visible for startups */}
                {state.data.mode === 'startup' && (
                  <section className="bg-slate-900 rounded-3xl p-8 md:p-10 text-white relative overflow-hidden mx-4">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-[#92FA72] opacity-10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                    
                    <h3 className="text-xl font-bold mb-2 flex items-center gap-2 relative z-10">
                      <LinkIcon size={20} className="text-[#92FA72]" strokeWidth={1.8} />
                      이 창업에 필요한 외주들
                    </h3>
                    <p className="text-slate-400 mb-6 text-sm relative z-10">
                       항목을 선택하여 체크리스트를 확인해 보세요.
                    </p>

                    <div className="flex flex-wrap gap-3 relative z-10">
                      {state.data.related_nodes.map((node, i) => (
                        <button
                          key={i}
                          onClick={() => handleSearch(node.slug, node.type)}
                          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-[#92FA72] hover:text-black transition-all border border-slate-700 hover:border-[#92FA72] group"
                        >
                          <span className="text-xs font-bold uppercase opacity-50">{node.type === 'startup' ? 'BIZ' : 'OUT'}</span>
                          <span className="font-medium">{node.name}</span>
                          <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" strokeWidth={1.8} />
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Marketing Text */}
                <div className="text-center mt-10 mb-2 px-4 animate-fadeIn">
                  <p className="text-lg md:text-xl text-slate-700 font-medium leading-relaxed">
                    <span className="font-bold">'크몽'</span>에서는 비즈니스에 필요한 전문가들을<br/>
                    <span className="font-bold">빠르게, 편하게, 쉽게</span> 찾아 맡길 수 있습니다.
                  </p>
                  <p className="text-slate-500 mt-2">
                    따로 찾기보다 전문가에게 맡겨보세요 👇🏻
                  </p>
                </div>

                {/* KMONG Recommendations Section */}
                <section className="mx-4 pt-4 pb-8">
                  <a 
                    href={`https://kmong.com/search?keyword=${state.currentTopic}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="block w-full bg-black text-white rounded-3xl p-8 text-center shadow-xl hover:shadow-2xl hover:scale-[1.01] transition-all duration-300 group relative overflow-hidden"
                  >
                     <div className="relative z-10 flex flex-col items-center justify-center gap-2 md:gap-3">
                        <span className="text-xl md:text-3xl font-bold tracking-tight">
                           <span className="text-[#92FA72]">{state.currentTopic}</span> 전문가 찾기
                        </span>
                        <div className="flex items-center justify-center gap-2 text-xl md:text-3xl font-bold tracking-tight">
                           <span>크몽에서 바로 확인하기</span>
                           <ExternalLink size={24} className="text-[#92FA72] group-hover:translate-x-1 transition-transform" strokeWidth={1.8} />
                        </div>
                     </div>
                     
                     {/* Decorative subtle glow */}
                     <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#92FA72] opacity-20 rounded-full blur-3xl"></div>
                     <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-[#92FA72] opacity-10 rounded-full blur-3xl"></div>
                  </a>
                </section>

                {/* Disclaimer */}
                <div className="mt-6 mx-4 p-8 bg-slate-50 border border-slate-200 rounded-3xl text-center text-slate-500 text-xs leading-relaxed">
                  <p className="font-bold mb-2 text-slate-700 text-sm">⚠️ 면책 조항</p>
                  <p className="break-keep text-slate-400">
                    본 서비스에서 제공하는 체크리스트와 모든 정보는 일반적인 가이드라인을 제공하기 위한 참고 자료입니다.
                    비즈니스 환경과 개별적인 계약 조건에 따라 법적 판단이 달라질 수 있으므로, 실제 계약 체결 및 업무 진행 시에는 반드시 법률 전문가(변호사, 노무사 등)의 자문을 구하십시오.
                    <br className="my-2 block content-['']" />
                    '외주, 놓치지 않을거에요'는 본 정보를 활용하여 발생한 어떠한 법적 분쟁, 손해, 손실에 대해서도 책임을 지지 않으며, 이를 보증하지 않습니다.
                  </p>
                </div>
              </div>
            ) : (
              <EmptyState onSelectCategory={handleSearch} mode={activeMode} />
            )}
          </div>
        </div>

        {/* Sticky Bottom CTA for Mobile/Desktop */}
        <div 
           className={`fixed bottom-0 left-0 w-full p-4 bg-white/90 backdrop-blur-md border-t border-slate-200 z-50 transition-transform duration-300 flex items-center justify-center shadow-[0_-5px_20px_rgba(0,0,0,0.05)] ${showStickyCTA ? 'translate-y-0' : 'translate-y-full'}`}
        >
           <a 
              href="https://kmong.com/" 
              target="_blank" 
              rel="noreferrer"
              className="w-full max-w-4xl flex items-center justify-between bg-black text-white px-6 py-3.5 rounded-2xl hover:bg-slate-900 transition-colors group"
           >
              <div className="flex flex-col">
                 <span className="text-[#92FA72] text-xs font-bold uppercase mb-0.5">Solution</span>
                 <span className="font-bold text-sm md:text-base">이 모든 체크리스트, 전문가에게 맡기려면?</span>
              </div>
              <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg group-hover:bg-white/20 transition-colors">
                 <span className="font-bold text-sm">크몽 바로가기</span>
                 <ArrowRight size={16} />
              </div>
           </a>
        </div>
      </main>
    </div>
  );
};

export default App;