import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Sliders, 
  Save, 
  Plus, 
  Trash2, 
  Edit3, 
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle2, 
  BookOpen, 
  Layers, 
  Zap, 
  Calendar, 
  AlertTriangle,
  Flame,
  Check
} from 'lucide-react';
import { StudyTopic, StudyArea, SubjectStatus, WeeklySchedule } from '../types';
import { notifyGlobalDataUpdate } from '../utils/sync';

interface ControlPanelProps {
  initialSection?: 'topics' | 'schedule' | 'attendance' | 'backup';
  topics: StudyTopic[];
  onUpdateTopic: (topic: StudyTopic) => void;
  onAddTopic: (topic: Omit<StudyTopic, 'id'>) => void;
  onDeleteTopic: (id: string) => void;
  streakDays: number;
  onIncrementStreak: () => void;
  onResetStreak: () => void;
  onSetStreak?: (days: number) => void;
  weeklySchedule: WeeklySchedule;
  onUpdateWeeklySchedule: (schedule: WeeklySchedule) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  initialSection = 'topics',
  topics,
  onUpdateTopic,
  onAddTopic,
  onDeleteTopic,
  streakDays,
  onIncrementStreak,
  onResetStreak,
  onSetStreak,
  weeklySchedule,
  onUpdateWeeklySchedule,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'topics' | 'schedule' | 'attendance' | 'backup'>(initialSection);

  // Topic filter state
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('Todos');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('Todas');

  // Editing topic state
  const [editingTopic, setEditingTopic] = useState<StudyTopic | null>(null);

