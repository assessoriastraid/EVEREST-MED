import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PenTool, FileText, Send, Sparkles, Trophy, BookOpen, Clock, RefreshCw, Check, CheckCircle2, Award, ChevronDown, ChevronUp, Image as ImageIcon, Upload, Camera, X } from 'lucide-react';
import { EssayDraft } from '../types';

type EssayStudioProps = {
  essays: EssayDraft[];
  onAddEssay: (essay: Omit<EssayDraft, 'id'>) => void;
  onUpdateEssay: (essay: EssayDraft) => void;
  onDeleteEssay: (id: string) => void;
};

const essayThemes = [
  "Caminhos para combater a crise de saúde mental entre jovens médicos no Brasil",
  "A democratização do acesso ao diagnóstico de câncer e tratamento especializado no SUS",
  "Os desafios para combater a automedicação e o descarte incorreto de resíduos químicos no Brasil",
  "A importância do atendimento humanizado no SUS frente à vulnerabilidade socioeconômica",
  "Desafios para combater a negligência governamental com saneamento básico e epidemias nas periferias",
  "Impactos da inteligência artificial e telemedicina na relação médico-paciente brasileira"
];

export function EssayStudio({
  essays,
  onAddEssay,
  onUpdateEssay,
  onDeleteEssay
}: EssayStudioProps) {
  const [selectedTheme, setSelectedTheme] = useState(essayThemes[0]);
  const [essayTitle, setEssayTitle] = useState('');
  const [essayContent, setEssayContent] = useState('');
  
  // Submission mode: 'text' or 'image'
  const [submissionMode, setSubmissionMode] = useState<'text' | 'image'>('text');
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  
  // Active essay being viewed/edited
  const [viewingEssayId, setViewingEssayId] = useState<string | null>(null);
  
  // Structured helpers accordion
  const [showOutlineHelper, setShowOutlineHelper] = useState(true);

  // Stats
  const charCount = essayContent.length;
  const wordCount = essayContent.trim() === '' ? 0 : essayContent.trim().split(/\s+/).length;
  const estLines = Math.min(30, Math.ceil(charCount / 65));

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        alert("A imagem selecionada é muito grande. Escolha uma foto de até 8MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImageBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEvaluateEssay = async () => {
    if (submissionMode === 'text') {
      if (!essayContent || essayContent.trim().length < 100) {
        alert("Por favor, escreva uma redação mais detalhada (mínimo de 100 caracteres) antes de enviar para correção.");
        return;
      }
    } else {
      if (!selectedImageBase64) {
        alert("Por favor, selecione ou tire uma foto legível da sua folha de redação.");
        return;
      }
    }
    
    setIsEvaluating(true);
    try {
      const response = await fetch('/api/evaluate-essay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: essayTitle || "Sem título",
          theme: selectedTheme,
          content: submissionMode === 'text' ? essayContent : "Redação enviada em formato de imagem (Manuscrita)",
          imageUrl: submissionMode === 'image' ? selectedImageBase64 : undefined
        })
      });

      if (!response.ok) throw new Error("Falha na correção.");
      const result = await response.json();

      const newEssay: Omit<EssayDraft, 'id'> = {
        title: essayTitle || "Sem título",
        theme: selectedTheme,
        date: new Date().toLocaleDateString('pt-BR'),
        status: 'Corrigido',
        content: submissionMode === 'text' ? essayContent : "[Foto da Folha de Redação Manuscrita Processada]",
        imageUrl: submissionMode === 'image' ? selectedImageBase64 || undefined : undefined,
        score: result.score,
        feedbackC1: result.c1,
        feedbackC2: result.c2,
        feedbackC3: result.c3,
        feedbackC4: result.c4,
        feedbackC5: result.c5,
        feedbackDetails: result.feedbackDetails
      };

      onAddEssay(newEssay);
      
      // Reset drafting panel
      setEssayTitle('');
      setEssayContent('');
      setSelectedImageBase64(null);
      alert("Sua redação foi analisada e corrigida com sucesso pela Inteligência Multimodal ENEM!");
    } catch (e) {
      console.error(e);
      alert("Houve um erro ao solicitar a correção da redação. Verifique sua conexão.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const selectedEssay = essays.find(e => e.id === viewingEssayId);

  const competencyLabels = [
    { key: 'feedbackC1', label: 'C1: Norma Culta', desc: 'Domínio da norma escrita padrão da língua portuguesa.' },
    { key: 'feedbackC2', label: 'C2: Repertório & Tema', desc: 'Compreensão do tema e uso de repertórios socioculturais.' },
    { key: 'feedbackC3', label: 'C3: Projeto de Texto', desc: 'Seleção, organização e interpretação de argumentos.' },
    { key: 'feedbackC4', label: 'C4: Coesão', desc: 'Demonstração de coesão e conectivos entre parágrafos.' },
    { key: 'feedbackC5', label: 'C5: Proposta de Intervenção', desc: 'Elaboração de proposta com os 5 elementos obrigatórios.' }
  ];

  return (
    <div className="space-y-8 text-neutral-100">
      
      {/* Header */}
      <div className="screen-intro">
        <h1 className=" text-2xl font-bold text-white flex items-center gap-2">
          <PenTool className="w-6 h-6 text-red-500" /> Estúdio de redação
        </h1>
        <p className="text-xs text-neutral-400 mt-1">Escreva seu texto e veja o que pode melhorar em cada competência do ENEM.</p>
      </div>

      {/* Draft history and Writer splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Draft list (4/12 width) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-2xl bg-panel border border-zinc-800 space-y-4">
            <h3 className="font-bold text-white text-sm flex items-center justify-between">
              <span>Seus Textos ({essays.length})</span>
              {viewingEssayId && (
                <button 
                  onClick={() => setViewingEssayId(null)}
                  className="text-xs text-red-500 hover:underline font-semibold"
                >
                  Novo Rascunho
                </button>
              )}
            </h3>

            <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
              {essays.length > 0 ? (
                essays.map((essay) => (
                  <div 
                    key={essay.id}
                    onClick={() => setViewingEssayId(essay.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      viewingEssayId === essay.id 
                        ? 'bg-red-950/10 border-red-500/30 shadow-lg' 
                        : 'bg-canvas/60 border-zinc-800/80 hover:bg-panel/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] text-neutral-500 font-bold">{essay.date}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                        essay.score && essay.score >= 900 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : essay.score && essay.score >= 800 
                          ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {essay.score !== undefined ? `${essay.score} pts` : 'Sem nota'}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white truncate">{essay.title || "Rascunho Sem Título"}</h4>
                    <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">{essay.theme}</p>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center rounded-xl bg-canvas/30 border border-zinc-800/50 text-neutral-500 text-xs">
                  Nenhuma redação enviada ainda. Escreva seu primeiro rascunho ao lado!
                </div>
              )}
            </div>
          </div>

          {/* Quick info panel */}
          <div className="p-4 rounded-xl bg-panel/40 border border-zinc-800 space-y-2 text-xs text-neutral-400">
            <h5 className="font-bold text-neutral-200">Competências ENEM (200 pts cada):</h5>
            <ol className="list-decimal list-inside space-y-1 text-[11px]">
              <li>Gramática e Norma Culta</li>
              <li>Repertório e Adequação ao Tema</li>
              <li>Estrutura e Coerência de Idéias</li>
              <li>Coesão Gramatical e Conectivos</li>
              <li>Proposta de Intervenção Detalhada</li>
            </ol>
          </div>
        </div>

        {/* Right Column: Active Writer / Reader panel (8/12 width) */}
        <div className="lg:col-span-8 space-y-6">
          
          <AnimatePresence mode="wait">
            {!viewingEssayId ? (
              // EDITING AND WRITING MODE
              <motion.div 
                key="write-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-6 rounded-2xl bg-panel border border-zinc-800 space-y-6 shadow-sm"
              >
                <div className="flex items-center gap-2 text-red-500 font-bold text-sm border-b border-zinc-800 pb-3">
                  <PenTool className="w-4 h-4" /> Escrever Nova Redação
                </div>

                <div className="space-y-4">
                  {/* Theme Select */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">Escolha o Tema de Redação</label>
                    <select 
                      value={selectedTheme}
                      onChange={(e) => setSelectedTheme(e.target.value)}
                      className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                    >
                      {essayThemes.map((theme, idx) => (
                        <option key={idx} value={theme}>{theme}</option>
                      ))}
                    </select>
                  </div>

                  {/* Title */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">Título da Redação (Opcional)</label>
                    <input 
                      type="text" 
                      placeholder="Insira o título de sua redação..."
                      value={essayTitle}
                      onChange={(e) => setEssayTitle(e.target.value)}
                      className="w-full px-3 py-2.5 bg-canvas border border-zinc-800 rounded-lg text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-red-500"
                    />
                  </div>

                  {/* Structural Guide Helper Accordion */}
                  <div className="border border-zinc-800 rounded-xl overflow-hidden bg-canvas/30">
                    <div 
                      onClick={() => setShowOutlineHelper(!showOutlineHelper)}
                      className="p-3 bg-canvas/60 cursor-pointer flex items-center justify-between text-xs font-bold text-neutral-300"
                    >
                      <span className="flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-red-500" /> Checklist Estrutural ENEM</span>
                      {showOutlineHelper ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>

                    {showOutlineHelper && (
                      <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4 text-[11px] text-neutral-400 leading-relaxed border-t border-zinc-800">
                        <div className="space-y-1 bg-canvas/50 p-2.5 rounded border border-zinc-900">
                          <span className="font-semibold text-red-500">1. INTRODUÇÃO</span>
                          <p>Apresente o tema usando uma alusão histórica/filosófica e firme sua tese com 2 argumentos claros.</p>
                        </div>
                        <div className="space-y-1 bg-canvas/50 p-2.5 rounded border border-zinc-900">
                          <span className="font-semibold text-red-500">2. DESENVOLVIMENTO 1</span>
                          <p>Tópico frasal abordando o Argumento 1. Insira repertório e problematize a questão.</p>
                        </div>
                        <div className="space-y-1 bg-canvas/50 p-2.5 rounded border border-zinc-900">
                          <span className="font-semibold text-red-500">3. DESENVOLVIMENTO 2</span>
                          <p>Analise o Argumento 2. Use conectivos interparágrafos e valide com fatos/dados.</p>
                        </div>
                        <div className="space-y-1 bg-canvas/50 p-2.5 rounded border border-zinc-900">
                          <span className="font-semibold text-red-500">4. INTERVENÇÃO</span>
                          <p>Apresente: <span className="text-white font-bold">Agente + Ação + Modo + Detalhamento + Efeito</span>.</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submission Mode Toggle (Text vs Image) */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider block">
                      Formato do Envio da Redação
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSubmissionMode('text')}
                        className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                          submissionMode === 'text'
                            ? 'bg-red-600/20 border-red-500 text-white shadow-md'
                            : 'bg-canvas border-zinc-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        <FileText className="w-4 h-4" /> Digitar Texto
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubmissionMode('image')}
                        className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                          submissionMode === 'image'
                            ? 'bg-red-600/20 border-red-500 text-white shadow-md'
                            : 'bg-canvas border-zinc-800 text-neutral-400 hover:text-white'
                        }`}
                      >
                        <Camera className="w-4 h-4 text-red-400" /> Enviar Foto / Imagem (Manuscrita)
                      </button>
                    </div>
                  </div>

                  {submissionMode === 'text' ? (
                    /* Body Text */
                    <div className="space-y-1.5 relative">
                      <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider flex justify-between items-center">
                        <span>Texto de Redação (Folha ENEM)</span>
                        <span className="text-zinc-500 normal-case">Dica: Escreva até 30 linhas</span>
                      </label>
                      <textarea 
                        placeholder="Comece sua redação dissertativa-argumentativa aqui... Use conectivos formais e mantenha uma estrutura clara dividida em parágrafos."
                        value={essayContent}
                        onChange={(e) => setEssayContent(e.target.value)}
                        rows={14}
                        className="w-full px-4 py-3 bg-canvas border border-zinc-800 rounded-xl text-sm text-white placeholder-neutral-700 font-serif leading-relaxed focus:outline-none focus:border-red-500"
                      />
                      
                      {/* Live indicators */}
                      <div className="absolute bottom-3 right-3 flex items-center gap-3 bg-panel/90 px-3 py-1.5 rounded-lg border border-zinc-800 text-[11px] font-mono font-bold text-neutral-300">
                        <span>{charCount} chars</span>
                        <span className="text-zinc-600">|</span>
                        <span>{wordCount} palavras</span>
                        <span className="text-zinc-600">|</span>
                        <span className={estLines >= 30 ? "text-red-500 font-semibold" : "text-emerald-500"}>
                          ~ {estLines}/30 Linhas
                        </span>
                      </div>
                    </div>
                  ) : (
                    /* Image Upload Mode */
                    <div className="space-y-3 p-6 rounded-2xl bg-canvas border border-zinc-800 text-center space-y-4">
                      <div className="space-y-1">
                        <Camera className="w-10 h-10 text-red-500 mx-auto" />
                        <h4 className="text-sm font-bold text-white">Upload da Folha de Redação Manuscrita</h4>
                        <p className="text-xs text-neutral-400 max-w-md mx-auto">
                          Tire uma foto bem iluminada e legível da sua folha de redação escrita à mão. Nossa IA lerá sua caligrafia e fará a correção pelos critérios do ENEM.
                        </p>
                      </div>

                      {selectedImageBase64 ? (
                        <div className="relative max-w-sm mx-auto rounded-xl overflow-hidden border border-zinc-700 bg-black">
                          <img 
                            src={selectedImageBase64} 
                            alt="Redação manuscrita" 
                            className="w-full h-auto max-h-80 object-contain mx-auto"
                          />
                          <button
                            type="button"
                            onClick={() => setSelectedImageBase64(null)}
                            className="absolute top-2 right-2 p-1.5 bg-black/80 hover:bg-red-600 text-white rounded-full transition"
                            title="Remover foto"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-panel border border-zinc-700 hover:border-red-500 text-white font-bold text-xs cursor-pointer transition shadow-lg">
                          <Upload className="w-4 h-4 text-red-400" />
                          <span>Selecionar / Tirar Foto da Redação</span>
                          <input 
                            type="file" 
                            accept="image/*"
                            onChange={handleImageFileChange}
                            className="hidden" 
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>

                {/* Submition */}
                <div className="flex justify-between items-center pt-4 border-t border-zinc-800">
                  <div className="text-xs text-neutral-500 max-w-md">
                    * Ao enviar para correção, sua redação será analisada por nossa inteligência artificial seguindo as regras de competências do ENEM Medicina.
                  </div>
                  <button 
                    onClick={handleEvaluateEssay}
                    disabled={isEvaluating}
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 disabled:bg-zinc-800 disabled:text-neutral-500 text-white font-bold text-xs transition shadow-lg shadow-red-600/20 flex items-center gap-2 shrink-0"
                  >
                    {isEvaluating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Corrigindo Redação...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 fill-current" /> Enviar para Corretor de IA
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            ) : (
              // READ ONLY EVALUATED REPORT VIEW
              <motion.div 
                key="read-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-6 rounded-2xl bg-panel border border-zinc-800 space-y-6 shadow-sm"
              >
                {/* View Header */}
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <div className="space-y-1">
                    <span className="text-[10px] bg-red-500/10 border border-red-500/20 text-red-500 px-2.5 py-0.5 rounded-full font-bold">
                      Redação Corrigida
                    </span>
                    <h2 className="text-lg font-bold text-white">{selectedEssay?.title}</h2>
                    <p className="text-xs text-neutral-400">{selectedEssay?.theme}</p>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="text-3xl font-bold text-white">{selectedEssay?.score}</div>
                    <div className="text-[10px] text-red-500 font-bold uppercase tracking-wider">Pontuação Total</div>
                  </div>
                </div>

                {/* Score Breakdown Bars */}
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  {competencyLabels.map((c) => {
                    const score = selectedEssay?.[c.key as keyof EssayDraft] as number || 0;
                    return (
                      <div key={c.key} className="p-3 rounded-xl bg-canvas/60 border border-zinc-850 space-y-2">
                        <span className="text-[10px] font-semibold text-neutral-400 block truncate" title={c.label}>
                          {c.label}
                        </span>
                        <div className="flex items-baseline justify-between">
                          <span className="text-lg font-bold text-white">{score}</span>
                          <span className="text-[10px] text-zinc-600">/200</span>
                        </div>
                        <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden">
                          <div 
                            className="bg-red-600 h-full rounded-full transition-all duration-300" 
                            style={{ width: `${(score / 200) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Split text & feedback */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  
                  {/* Essay original content */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-neutral-300 uppercase tracking-widest pl-1.5 border-l border-red-500">Folha Escrita</h4>
                    <div className="p-4 rounded-xl bg-canvas/40 border border-zinc-850 font-serif leading-relaxed text-sm text-neutral-300 whitespace-pre-wrap max-h-[420px] overflow-y-auto">
                      {selectedEssay?.content}
                    </div>
                  </div>

                  {/* AI Feedback */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-neutral-300 uppercase tracking-widest pl-1.5 border-l border-red-500">Relatório da Banca Avaliadora IA</h4>
                    <div className="p-4 rounded-xl bg-canvas border border-zinc-850 text-xs leading-relaxed text-neutral-300 max-h-[420px] overflow-y-auto space-y-4">
                      {/* Detailed formatted explanation */}
                      <div className="prose prose-invert prose-xs max-w-none">
                        {/* Render simple markdown lines */}
                        {selectedEssay?.feedbackDetails?.split('\n').map((line, idx) => {
                          if (line.startsWith('### ')) {
                            return <h4 key={idx} className="font-semibold text-white text-xs mt-3 mb-1">{line.replace('### ', '')}</h4>;
                          } else if (line.startsWith('## ')) {
                            return <h3 key={idx} className="font-semibold text-red-500 text-sm mt-4 mb-2 border-b border-zinc-800 pb-1">{line.replace('## ', '')}</h3>;
                          } else if (line.startsWith('* ') || line.startsWith('- ')) {
                            return <li key={idx} className="list-disc ml-4 my-0.5 text-neutral-400">{line.replace(/^[\*\-]\s+/, '')}</li>;
                          } else if (line.trim() === '') {
                            return <div key={idx} className="h-2" />;
                          }
                          return <p key={idx} className="text-neutral-300 my-1">{line}</p>;
                        })}
                      </div>
                    </div>
                  </div>

                </div>

                {/* Reader Footer controls */}
                <div className="flex justify-between items-center pt-4 border-t border-zinc-800">
                  <button 
                    onClick={() => {
                      if (confirm('Deseja excluir esse rascunho permanentemente do seu histórico?')) {
                        onDeleteEssay(selectedEssay!.id);
                        setViewingEssayId(null);
                      }
                    }}
                    className="text-xs font-semibold text-neutral-500 hover:text-red-500 transition-colors"
                  >
                    Excluir Redação
                  </button>
                  
                  <button 
                    onClick={() => setViewingEssayId(null)}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg transition"
                  >
                    Voltar / Nova Redação
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

      </div>
    </div>
  );
}
