import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { 
  Flame, Trophy, Clock, FileText, Brain, Play, Square, CheckCircle, ArrowRight, Sparkles, BookOpen, AlertCircle, RefreshCw, User, GraduationCap, BriefcaseMedical, Stethoscope, CalendarClock, Zap, Plus, Trash2, Edit2, Check, X, TrendingUp, BarChart3, HelpCircle, FlameKindling, Info, Crown, Award, Shield, Medal, Skull, Ghost, Moon, Crosshair, Eye, Swords, Calendar
} from 'lucide-react';
import { StudyTopic, MockTest, EssayDraft, WeeklySchedule, DaySchedule, ScheduleTask, StudyArea } from '../types';
import { useSubjectPillars } from '../hooks/useSubjectPillars';
import { PhilosophicalQuotes } from './PhilosophicalQuotes';
import { UchihaCrest } from './UchihaCrest';
import { notifyGlobalDataUpdate, useGlobalSync } from '../utils/sync';

type DashboardProps = {
  topics: StudyTopic[];
  mockTests: MockTest[];
  essays: EssayDraft[];
  streakDays: number;
  weeklySchedule?: WeeklySchedule;
  onUpdateWeeklySchedule?: (schedule: WeeklySchedule) => void;
  onNavigateToTab: (tab: any) => void;
  onIncrementStreak?: () => void;
  onResetStreak?: () => void;
};