  // New topic form state
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newArea, setNewArea] = useState<StudyArea>('Ciências da Natureza');
  const [newIncidence, setNewIncidence] = useState<'Alta' | 'Média' | 'Baixa'>('Alta');
  const [newLevel, setNewLevel] = useState(1);
  const [newSublevelsText, setNewSublevelsText] = useState('');

  // Backup state message
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  // Attendance Management State in ADM
  const [attendanceHistory, setAttendanceHistory] = useState<Record<string, 'present' | 'absent'>>(() => {
    try {
      const saved = localStorage.getItem('everest_attendance_history');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const [attendanceFilter, setAttendanceFilter] = useState<'todos' | 'presentes' | 'ausentes'>('todos');
  const [customStreakValue, setCustomStreakValue] = useState<string>(String(streakDays));
  const [attendanceAlert, setAttendanceAlert] = useState<string | null>(null);

  const toggleDayAttendance = (dateStr: string) => {
    const current = attendanceHistory[dateStr];
    const next = current === 'present' ? 'absent' : 'present';
    const updated: Record<string, 'present' | 'absent'> = { ...attendanceHistory, [dateStr]: next };
    setAttendanceHistory(updated);
    try {
      localStorage.setItem('everest_attendance_history', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    notifyGlobalDataUpdate();
    setAttendanceAlert(`Data ${dateStr} alterada para ${next === 'present' ? 'Presente ✓' : 'Ausente ✕'}`);
    setTimeout(() => setAttendanceAlert(null), 3000);
  };

  const handleApplyCustomStreak = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customStreakValue, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      if (onSetStreak) {
        onSetStreak(parsed);
      }
      notifyGlobalDataUpdate();
      setAttendanceAlert(`Sequência atualizada para ${parsed} dias consecutivos!`);
      setTimeout(() => setAttendanceAlert(null), 3000);
    }
  };

  // Past 30 days list for retroactive editing
  const past30DaysList = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const isToday = i === 0;
    const isPresent = attendanceHistory[dateStr] === 'present';
    const dayOfWeek = d.toLocaleDateString('pt-BR', { weekday: 'long' });
    const formattedDate = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return { dateStr, formattedDate, dayOfWeek, isToday, isPresent };
  });

  const filteredPastDays = past30DaysList.filter((item) => {
    if (attendanceFilter === 'presentes') return item.isPresent;
    if (attendanceFilter === 'ausentes') return !item.isPresent;
    return true;
  });

  const subjectsList = Array.from(new Set(topics.map(t => t.subjectName))).filter(Boolean).sort();

  const filteredTopics = topics.filter(t => {
    const matchSubject = selectedSubjectFilter === 'Todos' || t.subjectName === selectedSubjectFilter;
    const matchArea = selectedAreaFilter === 'Todas' || t.area === selectedAreaFilter;
    return matchSubject && matchArea;
  });

  // Handle Save New Topic
  const handleSaveNewTopic = () => {
    if (!newTopicName.trim() || !newSubjectName.trim()) {
      alert('Por favor, preencha o nome do tópico e da matéria.');
      return;
    }

    const sublevels = newSublevelsText
      ? newSublevelsText.split('\n').map(s => s.trim()).filter(Boolean)
      : undefined;

    onAddTopic({
      name: newTopicName,
      subjectName: newSubjectName,
      area: newArea,
      incidence: newIncidence,
      level: Number(newLevel) || 1,
      status: 'Pendente',
      notes: '',
      sublevels
    });

    setNewTopicName('');
    setNewSubjectName('');
    setNewSublevelsText('');
    setIsAddingTopic(false);
  };

  // Export JSON Backup
  const handleExportBackup = () => {
    try {
      const backupData = {
        topics,
        weeklySchedule,
        streakDays,
        timestamp: new Date().toISOString(),
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `everest_med_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setBackupMsg('Backup exportado com sucesso!');
      setTimeout(() => setBackupMsg(null), 3000);
    } catch (e) {
      alert('Erro ao exportar backup.');
    }
  };

  // Import JSON Backup
  const handleImportBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        if (json.topics && Array.isArray(json.topics)) {
          json.topics.forEach((t: StudyTopic) => onUpdateTopic(t));
        }
        if (json.weeklySchedule) {
          onUpdateWeeklySchedule(json.weeklySchedule);
        }
        setBackupMsg('Dados importados com sucesso!');
        setTimeout(() => setBackupMsg(null), 3000);
      } catch (err) {
        alert('Formato de arquivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8">
      {/* HEADER BANNER */}
      <div className="screen-intro bg-gradient-to-r from-red-950/40 via-zinc-900 to-zinc-950 border border-red-500/30 p-6 md:p-8 rounded-2xl relative overflow-hidden shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-600/20 text-red-400 border border-red-500/30">
                PLANEJAMENTO E CONTROLE
              </span>
              <span className="text-xs text-neutral-400 font-bold">Planejamento e personalização</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
              <Sliders className="w-8 h-8 text-red-500" /> Planejamento e ajustes
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl">
              Aqui você ajusta sua semana, edita os conteúdos e salva uma cópia dos seus dados.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-canvas p-1.5 rounded-2xl border border-zinc-800 overflow-x-auto no-scrollbar max-w-full">
            <button
              onClick={() => setActiveSubTab('topics')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'topics' ? 'bg-red-600 text-white shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" /> Tópicos ({topics.length})
            </button>
            <button
              onClick={() => setActiveSubTab('schedule')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'schedule' ? 'bg-red-600 text-white shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Calendar className="w-4 h-4" /> Cronograma Semanal
            </button>
            <button
              onClick={() => setActiveSubTab('attendance')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'attendance' ? 'bg-red-600 text-white shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" /> Presença & Frequência
            </button>
            <button
              onClick={() => setActiveSubTab('backup')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                activeSubTab === 'backup' ? 'bg-red-600 text-white shadow' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Download className="w-4 h-4" /> Backup & Sistema
            </button>
          </div>
        </div>
      </div>

      {/* SUBTAB 1: EDITING TOPICS & EDITAL */}
      {activeSubTab === 'topics' && (
        <div className="space-y-6">
          {/* TOP ACTIONS & FILTERS BAR */}
          <div className="bg-panel border border-zinc-800 p-4 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">Filtrar por Matéria</label>
                <select
                  value={selectedSubjectFilter}
                  onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                  className="bg-canvas border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white font-bold"
                >
                  <option value="Todos">Todas as Matérias</option>
                  {subjectsList.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">Filtrar por Área</label>
                <select
                  value={selectedAreaFilter}
                  onChange={(e) => setSelectedAreaFilter(e.target.value)}
                  className="bg-canvas border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white font-bold"
                >
                  <option value="Todas">Todas as Áreas</option>
                  <option value="Ciências da Natureza">Natureza</option>
                  <option value="Matemática">Matemática</option>
                  <option value="Ciências Humanas">Humanas</option>
                  <option value="Linguagens">Linguagens</option>
                  <option value="Redação">Redação</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => setIsAddingTopic(!isAddingTopic)}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-red-600/20 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Novo Tópico
            </button>
          </div>

          {/* ADD NEW TOPIC MODAL / FORM */}
          {isAddingTopic && (
            <div className="bg-canvas border border-red-500/40 p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-red-500" /> Adicionar Tópico Personalizado ao Edital
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">Nome do Tópico</label>
                  <input 
                    type="text" 
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                    placeholder="Ex: Leis de Newton"
                    className="w-full bg-panel border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">Matéria / Disciplina</label>
                  <input 
                    type="text" 
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    placeholder="Ex: Física"
                    className="w-full bg-panel border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">Área do Conhecimento</label>
                  <select 
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value as StudyArea)}
                    className="w-full bg-panel border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  >
                    <option value="Ciências da Natureza">Ciências da Natureza</option>
                    <option value="Matemática">Matemática</option>
                    <option value="Ciências Humanas">Ciências Humanas</option>
                    <option value="Linguagens">Linguagens</option>
                    <option value="Redação">Redação</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-neutral-300 block mb-1">Incidência ENEM</label>
                  <select 
                    value={newIncidence}
                    onChange={(e) => setNewIncidence(e.target.value as any)}
                    className="w-full bg-panel border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  >
                    <option value="Alta">🔥 Alta Incidência</option>
                    <option value="Média">⚡ Média Incidência</option>
                    <option value="Baixa">🔹 Baixa Incidência</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-300 block mb-1">Subtópicos / Conteúdos (1 por linha)</label>
                <textarea 
                  rows={3}
                  value={newSublevelsText}
                  onChange={(e) => setNewSublevelsText(e.target.value)}
                  placeholder="Primeira Lei de Newton&#10;Segunda Lei de Newton&#10;Terceira Lei de Newton"
                  className="w-full bg-panel border border-zinc-700 rounded-xl p-3 text-xs text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setIsAddingTopic(false)}
                  className="px-4 py-2 bg-zinc-800 text-neutral-300 font-bold text-xs rounded-xl hover:bg-zinc-700"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveNewTopic}
                  className="px-4 py-2 bg-red-600 text-white font-bold text-xs rounded-xl hover:bg-red-700 shadow"
                >
                  Salvar Tópico
                </button>
              </div>
            </div>
          )}

          {/* TOPICS TABLE LIST */}
          <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-red-500" /> Tópicos Cadastrados no Edital ({filteredTopics.length})
              </h3>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {filteredTopics.map((topic) => {
                const isEditingThis = editingTopic?.id === topic.id;

                if (isEditingThis) {
                  return (
                    <div key={topic.id} className="p-4 bg-panel border border-red-500/50 rounded-2xl space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[10px] text-neutral-400 font-bold block mb-1">Nome Tópico</label>
                          <input 
                            type="text" 
                            value={editingTopic.name}
                            onChange={(e) => setEditingTopic({ ...editingTopic, name: e.target.value })}
                            className="w-full bg-canvas border border-zinc-700 rounded-lg p-2 text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-neutral-400 font-bold block mb-1">Matéria</label>
                          <input 
                            type="text" 
                            value={editingTopic.subjectName}
                            onChange={(e) => setEditingTopic({ ...editingTopic, subjectName: e.target.value })}
                            className="w-full bg-canvas border border-zinc-700 rounded-lg p-2 text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-neutral-400 font-bold block mb-1">Incidência</label>
                          <select 
                            value={editingTopic.incidence}
                            onChange={(e) => setEditingTopic({ ...editingTopic, incidence: e.target.value as any })}
                            className="w-full bg-canvas border border-zinc-700 rounded-lg p-2 text-xs text-white font-bold"
                          >
                            <option value="Alta">Alta</option>
                            <option value="Média">Média</option>
                            <option value="Baixa">Baixa</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button 
                          onClick={() => setEditingTopic(null)}
                          className="px-3 py-1.5 bg-zinc-800 text-neutral-300 font-bold text-xs rounded-lg"
                        >
                          Cancelar
                        </button>
                        <button 
                          onClick={() => {
                            onUpdateTopic(editingTopic);
                            setEditingTopic(null);
                          }}
                          className="px-3 py-1.5 bg-emerald-600 text-white font-bold text-xs rounded-lg shadow"
                        >
                          Salvar Alterações
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={topic.id} className="p-4 bg-panel border border-zinc-800/80 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-zinc-700 transition">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{topic.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-800 text-red-400 border border-zinc-700">
                          {topic.subjectName}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          topic.incidence === 'Alta' ? 'bg-red-500/20 text-red-400' :
                          topic.incidence === 'Média' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'
                        }`}>
                          {topic.incidence}
                        </span>
                      </div>
                      {topic.sublevels && topic.sublevels.length > 0 && (
                        <p className="text-[11px] text-neutral-400 truncate max-w-xl">
                          Conteúdos ({topic.sublevels.length}): {topic.sublevels.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setEditingTopic(topic)}
                        className="p-2 bg-zinc-800 hover:bg-zinc-700 text-neutral-300 rounded-xl text-xs font-bold transition flex items-center gap-1"
                        title="Editar Tópico"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Editar
                      </button>

                      <button 
                        onClick={() => {
                          if (confirm(`Tem certeza que deseja excluir "${topic.name}"?`)) {
                            onDeleteTopic(topic.id);
                          }
                        }}
                        className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl text-xs font-bold transition"
                        title="Excluir Tópico"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CRONOGRAMA SEMANAL */}
      {activeSubTab === 'schedule' && (
        <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-red-500" /> Edição Direta do Cronograma Semanal
            </h3>
            <span className="text-xs text-neutral-400 font-bold">Segunda a Domingo</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {weeklySchedule.map((daySchedule) => (
              <div key={daySchedule.dayId} className="bg-panel border border-zinc-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">{daySchedule.dayName}</span>
                  <span className="text-[10px] text-neutral-400 font-bold">{daySchedule.tasks.length} tarefas</span>
                </div>

                <div className="space-y-2">
                  {daySchedule.tasks.map((task) => (
                    <div key={task.id} className="p-2.5 bg-canvas rounded-xl border border-zinc-850 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-red-400 block">{task.subject}</span>
                        <span className="text-neutral-300 font-medium">{task.topic}</span>
                        <span className="text-[10px] text-neutral-500 block">{task.time}</span>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${task.completed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                        {task.completed ? 'Concluída' : 'Pendente'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB: GESTÃO DE PRESENÇA & FREQUÊNCIA (ADMIN) */}
      {activeSubTab === 'attendance' && (
        <div className="space-y-6">
          <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="border-b border-zinc-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-red-500" /> Regularização de Presença & Frequência
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  Esqueceu de confirmar presença em dias anteriores? Regularize aqui com 1 clique para manter seu histórico 100% fidedigno.
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-xl bg-red-600/10 text-red-400 border border-red-500/20 self-start sm:self-auto">
                Área Administrativa
              </span>
            </div>

            {attendanceAlert && (
              <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {attendanceAlert}
              </div>
            )}

            {/* Manual Streak Setter */}
            <div className="bg-panel border border-zinc-800 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Sequência Atual de Estudos (Dias Seguidos)</span>
                <div className="text-3xl font-bold text-white mt-1 flex items-center gap-2">
                  <Flame className="w-6 h-6 text-red-500 fill-red-500" /> {streakDays} Dias
                </div>
              </div>

              <form onSubmit={handleApplyCustomStreak} className="flex items-center gap-2.5">
                <div className="flex flex-col">
                  <label className="text-[10px] text-zinc-400 font-bold mb-1">Ajustar valor exato:</label>
                  <input
                    type="number"
                    min="0"
                    value={customStreakValue}
                    onChange={(e) => setCustomStreakValue(e.target.value)}
                    className="w-24 bg-canvas border border-zinc-700 text-white font-mono font-bold text-sm px-3 py-1.5 rounded-xl focus:border-red-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="self-end px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition shadow active:scale-95 cursor-pointer"
                >
                  Salvar Dias
                </button>
              </form>
            </div>

            {/* Attendance Days List for last 30 days */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">Histórico dos Últimos 30 Dias</h4>
                  <p className="text-[11px] text-zinc-400">Clique em qualquer dia para alternar entre Presente e Ausente.</p>
                </div>

                <div className="flex items-center gap-1.5 bg-panel p-1 rounded-xl border border-zinc-800">
                  {(['todos', 'presentes', 'ausentes'] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setAttendanceFilter(filter)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition capitalize ${
                        attendanceFilter === filter ? 'bg-red-600 text-white shadow' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
                {filteredPastDays.map((item) => (
                  <div
                    key={item.dateStr}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      item.isPresent
                        ? 'bg-panel/90 border-red-500/30 hover:border-red-500/60'
                        : 'bg-canvas/70 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white">{item.formattedDate}</span>
                        {item.isToday && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 uppercase">
                            Hoje
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-400 font-medium capitalize block mt-0.5">
                        {item.dayOfWeek}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                        item.isPresent ? 'bg-red-600/20 text-red-300 border border-red-500/30' : 'bg-zinc-800 text-zinc-400'
                      }`}>
                        {item.isPresent ? 'Presente ✓' : 'Ausente ✕'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleDayAttendance(item.dateStr)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition active:scale-95 cursor-pointer ${
                          item.isPresent
                            ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                            : 'bg-red-600 hover:bg-red-700 text-white shadow-sm'
                        }`}
                      >
                        {item.isPresent ? 'Mudar p/ Falta' : 'Marcar Presença'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: BACKUP & DATA MANAGEMENT */}
      {activeSubTab === 'backup' && (
        <div className="space-y-6">
          <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-red-500" /> Ajuste de Sequência Diária (Streak)
              </h3>
              <p className="text-xs text-neutral-400 mt-1">Gerencie seu contador de dias seguidos de estudo no Everest Med.</p>
            </div>

            <div className="bg-panel border border-zinc-800 p-5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-neutral-400">Dias Consecutivos Atuais</span>
                <div className="text-3xl font-bold text-white mt-1 flex items-center gap-2">
                  <Flame className="w-6 h-6 text-red-500 fill-red-500" /> {streakDays} Dias
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={onIncrementStreak}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition shadow"
                >
                  +1 Dia de Foco
                </button>
                <button
                  onClick={() => {
                    if (confirm('Deseja mesmo zerar sua sequência de dias?')) {
                      onResetStreak();
                    }
                  }}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-neutral-300 font-bold text-xs rounded-xl transition"
                >
                  Zerar Streak
                </button>
              </div>
            </div>
          </div>

          <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 space-y-6">
            <div className="border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-red-500" /> Importar / Exportar Backup JSON
              </h3>
              <p className="text-xs text-neutral-400 mt-1">
                Faça o download do arquivo completo dos seus dados para salvar localmente ou transferir para outro dispositivo.
              </p>
            </div>

            {backupMsg && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> {backupMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={handleExportBackup}
                className="p-5 bg-panel hover:bg-zinc-850 border border-zinc-800 rounded-2xl flex items-center justify-between transition text-left group"
              >
                <div>
                  <span className="text-sm font-semibold text-white block group-hover:text-red-400 transition">
                    Exportar Backup JSON
                  </span>
                  <span className="text-xs text-neutral-400">Baixar edital, simulados e notas</span>
                </div>
                <Download className="w-5 h-5 text-red-500" />
              </button>

              <label className="p-5 bg-panel hover:bg-zinc-850 border border-zinc-800 rounded-2xl flex items-center justify-between transition cursor-pointer text-left group">
                <div>
                  <span className="text-sm font-semibold text-white block group-hover:text-red-400 transition">
                    Importar Backup JSON
                  </span>
                  <span className="text-xs text-neutral-400">Carregar arquivo salvo anteriormente</span>
                </div>
                <Upload className="w-5 h-5 text-emerald-500" />
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={handleImportBackup} 
                  className="hidden" 
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
