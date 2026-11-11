import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Calendar, Plus, Edit2, Trash2, Check, X, History, TrendingUp, Award, Sparkles } from 'lucide-react';
import { notifyGlobalDataUpdate, useGlobalSync } from '../utils/sync';

export interface QuestionLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  count: number;
  correct?: number;
  notes?: string;
}

export function QuestionsTrackerModule() {
  const [history, setHistory] = useState<QuestionLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('everest_questions_history_v2');
      if (saved) return JSON.parse(saved);
      // Default initial mock history if empty
      const today = new Date().toISOString().split('T')[0];
      return [
        { id: '1', date: today, count: 35, correct: 30, notes: 'Simulado e Fixação' },
        { id: '2', date: '2026-07-26', count: 50, correct: 44, notes: 'Matemática e Biologia' },
        { id: '3', date: '2026-07-25', count: 40, correct: 36, notes: 'Física e Química' },
      ];
    } catch (e) {
      return [];
    }
  });

  const [totalOverride, setTotalOverride] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('everest_total_questions_override');
      return saved ? Number(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showEditTotalModal, setShowEditTotalModal] = useState(false);

  // Form states for adding/editing a history entry
  const [editingEntry, setEditingEntry] = useState<QuestionLogEntry | null>(null);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [entryCount, setEntryCount] = useState<number>(30);
  const [entryCorrect, setEntryCorrect] = useState<number>(25);
  const [entryNotes, setEntryNotes] = useState<string>('');

  // Form state for editing Total directly
  const [newTotalValue, setNewTotalValue] = useState<number>(0);

  // Global Sync Hook
  useGlobalSync(() => {
    try {
      const saved = localStorage.getItem('everest_questions_history_v2');
      if (saved) setHistory(JSON.parse(saved));
      const savedOverride = localStorage.getItem('everest_total_questions_override');
      setTotalOverride(savedOverride ? Number(savedOverride) : null);
    } catch (e) { console.error(e); }
  });

  const saveHistory = (updated: QuestionLogEntry[]) => {
    setHistory(updated);
    try {
      localStorage.setItem('everest_questions_history_v2', JSON.stringify(updated));
      const map: Record<string, number> = {};
      updated.forEach((item) => {
        map[item.date] = item.count;
      });
      localStorage.setItem('everest_questions_history_map', JSON.stringify(map));
      const todayStr = new Date().toISOString().split('T')[0];
      const todayObj = updated.find((item) => item.date === todayStr);
      if (todayObj) {
        localStorage.setItem(`everest_daily_questions_${todayStr}`, String(todayObj.count));
      }
    } catch (e) {
      console.error(e);
    }
    notifyGlobalDataUpdate();
  };

  const saveTotalOverride = (val: number | null) => {
    setTotalOverride(val);
    try {
      if (val === null) localStorage.removeItem('everest_total_questions_override');
      else localStorage.setItem('everest_total_questions_override', String(val));
    } catch (e) {
      console.error(e);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayEntry = history.find((h) => h.date === todayStr);
  const questionsToday = todayEntry ? todayEntry.count : 0;

  const sumAllHistory = history.reduce((acc, h) => acc + (Number(h.count) || 0), 0);
  const totalQuestionsDone = totalOverride !== null ? totalOverride : sumAllHistory;

  const handleOpenAdd = () => {
    setEditingEntry(null);
    setEntryDate(todayStr);
    setEntryCount(30);
    setEntryCorrect(25);
    setEntryNotes('');
  };

  const handleOpenEdit = (entry: QuestionLogEntry) => {
    setEditingEntry(entry);
    setEntryDate(entry.date);
    setEntryCount(entry.count);
    setEntryCorrect(entry.correct || 0);
    setEntryNotes(entry.notes || '');
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEntry) {
      const updated = history.map((h) =>
        h.id === editingEntry.id
          ? { ...h, date: entryDate, count: entryCount, correct: entryCorrect, notes: entryNotes }
          : h
      );
      saveHistory(updated);
    } else {
      const existing = history.find((h) => h.date === entryDate);
      if (existing) {
        const updated = history.map((h) =>
          h.date === entryDate
            ? { ...h, count: entryCount, correct: entryCorrect, notes: entryNotes }
            : h
        );
        saveHistory(updated);
      } else {
        const newEntry: QuestionLogEntry = {
          id: String(Date.now()),
          date: entryDate,
          count: entryCount,
          correct: entryCorrect,
          notes: entryNotes,
        };
        saveHistory([newEntry, ...history]);
      }
    }
    setEditingEntry(null);
  };

  const handleDeleteEntry = (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta entrada do histórico?')) {
      saveHistory(history.filter((h) => h.id !== id));
    }
  };

  const handleSaveTotalOverride = (e: React.FormEvent) => {
    e.preventDefault();
    saveTotalOverride(Number(newTotalValue));
    setShowEditTotalModal(false);
  };

  return (
    <div className="bg-canvas border border-zinc-800 rounded-2xl p-5 md:p-6 shadow-sm relative overflow-hidden space-y-4">
      {/* Background subtle glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-red-600/10 border border-red-500/30 flex items-center justify-center text-red-500 shadow-lg">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Controle de Questões Resolvidas
              <span className="text-[10px] font-semibold text-red-400 bg-red-950/80 border border-red-800/60 px-2 py-0.5 rounded-full uppercase tracking-wider">
                Diário & Acumulado
              </span>
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Acompanhe e edite o número de questões diárias e o histórico acumulado total.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistoryModal(true)}
            className="px-3 py-1.5 bg-panel hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-neutral-300 hover:text-white rounded-xl transition flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5 text-amber-400" /> Histórico & Logs
          </button>
        </div>
      </div>

      {/* Primary Counters Display */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* QUESTÕES HOJE */}
        <div className="bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-4 rounded-2xl border border-zinc-800/80 shadow-inner flex items-center justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400 block mb-1 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-red-500" /> Questões Feitas Hoje ({todayStr})
            </span>
            <div className="text-3xl font-bold text-white tracking-tight">
              {questionsToday} <span className="text-xs font-bold text-neutral-500">questões</span>
            </div>
          </div>
          <button
            onClick={() => {
              handleOpenAdd();
              setShowHistoryModal(true);
            }}
            className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl shadow-lg shadow-red-600/30 transition flex items-center gap-1.5"
            title="Registrar ou Editar Questões de Hoje"
          >
            <Edit2 className="w-3.5 h-3.5" /> Registrar Hoje
          </button>
        </div>

        {/* QUESTÕES TOTAIS */}
        <div className="bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-4 rounded-2xl border border-zinc-800/80 shadow-inner flex items-center justify-between">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-400 block mb-1 flex items-center gap-1">
              <Award className="w-3 h-3 text-amber-400" /> Questões Totais Acumuladas
            </span>
            <div className="text-3xl font-bold text-amber-300 tracking-tight">
              {totalQuestionsDone.toLocaleString()} <span className="text-xs font-bold text-neutral-500">totais</span>
            </div>
          </div>
          <button
            onClick={() => {
              setNewTotalValue(totalQuestionsDone);
              setShowEditTotalModal(true);
            }}
            className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-amber-300 hover:text-amber-200 font-semibold text-xs rounded-xl transition flex items-center gap-1.5"
            title="Editar Total Acumulado Diretamente"
          >
            <Edit2 className="w-3.5 h-3.5" /> Ajustar Total
          </button>
        </div>
      </div>

      {/* Modal Ajustar Total */}
      {showEditTotalModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-canvas border border-amber-500/40 p-6 rounded-2xl max-w-md w-full space-y-4 shadow-sm"
          >
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-amber-400" /> Ajustar Questões Totais
              </h4>
              <button
                onClick={() => setShowEditTotalModal(false)}
                className="text-xs text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTotalOverride} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-neutral-300 block mb-1">
                  Número Total de Questões Acumuladas
                </label>
                <input
                  type="number"
                  min="0"
                  value={newTotalValue}
                  onChange={(e) => setNewTotalValue(Number(e.target.value) || 0)}
                  className="w-full bg-panel border border-zinc-700 px-3 py-2.5 rounded-xl text-base font-bold text-amber-300 focus:border-amber-500 outline-none"
                />
                <p className="text-[11px] text-neutral-400 mt-1">
                  Insira a contagem real de questões que você já resolveu até hoje em todas as matérias.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    saveTotalOverride(null);
                    setShowEditTotalModal(false);
                  }}
                  className="px-3 py-2 bg-panel hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-neutral-400 hover:text-white rounded-xl"
                >
                  Usar Soma Automática ({sumAllHistory})
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs uppercase tracking-wider rounded-xl transition"
                >
                  Salvar Novo Total
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Modal Histórico Completo & Log de Questões */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-canvas border border-red-500/40 p-6 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto space-y-5 shadow-sm"
          >
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-red-500" /> Histórico & Registro Diário de Questões
              </h3>
              <button
                onClick={() => {
                  setShowHistoryModal(false);
                  setEditingEntry(null);
                }}
                className="p-1 text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form to Add / Edit Record */}
            <form onSubmit={handleSaveEntry} className="p-4 bg-panel/90 border border-zinc-800 rounded-2xl space-y-3">
              <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> {editingEntry ? 'Editar Registro' : 'Adicionar / Atualizar Registro por Data'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">Data</label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    required
                    className="w-full bg-canvas border border-zinc-700 px-3 py-2 rounded-xl text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">Qtd. Questões</label>
                  <input
                    type="number"
                    min="1"
                    value={entryCount}
                    onChange={(e) => setEntryCount(Number(e.target.value) || 0)}
                    required
                    className="w-full bg-canvas border border-zinc-700 px-3 py-2 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-300 block mb-1">Acertos (Opcional)</label>
                  <input
                    type="number"
                    min="0"
                    value={entryCorrect}
                    onChange={(e) => setEntryCorrect(Number(e.target.value) || 0)}
                    className="w-full bg-canvas border border-zinc-700 px-3 py-2 rounded-xl text-xs text-emerald-400 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-neutral-300 block mb-1">Observação / Matérias</label>
                <input
                  type="text"
                  placeholder="Ex: Simulado ENEM + Fixação Biologia"
                  value={entryNotes}
                  onChange={(e) => setEntryNotes(e.target.value)}
                  className="w-full bg-canvas border border-zinc-700 px-3 py-2 rounded-xl text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                {editingEntry && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEntry(null);
                      setEntryDate(todayStr);
                    }}
                    className="px-3 py-1.5 bg-zinc-800 text-neutral-400 hover:text-white rounded-xl text-xs font-bold"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition"
                >
                  {editingEntry ? 'Salvar Alterações' : 'Registrar no Histórico'}
                </button>
              </div>
            </form>

            {/* List of past history logs */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
                Registros Anteriores ({history.length})
              </h4>

              {history.length === 0 ? (
                <p className="text-xs text-neutral-500 italic p-4 text-center">Nenhum registro no histórico ainda.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {history.map((item) => {
                    const accRate = item.count > 0 && item.correct !== undefined ? Math.round((item.correct / item.count) * 100) : null;
                    return (
                      <div
                        key={item.id}
                        className="bg-panel border border-zinc-800 p-3 rounded-2xl flex items-center justify-between gap-3 hover:border-zinc-700 transition"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{item.date}</span>
                            <span className="text-xs font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                              {item.count} questões
                            </span>
                            {accRate !== null && (
                              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-lg">
                                {item.correct} acertos ({accRate}%)
                              </span>
                            )}
                          </div>
                          {item.notes && <p className="text-[11px] text-neutral-400 italic">{item.notes}</p>}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-neutral-300 hover:text-white rounded-lg transition"
                            title="Editar registro"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteEntry(item.id)}
                            className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-neutral-300 hover:text-red-400 rounded-lg transition"
                            title="Excluir registro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