export function StudyDashboard({
  topics,
  mockTests,
  essays,
  streakDays,
  weeklySchedule = [],
  onUpdateWeeklySchedule,
  onNavigateToTab,
  onIncrementStreak,
  onResetStreak
}: DashboardProps) {
  // Today's Date String
  const todayStr = new Date().toISOString().split('T')[0];

  const { pillarsData: SUBJECTS_PILLARS_DATA } = useSubjectPillars();

  // Daily Questions Counter State & History Map
  const [dailyQuestions, setDailyQuestions] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`everest_daily_questions_${todayStr}`);
      return saved ? Number(saved) : 0;
    } catch (e) {
      return 0;
    }
  });

  const [isEditingQuestions, setIsEditingQuestions] = useState(false);
  const [questionsInputValue, setQuestionsInputValue] = useState(String(dailyQuestions));

  const [questionsHistoryMap, setQuestionsHistoryMap] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('everest_questions_history_map');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Attendance History State (Map of 'YYYY-MM-DD' => 'present' | 'absent')
  const [attendanceHistory, setAttendanceHistory] = useState<Record<string, 'present' | 'absent'>>(() => {
    try {
      const saved = localStorage.getItem('everest_attendance_history');
      if (saved) return JSON.parse(saved);

      // Auto-seed initial history matching current streakDays
      const initial: Record<string, 'present' | 'absent'> = {};
      const count = Math.min(streakDays || 1, 30);
      for (let i = 0; i < count; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dStr = d.toISOString().split('T')[0];
        initial[dStr] = 'present';
      }
      return initial;
    } catch (e) {
      return {};
    }
  });

  const isTodayPresent = attendanceHistory[todayStr] === 'present';
  const [presenceFeedback, setPresenceFeedback] = useState<string | null>(null);

  const handleConfirmPresence = () => {
    if (isTodayPresent) {
      setPresenceFeedback('Presença de hoje já confirmada ✓ (1 registro por dia)');
      setTimeout(() => setPresenceFeedback(null), 3000);
      return;
    }
    const updated: Record<string, 'present' | 'absent'> = { ...attendanceHistory, [todayStr]: 'present' };
    setAttendanceHistory(updated);
    try {
      localStorage.setItem('everest_attendance_history', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    if (onIncrementStreak) {
      onIncrementStreak();
    }
    setPresenceFeedback('Presença confirmada hoje! Sequência garantida. ✓');
    setTimeout(() => setPresenceFeedback(null), 3500);
    notifyGlobalDataUpdate();
  };

  // Real-time chart synchronization hook
  useGlobalSync(() => {
    try {
      const qSaved = localStorage.getItem(`everest_daily_questions_${todayStr}`);
      if (qSaved) {
        setDailyQuestions(Number(qSaved));
        setQuestionsInputValue(qSaved);
      }
      const qMapSaved = localStorage.getItem('everest_questions_history_map');
      if (qMapSaved) setQuestionsHistoryMap(JSON.parse(qMapSaved));

      const rSaved = localStorage.getItem(`everest_daily_rating_${todayStr}`);
      if (rSaved) setDailyRating(rSaved);

      const rMapSaved = localStorage.getItem('everest_rating_history_map');
      if (rMapSaved) setRatingHistoryMap(JSON.parse(rMapSaved));

      const attSaved = localStorage.getItem('everest_attendance_history');
      if (attSaved) setAttendanceHistory(JSON.parse(attSaved));
    } catch (e) {
      console.error(e);
    }
  });

  const updateDailyQuestions = (deltaOrVal: number, isAbsolute = false) => {
    const nextVal = Math.max(0, isAbsolute ? deltaOrVal : dailyQuestions + deltaOrVal);
    setDailyQuestions(nextVal);
    setQuestionsInputValue(String(nextVal));
    const updatedMap = { ...questionsHistoryMap, [todayStr]: nextVal };
    setQuestionsHistoryMap(updatedMap);
    try {
      localStorage.setItem(`everest_daily_questions_${todayStr}`, String(nextVal));
      localStorage.setItem('everest_questions_history_map', JSON.stringify(updatedMap));

      // Sync with QuestionsTrackerModule history v2
      const historyV2 = localStorage.getItem('everest_questions_history_v2');
      let list = historyV2 ? JSON.parse(historyV2) : [];
      const idx = list.findIndex((item: any) => item.date === todayStr);
      if (idx !== -1) {
        list[idx].count = nextVal;
      } else {
        list.unshift({ id: String(Date.now()), date: todayStr, count: nextVal, correct: Math.round(nextVal * 0.85) });
      }
      localStorage.setItem('everest_questions_history_v2', JSON.stringify(list));
    } catch (e) {
      console.error(e);
    }
    notifyGlobalDataUpdate();
  };

  const handleManualQuestionsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(questionsInputValue, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      updateDailyQuestions(parsed, true);
    }
    setIsEditingQuestions(false);
  };

  const chartDataQuestions = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('pt-BR', { weekday: 'short' });
    const count = questionsHistoryMap[dateStr] ?? (dateStr === todayStr ? dailyQuestions : 0);
    return { dateStr, dayLabel, count };
  });

  // Daily Feedback Journal (5 Explicit States: Frustrado, Só na Disciplina, Constante, Motivado, Mente Serena)
  const RATING_OPTIONS = [
    { state: 'Puto', label: '🤬 Frustrado / Puto', emoji: '🤬', shortLabel: 'Frustrado', bg: 'bg-red-950/70', border: 'border-red-500/40', text: 'text-red-400', badgeColor: '#dc2626' },
    { state: 'Só na Disciplina', label: '🦾 Só na Disciplina', emoji: '🦾', shortLabel: 'Disciplina', bg: 'bg-amber-950/70', border: 'border-amber-500/40', text: 'text-amber-400', badgeColor: '#d97706' },
    { state: 'Constante', label: '🎯 Constante / Focado', emoji: '🎯', shortLabel: 'Constante', bg: 'bg-blue-950/70', border: 'border-blue-500/40', text: 'text-blue-400', badgeColor: '#2563eb' },
    { state: 'Motivado', label: '⚡ Motivado / Alta Energia', emoji: '⚡', shortLabel: 'Motivado', bg: 'bg-emerald-950/70', border: 'border-emerald-500/40', text: 'text-emerald-400', badgeColor: '#059669' },
    { state: 'Mente Serena', label: '🧠 Mente Serena / Confiante', emoji: '🧠', shortLabel: 'Sereno', bg: 'bg-purple-950/70', border: 'border-purple-500/40', text: 'text-purple-400', badgeColor: '#9333ea' }
  ];

  const [dailyRating, setDailyRating] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`everest_daily_rating_${todayStr}`);
      return saved ? saved : 'Só na Disciplina';
    } catch (e) {
      return 'Só na Disciplina';
    }
  });
  
  const [ratingHistoryMap, setRatingHistoryMap] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('everest_rating_history_map');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  
  const ratingToNumber = (r: string) => {
    switch(r) {
      case 'Puto': return 1;
      case 'Só na Disciplina': return 2;
      case 'Constante': return 3;
      case 'Motivado': return 4;
      case 'Mente Serena': return 5;
      default: return 2;
    }
  };

  // Generate past 28 days for Attendance Block Heatmap (Presence / Absence)
  const attendanceDays = Array.from({ length: 28 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - idx));
    const dateStr = d.toISOString().split('T')[0];
    const isToday = dateStr === todayStr;
    const status = attendanceHistory[dateStr] || (isToday ? 'pending' : 'absent');
    const dayOfMonth = d.getDate();
    const dayOfWeek = d.toLocaleDateString('pt-BR', { weekday: 'narrow' }).toUpperCase();
    return {
      dateStr,
      dayOfMonth,
      dayOfWeek,
      isToday,
      status: isToday && status !== 'present' ? 'pending' : status,
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    };
  });

  const presentCountInPeriod = attendanceDays.filter(d => d.status === 'present').length;
  const absentCountInPeriod = attendanceDays.filter(d => d.status === 'absent').length;
  const attendanceRate = Math.round((presentCountInPeriod / Math.max(1, presentCountInPeriod + absentCountInPeriod)) * 100);

  // Generate past 14 days for Diário de Estudos Square Grid
  const diaryDays = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const dateStr = d.toISOString().split('T')[0];
    const isToday = dateStr === todayStr;
    const currentRating = ratingHistoryMap[dateStr] || (isToday ? dailyRating : null);
    const dayOfMonth = d.getDate();
    const dayOfWeek = d.toLocaleDateString('pt-BR', { weekday: 'narrow' }).toUpperCase();
    const ratingObj = RATING_OPTIONS.find(o => o.state === currentRating);
    return {
      dateStr,
      dayOfMonth,
      dayOfWeek,
      isToday,
      rating: currentRating,
      ratingObj,
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    };
  });

  const [dailyNotes, setDailyNotes] = useState<string>(() => {
    try {
      return localStorage.getItem(`everest_daily_notes_${todayStr}`) || '';
    } catch (e) {
      return '';
    }
  });

  const [dailyTag, setDailyTag] = useState<string>(() => {
    try {
      return localStorage.getItem(`everest_daily_tag_${todayStr}`) || 'Foco Máximo ⚡';
    } catch (e) {
      return 'Foco Máximo ⚡';
    }
  });

  const [feedbackSavedMsg, setFeedbackSavedMsg] = useState(false);

  const saveDailyFeedback = (rating: string, notes: string = dailyNotes, tag: string = dailyTag) => {
    setDailyRating(rating);
    setDailyNotes(notes);
    setDailyTag(tag);
    
    const updatedMap = { ...ratingHistoryMap, [todayStr]: rating };
    setRatingHistoryMap(updatedMap);
    
    try {
      localStorage.setItem(`everest_daily_rating_${todayStr}`, rating);
      localStorage.setItem(`everest_daily_notes_${todayStr}`, notes);
      localStorage.setItem(`everest_daily_tag_${todayStr}`, tag);
      localStorage.setItem('everest_rating_history_map', JSON.stringify(updatedMap));
      setFeedbackSavedMsg(true);
      setTimeout(() => setFeedbackSavedMsg(false), 3000);
    } catch (e) {
      console.error(e);
    }
    notifyGlobalDataUpdate();
  };

  // Weekly Schedule Active View State
  const dayOrder: Array<'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom'> = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
  
  const getTodayDayId = (): 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom' => {
    const jsDay = new Date().getDay();
    if (jsDay === 0) return 'dom';
    if (jsDay === 1) return 'seg';
    if (jsDay === 2) return 'ter';
    if (jsDay === 3) return 'qua';
    if (jsDay === 4) return 'qui';
    if (jsDay === 5) return 'sex';
    return 'sab';
  };

  const [selectedDayId, setSelectedDayId] = useState<'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab' | 'dom'>(getTodayDayId());
  
  // Schedule Modal / Add Form
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [newTaskTime, setNewTaskTime] = useState('08:00 - 10:00');
  const [newTaskSubject, setNewTaskSubject] = useState('');
  const [newTaskTopic, setNewTaskTopic] = useState('');
  const [newTaskArea, setNewTaskArea] = useState<StudyArea>('Ciências da Natureza');

  // Schedule Manipulation
  const handleToggleTaskCompleted = (dayId: string, taskId: string) => {
    if (!onUpdateWeeklySchedule) return;
    const updated = weeklySchedule.map(day => {
      if (day.dayId === dayId) {
        return {
          ...day,
          tasks: day.tasks.map(task => task.id === taskId ? { ...task, completed: !task.completed } : task)
        };
      }
      return day;
    });
    onUpdateWeeklySchedule(updated);
  };

  const handleAddTaskToDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskSubject || !newTaskTopic || !onUpdateWeeklySchedule) return;

    const newTask: ScheduleTask = {
      id: `task-${Date.now()}`,
      time: newTaskTime || '08:00 - 10:00',
      subject: newTaskSubject,
      topic: newTaskTopic,
      area: newTaskArea,
      completed: false
    };

    const updated = weeklySchedule.map(day => {
      if (day.dayId === selectedDayId) {
        return {
          ...day,
          tasks: [...day.tasks, newTask]
        };
      }
      return day;
    });

    onUpdateWeeklySchedule(updated);
    setNewTaskSubject('');
    setNewTaskTopic('');
    setShowAddTaskModal(false);
  };

  const handleDeleteTask = (dayId: string, taskId: string) => {
    if (!onUpdateWeeklySchedule) return;
    const updated = weeklySchedule.map(day => {
      if (day.dayId === dayId) {
        return {
          ...day,
          tasks: day.tasks.filter(t => t.id !== taskId)
        };
      }
      return day;
    });
    onUpdateWeeklySchedule(updated);
  };

  // Schedule Metrics
  const activeDaySchedule = weeklySchedule.find(d => d.dayId === selectedDayId) || { dayId: selectedDayId, dayName: 'Dia', shortName: selectedDayId.toUpperCase(), tasks: [] };
  const totalWeeklyTasks = weeklySchedule.reduce((acc, d) => acc + d.tasks.length, 0);
  const completedWeeklyTasks = weeklySchedule.reduce((acc, d) => acc + d.tasks.filter(t => t.completed).length, 0);
  const weeklyProgressPct = totalWeeklyTasks > 0 ? Math.round((completedWeeklyTasks / totalWeeklyTasks) * 100) : 0;

  // Metrics Calculations
  const grandTotalSublevels = SUBJECTS_PILLARS_DATA.reduce((acc, subj) => {
    return acc + subj.levels.reduce((lAcc, l) => lAcc + l.sublevels.length, 0);
  }, 0);

  const getSeenSublevelsCount = () => {
    try {
      const saved = localStorage.getItem('everest_seen_sublevels');
      if (saved) {
        const parsed = JSON.parse(saved);
        return Object.values(parsed).filter(Boolean).length;
      }
    } catch (e) {
      console.error(e);
    }
    return 0;
  };

  const completedTopicsCount = topics.filter(t => t.status === 'Dominado' || t.status === 'Revisado').length;
  const totalSeenContents = Math.max(completedTopicsCount, getSeenSublevelsCount());
  const grandPercentage = Math.min(100, Math.round((totalSeenContents / grandTotalSublevels) * 100));

  const studyingTopics = topics.filter(t => t.status === 'Estudando').length;

  const averageMockScore = mockTests.length > 0
    ? Math.round(
        mockTests.reduce((acc, curr) => {
          const totalQuestions = curr.correctLinguagens + curr.correctHumanas + curr.correctNatureza + curr.correctMatematica;
          return acc + totalQuestions;
        }, 0) / mockTests.length
      )
    : 0;

  const [enemDate, setEnemDate] = useState<string>(() => {
    return localStorage.getItem('enemDate') || '2026-11-08';
  });
  const [isEditingDate, setIsEditingDate] = useState(false);

  useEffect(() => {
    localStorage.setItem('enemDate', enemDate);
  }, [enemDate]);

  // STREAK EVOLUTION (Níveis de Constância de Estudos)
  const getAngryStreakMascot = (days: number) => {
    if (days < 10) return { 
      badge: `NÍVEL 1 (${days}/10 DIAS) 💀`,
      title: "Nível 1 - Início da Jornada de Estudos",
      border: "border-red-600/60",
      glow: "shadow-[0_0_20px_rgba(220,38,38,0.4)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-br from-red-950 via-zinc-950 to-black rounded-2xl border-2 border-red-600 shadow-inner">
          <Skull className="w-8 h-8 text-red-600 fill-red-950/60 animate-pulse" />
        </div>
      )
    };
    if (days < 20) return { 
      badge: `NÍVEL 2 (${days}/20 DIAS) ⚡`,
      title: "Nível 2 - Constância Inicial",
      border: "border-red-600/80",
      glow: "shadow-[0_0_25px_rgba(220,38,38,0.5)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-br from-red-950 via-zinc-950 to-black rounded-2xl border-2 border-red-500 shadow-lg">
          <Zap className="w-8 h-8 text-red-500 fill-red-500/40 animate-pulse" />
        </div>
      )
    };
    if (days < 30) return { 
      badge: `NÍVEL 3 (${days}/30 DIAS) 🔥`,
      title: "Nível 3 - Hábito Consolidado",
      border: "border-red-500",
      glow: "shadow-[0_0_30px_rgba(239,68,68,0.6)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-br from-red-900 via-zinc-950 to-black rounded-2xl border-2 border-red-500 shadow-sm">
          <Flame className="w-8 h-8 text-red-500 fill-red-600 animate-pulse" />
        </div>
      )
    };
    if (days < 40) return { 
      badge: `NÍVEL 4 (${days}/40 DIAS) 🗡️`,
      title: "Nível 4 - Foco Sustentado",
      border: "border-red-700",
      glow: "shadow-[0_0_35px_rgba(185,28,28,0.7)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-red-950 via-black to-zinc-950 rounded-2xl border-2 border-red-600 shadow-sm">
          <Swords className="w-8 h-8 text-red-500 animate-pulse" />
        </div>
      )
    };
    if (days < 50) return { 
      badge: `NÍVEL 5 (${days}/50 DIAS) 🛡️`,
      title: "Nível 5 - Disciplina Inabalável",
      border: "border-red-600",
      glow: "shadow-[0_0_35px_rgba(220,38,38,0.8)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-red-950 via-zinc-950 to-black rounded-2xl border-2 border-amber-500 shadow-sm">
          <Shield className="w-8 h-8 text-amber-400 fill-amber-400/20 animate-bounce" />
        </div>
      )
    };
    if (days < 60) return { 
      badge: `NÍVEL 6 (${days}/60 DIAS) 🏆`,
      title: "Nível 6 - Alta Performance",
      border: "border-purple-600",
      glow: "shadow-[0_0_35px_rgba(147,51,234,0.6)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-purple-950 via-zinc-950 to-black rounded-2xl border-2 border-purple-500 shadow-sm">
          <Trophy className="w-8 h-8 text-purple-400 animate-pulse" />
        </div>
      )
    };
    if (days < 70) return { 
      badge: `NÍVEL 7 (${days}/70 DIAS) 🎯`,
      title: "Nível 7 - Retenção de Conteúdo",
      border: "border-purple-500",
      glow: "shadow-[0_0_35px_rgba(168,85,247,0.7)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-purple-950 via-red-950 to-black rounded-2xl border-2 border-purple-400 shadow-sm">
          <Crosshair className="w-8 h-8 text-purple-300 animate-bounce" />
        </div>
      )
    };
    if (days < 80) return { 
      badge: `NÍVEL 8 (${days}/80 DIAS) 👑`,
      title: "Nível 8 - Domínio das Provas",
      border: "border-amber-500",
      glow: "shadow-[0_0_40px_rgba(245,158,11,0.7)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-amber-950 via-zinc-950 to-black rounded-2xl border-2 border-amber-400 shadow-sm">
          <Crown className="w-8 h-8 text-amber-400 fill-amber-500/20 animate-pulse" />
        </div>
      )
    };
    if (days < 90) return { 
      badge: `NÍVEL 9 (${days}/90 DIAS) 🧠`,
      title: "Nível 9 - Mestre do Edital",
      border: "border-red-600",
      glow: "shadow-[0_0_40px_rgba(220,38,38,0.8)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-red-950 via-purple-950 to-black rounded-2xl border-2 border-red-500 shadow-sm">
          <Brain className="w-8 h-8 text-red-400 animate-pulse" />
        </div>
      )
    };
    if (days < 100) return { 
      badge: `NÍVEL 10 (${days}/100 DIAS) 🌟`,
      title: "Nível 10 - Elite da Aprovação",
      border: "border-indigo-500",
      glow: "shadow-[0_0_45px_rgba(99,102,241,0.8)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-indigo-950 via-black to-zinc-950 rounded-2xl border-2 border-indigo-400 shadow-sm">
          <Sparkles className="w-8 h-8 text-indigo-300 animate-pulse" />
        </div>
      )
    };
    return { 
      badge: `NÍVEL SUPREMO (${days} DIAS) 👑`,
      title: "Nível Máximo de Constância de Estudos",
      border: "border-amber-400",
      glow: "shadow-[0_0_55px_rgba(251,191,36,0.8)]",
      avatar: (
        <div className="relative flex items-center justify-center w-14 h-14 bg-gradient-to-tr from-amber-950 via-yellow-950 to-black rounded-2xl border-2 border-amber-300 shadow-sm">
          <Crown className="w-9 h-9 text-amber-200 fill-amber-400/30 animate-pulse" />
        </div>
      )
    };
  };

  const angryMascot = getAngryStreakMascot(streakDays);
  const daysToEnem = Math.max(0, Math.ceil((new Date(enemDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24)));

  return (
    <div className="space-y-6 text-zinc-100 pb-6">
      {/* Top Banner / Executive Mobile Cockpit */}
      <div className="relative p-4 sm:p-6 md:p-8 rounded-2xl bg-canvas/90 border border-zinc-800/80 overflow-hidden shadow-sm backdrop-blur-xl">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-red-600/15 border border-red-500/30 text-red-400 text-[10px] font-bold tracking-wider uppercase">
                SISTEMA DE ALTA PERFORMANCE
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-panel border border-zinc-800 text-zinc-300 text-[10px] font-bold tracking-wider uppercase">
                MEDICINA
              </span>
            </div>
            
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
                Olá, <span className="text-red-500">futuro doutor Kevin</span>
              </h1>
              <div className="text-xs sm:text-sm font-medium text-zinc-400 flex items-center gap-1.5 mt-0.5">
                <GraduationCap className="w-4 h-4 text-red-500 shrink-0" />
                <span>EVEREST MED · Rumo à Aprovação</span>
              </div>
            </div>
          </div>

          {/* Flame / Streak Mascot & ENEM Countdown (Mobile-Optimized Grid) */}
          <div className="flex flex-col gap-2.5 shrink-0 w-full lg:w-80">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {/* STREAK CARD */}
              <div className={`p-3.5 rounded-2xl bg-panel/80 border ${angryMascot.border} ${angryMascot.glow} transition-all`}>
                <div className="flex items-center gap-3">
                  <div className="shrink-0">
                    {angryMascot.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xl font-bold text-white tracking-tight tabular-nums flex items-baseline gap-1">
                      {streakDays} <span className="text-xs font-bold text-zinc-400">dias seguidos</span>
                    </div>
                    <div className="text-[11px] font-bold text-red-400 truncate">
                      {angryMascot.title}
                    </div>
                    <div className="text-[9px] font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20 inline-block mt-0.5">
                      {angryMascot.badge}
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Countdown ENEM */}
              <div className="flex items-center justify-between gap-3 bg-panel/80 p-3 rounded-2xl border border-zinc-800/80 shadow-inner">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-canvas border border-zinc-800 flex items-center justify-center text-red-500 shrink-0">
                    <CalendarClock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    {isEditingDate ? (
                      <input 
                        type="date" 
                        value={enemDate} 
                        onChange={(e) => setEnemDate(e.target.value)}
                        onBlur={() => setIsEditingDate(false)}
                        autoFocus
                        className="bg-canvas text-white text-xs border border-zinc-700 rounded p-1 w-full"
                      />
                    ) : (
                      <div className="text-base font-bold text-white flex items-center gap-1.5 cursor-pointer" onClick={() => setIsEditingDate(true)}>
                        <span className="tabular-nums">Faltam {daysToEnem} dias</span>
                        <span className="text-[8px] text-zinc-400 bg-canvas px-1.5 py-0.2 rounded uppercase tracking-wider border border-zinc-800 hover:text-white transition-colors">Editar</span>
                      </div>
                    )}
                    <div className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider truncate">
                      Prova do ENEM
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Streak Action Buttons (Touch Friendly - 1 checkin per day) */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleConfirmPresence}
                  disabled={isTodayPresent}
                  className={`flex-1 min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-bold transition-all uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg ${
                    isTodayPresent
                      ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 cursor-default shadow-none'
                      : 'bg-red-600 hover:bg-red-700 active:scale-98 text-white shadow-red-600/20 cursor-pointer'
                  }`}
                >
                  <CheckCircle className={`w-4 h-4 ${isTodayPresent ? 'text-emerald-400' : 'text-white'}`} />
                  <span>{isTodayPresent ? 'Presença Confirmada Hoje ✓' : 'Confirmar Presença (Hoje)'}</span>
                </button>
                <button 
                  onClick={onResetStreak} 
                  className="min-h-[44px] min-w-[44px] bg-panel hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-red-400 rounded-xl transition-colors flex items-center justify-center active:scale-95 shrink-0"
                  title="Zerar dias"
                  aria-label="Zerar sequência"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
              {presenceFeedback && (
                <div className="text-[11px] font-bold text-emerald-400 text-center animate-fade-in flex items-center justify-center gap-1">
                  <span>{presenceFeedback}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* GRÁFICO DE PRESENÇA & FREQUÊNCIA EM QUADRADOS (PRESENTE / AUSENTE) */}
      <div className="bg-canvas/80 border border-zinc-800/80 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4.5 h-4.5 text-red-500" />
              <h2 className="text-sm sm:text-base font-bold text-white">Frequência e Presença Diária</h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-600/10 text-red-400 border border-red-500/20 uppercase tracking-wider">
                1 Registro por Dia
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Histórico dos últimos 28 dias de estudos · Presença confirmada vs Ausências
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-zinc-400 font-bold">Frequência</div>
              <div className="text-lg font-bold text-white tabular-nums">{attendanceRate}%</div>
            </div>
            <div className="h-7 w-[1px] bg-zinc-800" />
            <div className="text-right">
              <div className="text-xs text-emerald-400 font-bold">Presente</div>
              <div className="text-lg font-bold text-emerald-400 tabular-nums">{presentCountInPeriod}d</div>
            </div>
            <div className="h-7 w-[1px] bg-zinc-800" />
            <div className="text-right">
              <div className="text-xs text-zinc-500 font-bold">Ausente</div>
              <div className="text-lg font-bold text-zinc-400 tabular-nums">{absentCountInPeriod}d</div>
            </div>
          </div>
        </div>

        {/* Square Grid of Days */}
        <div>
          <div className="grid grid-cols-7 sm:grid-cols-14 md:grid-cols-28 gap-1.5 sm:gap-2">
            {attendanceDays.map((d) => {
              const isPres = d.status === 'present';
              const isPend = d.status === 'pending';
              return (
                <div 
                  key={d.dateStr}
                  title={`${d.label} (${d.dayOfWeek}): ${isPres ? 'Presente' : isPend ? 'Hoje - Aguardando confirmação' : 'Ausente'}`}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-xl border text-center transition-all ${
                    isPres
                      ? 'bg-red-600/20 border-red-500/50 text-white shadow-sm shadow-red-600/10'
                      : isPend
                      ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 ring-1 ring-amber-500/30 animate-pulse'
                      : 'bg-panel/50 border-zinc-800/80 text-zinc-600'
                  }`}
                >
                  <span className="text-[9px] font-bold opacity-60 leading-none mb-1">{d.dayOfWeek}</span>
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                    isPres ? 'bg-red-600 text-white' : isPend ? 'bg-amber-500 text-black font-bold' : 'bg-zinc-800/80 text-zinc-500'
                  }`}>
                    {isPres ? '✓' : isPend ? '?' : d.dayOfMonth}
                  </div>
                  <span className="text-[8px] font-bold mt-1 truncate max-w-full">
                    {isPres ? 'OK' : isPend ? 'Hoje' : 'Falta'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-zinc-800/60 text-[11px] text-zinc-400">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 font-bold">
                <span className="w-3 h-3 rounded bg-red-600 inline-block" /> Presente
              </span>
              <span className="flex items-center gap-1.5 font-bold">
                <span className="w-3 h-3 rounded bg-zinc-800 border border-zinc-700 inline-block" /> Ausente
              </span>
              <span className="flex items-center gap-1.5 font-bold">
                <span className="w-3 h-3 rounded bg-amber-500 inline-block" /> Hoje (Pendente)
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 italic">
              * Ausências passadas não podem ser alteradas aqui; para regularizar dias esquecidos, utilize a aba Modo Editor (ADM).
            </p>
          </div>
        </div>
      </div>

      {/* Uchiha Philosophical Quotes Module */}
      <PhilosophicalQuotes />

      {/* Grid of Key Metrics (Responsive 1-2-4 cols with strict containment) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        
        {/* QUESTÕES RESPONDIDAS HOJE */}
        <div className="p-4 sm:p-5 rounded-2xl bg-canvas/80 border border-red-500/30 flex flex-col justify-between hover:border-red-500/50 transition-colors shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-zinc-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-red-500 fill-red-500/20" /> Questões no Dia
            </span>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.2 rounded border border-emerald-500/20">
              Hoje
            </span>
          </div>

          <div>
            {isEditingQuestions ? (
              <form onSubmit={handleManualQuestionsSubmit} className="flex items-center gap-2 my-1">
                <input 
                  type="number" 
                  value={questionsInputValue} 
                  onChange={(e) => setQuestionsInputValue(e.target.value)}
                  autoFocus
                  className="w-20 bg-panel border border-red-500 text-2xl font-bold text-white font-mono rounded-lg px-2 py-1 focus:outline-none"
                />
                <button type="submit" className="px-2.5 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold">
                  OK
                </button>
                <button type="button" onClick={() => setIsEditingQuestions(false)} className="p-1.5 bg-zinc-800 text-zinc-400 rounded-lg text-xs">
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-baseline gap-2 group cursor-pointer" onClick={() => setIsEditingQuestions(true)}>
                <span className="text-3xl sm:text-4xl font-bold text-white tracking-tight tabular-nums">{dailyQuestions}</span>
                <span className="text-xs font-bold text-zinc-400">resolvidas</span>
                <Edit2 className="w-3 h-3 text-zinc-500 group-hover:text-red-400 transition-colors ml-0.5" />
              </div>
            )}
            <p className="text-[11px] text-zinc-400 mt-1">Incremento rápido de questões:</p>
          </div>

          {/* Quick Add Buttons (Responsive Flex with min-h-[36px]) */}
          <div className="flex items-center gap-1 mt-3">
            <button 
              onClick={() => updateDailyQuestions(1)}
              className="flex-1 min-h-[36px] py-1 bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-red-400 font-bold text-xs rounded-lg transition text-center active:scale-95"
              title="+1 questão"
            >
              +1
            </button>
            <button 
              onClick={() => updateDailyQuestions(5)}
              className="flex-1 min-h-[36px] py-1 bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-red-400 font-bold text-xs rounded-lg transition text-center active:scale-95"
              title="+5 questões"
            >
              +5
            </button>
            <button 
              onClick={() => updateDailyQuestions(10)}
              className="flex-1 min-h-[36px] py-1 bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-red-400 font-bold text-xs rounded-lg transition text-center active:scale-95"
              title="+10 questões"
            >
              +10
            </button>
            <button 
              onClick={() => updateDailyQuestions(20)}
              className="flex-1 min-h-[36px] py-1 bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-red-400 font-bold text-xs rounded-lg transition text-center active:scale-95"
              title="+20 questões"
            >
              +20
            </button>
            <button 
              onClick={() => updateDailyQuestions(-1)}
              className="min-h-[36px] px-2.5 py-1 bg-panel hover:bg-zinc-800 text-zinc-400 font-bold text-xs rounded-lg transition active:scale-95 border border-zinc-800"
              title="-1 questão"
            >
              -1
            </button>
          </div>
        </div>

        {/* EDITAL ENEM PROGRESS */}
        <div className="p-4 sm:p-5 rounded-2xl bg-canvas/80 border border-zinc-800/80 flex flex-col justify-between hover:border-red-500/30 transition-colors shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-400">Edital ENEM ({grandTotalSublevels} Tópicos)</span>
            <BookOpen className="w-4 h-4 text-red-500" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums">{grandPercentage}%</div>
            <p className="text-xs text-zinc-400 mt-0.5">{totalSeenContents} de {grandTotalSublevels} conteúdos vistos</p>
            <div className="w-full bg-panel h-2 rounded-full mt-2.5 overflow-hidden border border-zinc-800/80">
              <div className="bg-red-600 h-full rounded-full transition-all duration-500" style={{ width: `${grandPercentage}%` }} />
            </div>
          </div>
        </div>

        {/* TPN (RITMO SEMANAL) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-canvas/80 border border-zinc-800/80 flex flex-col justify-between hover:border-red-500/30 transition-colors shadow-lg relative group">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-zinc-400 flex items-center gap-1">
              TPN (Ritmo Semanal)
              <Info className="w-3.5 h-3.5 text-red-400 cursor-pointer" />
            </span>
            <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Meta da semana
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {Math.max(1, Math.ceil((grandTotalSublevels - totalSeenContents) / 20))} <span className="text-xs font-normal text-zinc-400">top/sem</span>
            </div>
            
            <div className="mt-2 p-2 bg-panel/90 rounded-xl border border-zinc-800/80 text-[11px] text-zinc-300 leading-snug">
              <span className="font-bold text-red-400">Ritmo ideal:</span> meta calculada para fechar os tópicos restantes do edital com folga para revisões.
            </div>
          </div>
        </div>

        {/* MATÉRIAS EM ANDAMENTO */}
        <div className="p-4 sm:p-5 rounded-2xl bg-canvas/80 border border-zinc-800/80 flex flex-col justify-between hover:border-red-500/30 transition-colors shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-400">Matérias em andamento</span>
            <Brain className="w-4 h-4 text-red-500 animate-pulse" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums">{studyingTopics}</div>
            <p className="text-xs text-zinc-400 mt-0.5">Matérias com ciclo em andamento</p>
            <button 
              onClick={() => onNavigateToTab('subjects')}
              className="mt-2.5 inline-flex items-center gap-1 text-xs text-red-400 font-bold hover:text-red-300 transition-colors"
            >
              Ver matérias <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

      </div>

      {/* AUTOMATIC DAILY QUESTIONS CHART */}
      <div className="bg-canvas/80 border border-zinc-800/80 rounded-2xl p-4 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-red-600/10 text-red-500 rounded-xl border border-red-500/20 shrink-0">
              <BarChart3 className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Evolução Diária de Questões</h3>
              <p className="text-xs text-zinc-400">Resoluções nos últimos 7 dias em tempo real</p>
            </div>
          </div>
          <span className="text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded-xl self-start sm:self-auto tabular-nums">
            Hoje: {dailyQuestions} questões
          </span>
        </div>

        <div className="h-52 w-full pt-1 overflow-hidden min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartDataQuestions} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.6} />
              <XAxis dataKey="dayLabel" stroke="#71717a" fontSize={11} tickLine={false} />
              <YAxis stroke="#71717a" fontSize={11} tickLine={false} allowDecimals={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#121215', borderColor: '#27272a', borderRadius: '12px' }}
                labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                formatter={(val: any) => [`${val} questões`, 'Resolvidas']}
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {chartDataQuestions.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.dateStr === todayStr ? '#dc2626' : '#3f3f46'} 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* DIÁRIO DE ESTUDOS - UNIFIED CARD WITH 5 OPTIONS & SQUARE BLOCKS CHART */}
      <div className="p-4 sm:p-6 rounded-2xl bg-canvas/80 border border-zinc-800/80 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-red-600/10 text-red-500 rounded-xl border border-red-500/20 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Diário de Estudos
              </h2>
              <p className="text-xs text-zinc-400">Como estou hoje? Registro com 1 clique e histórico em blocos</p>
            </div>
          </div>
          <span className="text-xs font-bold text-red-400 bg-red-500/10 px-2.5 py-1 rounded-xl border border-red-500/20 self-start sm:self-auto uppercase tracking-wider">
            {todayStr}
          </span>
        </div>

        {/* 5 Options - One Click Registration */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
            Como estou hoje?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {RATING_OPTIONS.map((item) => {
              const isSelected = dailyRating === item.state;
              return (
                <button
                  key={item.state}
                  type="button"
                  onClick={() => saveDailyFeedback(item.state)}
                  className={`min-h-[48px] py-2.5 px-3 rounded-2xl text-xs font-bold transition-all border flex items-center justify-center gap-2 active:scale-95 text-left cursor-pointer ${
                    isSelected
                      ? `${item.bg} ${item.border} ${item.text} ring-2 ring-red-500 shadow-lg shadow-red-950/40 font-bold`
                      : 'bg-panel/80 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  <span className="text-base shrink-0">{item.emoji}</span>
                  <span className="truncate">{item.shortLabel}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-white ml-auto shrink-0" />}
                </button>
              );
            })}
          </div>
          {feedbackSavedMsg && (
            <p className="text-[11px] text-emerald-400 font-bold flex items-center gap-1.5 pt-1 animate-fade-in">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              Estado mental registrado para hoje: <span className="text-white font-semibold">{dailyRating}</span>
            </p>
          )}
        </div>

        {/* Square Blocks Visualization (Histórico em Quadrados) */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Square className="w-3.5 h-3.5 text-red-500" /> Histórico de Estado Mental (Últimos 14 dias)
            </span>
            <span className="text-[10px] text-zinc-500 font-medium">Blocos Diários</span>
          </div>

          <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5 sm:gap-2">
            {diaryDays.map((d) => {
              const hasRating = !!d.ratingObj;
              return (
                <div
                  key={d.dateStr}
                  title={`${d.label} (${d.dayOfWeek}): ${d.rating || 'Não registrado'}`}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-xl border text-center transition-all ${
                    hasRating
                      ? `${d.ratingObj?.bg} ${d.ratingObj?.border} text-white shadow-sm`
                      : d.isToday
                      ? 'bg-panel/80 border-dashed border-red-500/50 text-zinc-300 ring-1 ring-red-500/30'
                      : 'bg-panel/40 border-zinc-800/80 text-zinc-600'
                  }`}
                >
                  <span className="text-[9px] font-bold opacity-60 leading-none mb-1">{d.dayOfWeek}</span>
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                    hasRating ? 'bg-canvas/80 border border-white/10' : 'bg-zinc-800/70 text-zinc-500'
                  }`}>
                    {d.ratingObj ? d.ratingObj.emoji : d.isToday ? '?' : '—'}
                  </div>
                  <span className="text-[8px] font-bold mt-1 truncate max-w-full">
                    {d.ratingObj ? d.ratingObj.shortLabel : d.dayOfMonth}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-zinc-800/60 text-[10px] text-zinc-400">
            <div className="flex flex-wrap items-center gap-2.5">
              {RATING_OPTIONS.map((opt) => (
                <span key={opt.state} className="flex items-center gap-1">
                  <span>{opt.emoji}</span>
                  <span className="text-zinc-300 font-medium">{opt.shortLabel}</span>
                </span>
              ))}
            </div>
            <span className="text-zinc-500 font-medium">Clique em uma opção acima para atualizar o dia de hoje.</span>
          </div>
        </div>

        {/* Optional Reflection Notes & Tags */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
              O que aprendi hoje? (opcional)
            </label>
            <textarea
              value={dailyNotes}
              onChange={(e) => setDailyNotes(e.target.value)}
              onBlur={() => saveDailyFeedback(dailyRating, dailyNotes, dailyTag)}
              placeholder="Resumo direto: o que funcionou bem, o que ajustar amanhã..."
              rows={2}
              className="w-full bg-panel/90 border border-zinc-800/80 rounded-xl p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
              Foco do dia:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Foco Máximo ⚡',
                'Cansado mas Entregou 🦾',
                'Volume de Questões 🎯',
                'Ajustar Dificuldades ⚠️',
                'Revisão Concluída 📚'
              ].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => saveDailyFeedback(dailyRating, dailyNotes, tag)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-bold transition border active:scale-95 cursor-pointer ${
                    dailyTag === tag
                      ? 'bg-red-600/20 text-red-300 border-red-500/40 font-semibold'
                      : 'bg-panel/80 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* EDITABLE WEEKLY STUDY DIVISION SECTION */}
      <div className="p-4 sm:p-6 rounded-2xl bg-canvas/80 border border-zinc-800/80 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-red-500" />
              <h2 className="text-lg sm:text-xl font-bold text-white">Cronograma Semanal de Estudos</h2>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Blocos de estudo diários ({completedWeeklyTasks}/{totalWeeklyTasks} concluídos · {weeklyProgressPct}%)
            </p>
          </div>

          <button 
            onClick={() => setShowAddTaskModal(true)}
            className="min-h-[40px] px-3.5 py-2 bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-red-600/20 shrink-0"
          >
            <Plus className="w-4 h-4" /> Adicionar Bloco
          </button>
        </div>

        {/* Day Selector Tabs (Smooth touch carousel) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar">
          {dayOrder.map((dayId) => {
            const dayData = weeklySchedule.find(d => d.dayId === dayId);
            const total = dayData?.tasks.length || 0;
            const completed = dayData?.tasks.filter(t => t.completed).length || 0;
            const isToday = dayId === getTodayDayId();
            const isSelected = selectedDayId === dayId;

            return (
              <button
                key={dayId}
                onClick={() => setSelectedDayId(dayId)}
                className={`min-h-[44px] flex-1 min-w-[70px] sm:min-w-[85px] py-2 px-2 rounded-2xl border text-center transition-all active:scale-95 ${
                  isSelected 
                    ? 'bg-red-950/40 border-red-500 text-white shadow-md shadow-red-600/15' 
                    : 'bg-panel/80 border-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-center gap-1 mb-0.5">
                  <span className={`text-xs font-bold uppercase tracking-tight ${isSelected ? 'text-red-400' : 'text-zinc-200'}`}>
                    {dayData?.shortName || dayId.toUpperCase()}
                  </span>
                  {isToday && (
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" title="Hoje" />
                  )}
                </div>
                <div className="text-[9px] font-bold text-zinc-500 tabular-nums">
                  {completed}/{total}
                </div>
              </button>
            );
          })}
        </div>

        {/* Tasks list for selected day */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{activeDaySchedule.dayName || 'Horários'}</span>
              <span className="text-xs font-normal text-zinc-400">({activeDaySchedule.tasks.length} blocos agendados)</span>
            </h3>
          </div>

          {activeDaySchedule.tasks.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeDaySchedule.tasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                    task.completed 
                      ? 'bg-emerald-950/10 border-emerald-500/20 opacity-70' 
                      : 'bg-panel border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      onClick={() => handleToggleTaskCompleted(selectedDayId, task.id)}
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        task.completed 
                          ? 'bg-emerald-500 border-emerald-400 text-white' 
                          : 'bg-canvas border-zinc-700 text-transparent hover:border-red-500'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </button>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-canvas text-neutral-300 border border-zinc-800">
                          {task.time}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-400 border border-red-500/20">
                          {task.area}
                        </span>
                      </div>
                      <h4 className={`text-sm font-bold truncate ${task.completed ? 'line-through text-neutral-400' : 'text-white'}`}>
                        {task.subject}: <span className="font-medium text-neutral-300">{task.topic}</span>
                      </h4>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteTask(selectedDayId, task.id)}
                    className="p-1.5 rounded-lg bg-canvas text-neutral-500 hover:text-red-400 hover:bg-zinc-800 transition"
                    title="Excluir Horário"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-panel/40 border border-zinc-800 border-dashed text-center space-y-2">
              <CalendarClock className="w-8 h-8 text-neutral-600 mx-auto" />
              <p className="text-xs text-neutral-400">Nenhum horário de estudo cadastrado para este dia.</p>
              <button 
                onClick={() => setShowAddTaskModal(true)}
                className="text-xs text-red-500 font-bold hover:underline"
              >
                + Adicionar Horário
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add Schedule Task Modal */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="p-6 rounded-2xl bg-canvas border border-zinc-800 max-w-md w-full space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <Plus className="w-5 h-5 text-red-500" /> Adicionar Bloco de Estudo
              </h3>
              <button onClick={() => setShowAddTaskModal(false)} className="text-neutral-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTaskToDay} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-400 uppercase">Dia Selecionado</label>
                <select
                  value={selectedDayId}
                  onChange={(e) => setSelectedDayId(e.target.value as any)}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value="seg">Segunda-feira</option>
                  <option value="ter">Terça-feira</option>
                  <option value="qua">Quarta-feira</option>
                  <option value="qui">Quinta-feira</option>
                  <option value="sex">Sexta-feira</option>
                  <option value="sab">Sábado</option>
                  <option value="dom">Domingo</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-400 uppercase">Horário</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: 08:00 - 10:00"
                  value={newTaskTime}
                  onChange={(e) => setNewTaskTime(e.target.value)}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-400 uppercase">Área do Conhecimento</label>
                <select
                  value={newTaskArea}
                  onChange={(e) => setNewTaskArea(e.target.value as StudyArea)}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value="Ciências da Natureza">Ciências da Natureza</option>
                  <option value="Matemática">Matemática</option>
                  <option value="Ciências Humanas">Ciências Humanas</option>
                  <option value="Linguagens">Linguagens</option>
                  <option value="Redação">Redação</option>
                  <option value="Macetes & Estratégia">Macetes & Estratégia</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-400 uppercase">Matéria</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Biologia, Química, Física, Matemática"
                  value={newTaskSubject}
                  onChange={(e) => setNewTaskSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-neutral-400 uppercase">Tópico / Conteúdo</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Citologia, Estequiometria, Leis de Newton"
                  value={newTaskTopic}
                  onChange={(e) => setNewTaskTopic(e.target.value)}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="flex-1 py-2 rounded-xl bg-zinc-800 text-neutral-300 text-xs font-bold hover:bg-zinc-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  Salvar Horário
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
