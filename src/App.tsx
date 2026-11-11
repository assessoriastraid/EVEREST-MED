import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ApplicationShell } from './components/ApplicationShell';
import { WelcomeHome } from './components/WelcomeHome';
import { StudyDashboard } from './components/StudyDashboard';
import { SubjectTracker } from './components/SubjectTracker';
import { StudyMethodView } from './components/StudyMethodView';
import { PillarsView } from './components/PillarsView';
import { AnalyticsView } from './components/AnalyticsView';
import { ErrorBankView } from './components/ErrorBankView';
import { EssayStudio } from './components/EssayStudio';
import { MockTestTracker } from './components/MockTestTracker';
import { FlashcardsApp, defaultFlashcards } from './components/FlashcardsApp';
import { ControlPanel } from './components/ControlPanel';
import { RewardsView } from './components/RewardsView';
import { initialStudyTopics, defaultErrorBank, defaultFiveStepSessions, defaultWeeklySchedule } from './utils/initialStudyData';
import { ActiveTab, StudyTopic, EssayDraft, MockTest, Flashcard, StudySession, ErrorEntry, FiveStepSession, WeeklySchedule, StudyArea } from './types';

export default function App() {
  const [editorSection, setEditorSection] = useState<'topics' | 'schedule'>('topics');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [activeTab]);
  
  // App Core State
  const [topics, setTopics] = useState<StudyTopic[]>([]);
  const [essays, setEssays] = useState<EssayDraft[]>([]);
  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [errorBank, setErrorBank] = useState<ErrorEntry[]>([]);
  const [fiveStepSessions, setFiveStepSessions] = useState<FiveStepSession[]>([]);
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>([]);
  const [streakDays, setStreakDays] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string>('');

  // Selected topic for automated AI Explaining navigation
  const [selectedTopicForAi, setSelectedTopicForAi] = useState<StudyTopic | null>(null);

  // 1. Fetch initial study data from DB on mount
  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/api/study-data');
        if (!response.ok) throw new Error("Erro ao carregar os dados.");
        const data = await response.json();

        // Bootstrapping: If arrays are empty, pre-populate with mock study data
        const loadedTopics = data.topics && data.topics.length > 0 
          ? data.topics 
          : initialStudyTopics;
          
        const loadedFlashcards = data.flashcards && data.flashcards.length > 0
          ? data.flashcards
          : defaultFlashcards.map((f, i) => ({ ...f, id: `fc-boot-${i}` }));

        const loadedErrorBank = data.errorBank && data.errorBank.length > 0
          ? data.errorBank
          : defaultErrorBank;

        const loadedSessions = data.fiveStepSessions && data.fiveStepSessions.length > 0
          ? data.fiveStepSessions
          : defaultFiveStepSessions;

        const loadedSchedule = data.weeklySchedule && data.weeklySchedule.length > 0
          ? data.weeklySchedule
          : defaultWeeklySchedule;

        setTopics(loadedTopics);
        setEssays(data.essays || []);
        setMockTests(data.mockTests || []);
        setFlashcards(loadedFlashcards);
        setSessions(data.sessions || []);
        setErrorBank(loadedErrorBank);
        setFiveStepSessions(loadedSessions);
        setWeeklySchedule(loadedSchedule);
        
        if (data.streakDays !== undefined) {
          setStreakDays(data.streakDays);
        } else {
          setStreakDays(0);
        }

        // If it was empty bootstrapping, let me immediately save
        if (!data.topics || data.topics.length === 0) {
          const defaultState = {
            topics: loadedTopics,
            essays: [],
            mockTests: [],
            flashcards: loadedFlashcards,
            sessions: [],
            errorBank: loadedErrorBank,
            fiveStepSessions: loadedSessions,
            weeklySchedule: loadedSchedule,
            streakDays: 0
          };
          await fetch('/api/study-data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(defaultState)
          });
        }

        setLastSavedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  // 2. Core save routine to write state to study_data.json
  const handleSaveData = async (
    updatedTopics = topics, 
    updatedEssays = essays, 
    updatedMocks = mockTests, 
    updatedCards = flashcards, 
    updatedSessions = sessions,
    updatedErrors = errorBank,
    updatedFiveStep = fiveStepSessions,
    updatedStreak = streakDays,
    updatedSchedule = weeklySchedule
  ) => {
    setIsSaving(true);
    try {
      const stateToSave = {
        topics: updatedTopics,
        essays: updatedEssays,
        mockTests: updatedMocks,
        flashcards: updatedCards,
        sessions: updatedSessions,
        errorBank: updatedErrors,
        fiveStepSessions: updatedFiveStep,
        weeklySchedule: updatedSchedule,
        streakDays: updatedStreak
      };

      const response = await fetch('/api/study-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stateToSave)
      });

      if (!response.ok) throw new Error("Erro ao salvar.");
      setLastSavedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateWeeklySchedule = (newSchedule: WeeklySchedule) => {
    setWeeklySchedule(newSchedule);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, errorBank, fiveStepSessions, streakDays, newSchedule);
  };

  // 3. Mutator Handlers (Trigger auto-saves)
  const handleUpdateTopic = (updatedTopic: StudyTopic) => {
    const updated = topics.map(t => t.id === updatedTopic.id ? updatedTopic : t);
    setTopics(updated);
    handleSaveData(updated);
  };

  const handleAddTopic = (newTopic: Omit<StudyTopic, 'id'>) => {
    const added: StudyTopic = {
      ...newTopic,
      id: `topic-${Date.now()}`
    };
    const updated = [...topics, added];
    setTopics(updated);
    handleSaveData(updated);
  };

  const handleDeleteTopic = (id: string) => {
    const updated = topics.filter(t => t.id !== id);
    setTopics(updated);
    handleSaveData(updated);
  };

  const handleAddEssay = (newEssay: Omit<EssayDraft, 'id'>) => {
    const added: EssayDraft = {
      ...newEssay,
      id: `essay-${Date.now()}`
    };
    const updated = [added, ...essays];
    setEssays(updated);
    handleSaveData(topics, updated);
  };

  const handleUpdateEssay = (updatedEssay: EssayDraft) => {
    const updated = essays.map(e => e.id === updatedEssay.id ? updatedEssay : e);
    setEssays(updated);
    handleSaveData(topics, updated);
  };

  const handleDeleteEssay = (id: string) => {
    const updated = essays.filter(e => e.id !== id);
    setEssays(updated);
    handleSaveData(topics, updated);
  };

  const handleAddMockTest = (newMock: Omit<MockTest, 'id'>) => {
    const added: MockTest = {
      ...newMock,
      id: `mock-${Date.now()}`
    };
    const updated = [added, ...mockTests];
    setMockTests(updated);
    handleSaveData(topics, essays, updated);
  };

  const handleDeleteMockTest = (id: string) => {
    const updated = mockTests.filter(m => m.id !== id);
    setMockTests(updated);
    handleSaveData(topics, essays, updated);
  };

  const handleAddFlashcard = (newCard: Omit<Flashcard, 'id'>) => {
    const added: Flashcard = {
      ...newCard,
      id: `fc-${Date.now()}`
    };
    const updated = [...flashcards, added];
    setFlashcards(updated);
    handleSaveData(topics, essays, mockTests, updated);
  };

  const handleUpdateFlashcard = (updatedCard: Flashcard) => {
    const updated = flashcards.map(c => c.id === updatedCard.id ? updatedCard : c);
    setFlashcards(updated);
    handleSaveData(topics, essays, mockTests, updated);
  };

  const handleDeleteFlashcard = (id: string) => {
    const updated = flashcards.filter(c => c.id !== id);
    setFlashcards(updated);
    handleSaveData(topics, essays, mockTests, updated);
  };

  // Error Bank Handlers
  const handleAddError = (newError: ErrorEntry) => {
    const updated = [newError, ...errorBank];
    setErrorBank(updated);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, updated);
  };

  const handleToggleResolveError = (id: string) => {
    const updated = errorBank.map(e => e.id === id ? { ...e, resolved: !e.resolved } : e);
    setErrorBank(updated);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, updated);
  };

  const handleDeleteError = (id: string) => {
    const updated = errorBank.filter(e => e.id !== id);
    setErrorBank(updated);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, updated);
  };

  // 5-Step Session Handler
  const handleSaveSession = (newSession: FiveStepSession) => {
    const updated = [newSession, ...fiveStepSessions];
    setFiveStepSessions(updated);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, errorBank, updated);
  };

  const handleIncrementStreak = () => {
    const newStreak = streakDays + 1;
    setStreakDays(newStreak);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, errorBank, fiveStepSessions, newStreak);
  };

  const handleResetStreak = () => {
    setStreakDays(0);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, errorBank, fiveStepSessions, 0);
  };

  const handleSetStreak = (days: number) => {
    const safeStreak = Math.max(0, days);
    setStreakDays(safeStreak);
    handleSaveData(topics, essays, mockTests, flashcards, sessions, errorBank, fiveStepSessions, safeStreak);
  };

  const [selectedTopicForMethod, setSelectedTopicForMethod] = useState<string | null>(null);

  const handleNavigateToMethod = (topicId: string) => {
    setSelectedTopicForMethod(topicId);
    setActiveTab('method');
  };

  const handleStartMethodForSublevel = (sublevelName: string, subjectName: string, level: number) => {
    const existing = topics.find(t => 
      t.name.toLowerCase() === sublevelName.toLowerCase() && 
      (t.subjectName.toLowerCase().includes(subjectName.toLowerCase()) || subjectName.toLowerCase().includes(t.subjectName.toLowerCase()))
    );

    if (existing) {
      handleNavigateToMethod(existing.id);
    } else {
      let area: StudyArea = 'Ciências da Natureza';
      const sLower = subjectName.toLowerCase();
      if (sLower.includes('matemática')) area = 'Matemática';
      else if (sLower.includes('história') || sLower.includes('geografia') || sLower.includes('filosofia') || sLower.includes('sociologia')) area = 'Ciências Humanas';
      else if (sLower.includes('português') || sLower.includes('literatura') || sLower.includes('linguagens')) area = 'Linguagens';
      else if (sLower.includes('inglês')) area = 'Inglês';
      else if (sLower.includes('redação')) area = 'Redação';

      const newTopicId = `topic-${Date.now()}`;
      const newTopic: StudyTopic = {
        id: newTopicId,
        name: sublevelName,
        subjectName: subjectName,
        area: area,
        incidence: 'Alta',
        level: level,
        status: 'Pendente',
        notes: ''
      };
      const updated = [...topics, newTopic];
      setTopics(updated);
      handleSaveData(updated);
      handleNavigateToMethod(newTopicId);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center text-neutral-400 gap-3">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-4 border-t-red-600 border-zinc-800 rounded-full"
        />
        <span className="text-xs font-black uppercase tracking-widest animate-pulse">Preparando seu espaço de estudos…</span>
      </div>
    );
  }

  return (
    <ApplicationShell activeTab={activeTab} onNavigate={(tab) => { if (tab === 'editor') setEditorSection('topics'); setActiveTab(tab); }} onSave={() => handleSaveData()} isSaving={isSaving} lastSavedAt={lastSavedAt}>
      {/* Main Responsive Canvas Container */}
      <main id="main-content" className={`app-main page-${activeTab}`} tabIndex={-1}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="page-content"
          >
            {activeTab === 'dashboard' && (
              <WelcomeHome onOpenPlanner={() => { setEditorSection('schedule'); setActiveTab('editor'); }} topics={topics} streakDays={streakDays} weeklySchedule={weeklySchedule} onNavigate={setActiveTab} onStartTopic={handleNavigateToMethod} onUpdateSchedule={handleUpdateWeeklySchedule}>
              <StudyDashboard 
                topics={topics}
                mockTests={mockTests}
                essays={essays}
                streakDays={streakDays}
                weeklySchedule={weeklySchedule}
                onUpdateWeeklySchedule={handleUpdateWeeklySchedule}
                onNavigateToTab={setActiveTab}
                onIncrementStreak={handleIncrementStreak}
                onResetStreak={handleResetStreak}
              />
              </WelcomeHome>
            )}

            {activeTab === 'method' && (
              <StudyMethodView 
                topics={topics}
                preselectedTopicId={selectedTopicForMethod}
                onUpdateTopic={handleUpdateTopic}
                onSaveSession={handleSaveSession}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView 
                topics={topics}
                errorBank={errorBank}
                fiveStepSessions={fiveStepSessions}
              />
            )}

            {activeTab === 'pillars' && (
              <PillarsView 
                topics={topics}
                fiveStepSessions={fiveStepSessions}
                onNavigateToMethod={handleNavigateToMethod}
                onStartMethodForSublevel={handleStartMethodForSublevel}
              />
            )}

            {activeTab === 'subjects' && (
              <SubjectTracker 
                topics={topics}
                onUpdateTopic={handleUpdateTopic}
                onAddTopic={handleAddTopic}
                onDeleteTopic={handleDeleteTopic}
              />
            )}

            {activeTab === 'errors' && (
              <ErrorBankView 
                errors={errorBank}
                topics={topics}
                onAddError={handleAddError}
                onToggleResolveError={handleToggleResolveError}
                onDeleteError={handleDeleteError}
              />
            )}

            {activeTab === 'essay' && (
              <EssayStudio 
                essays={essays}
                onAddEssay={handleAddEssay}
                onUpdateEssay={handleUpdateEssay}
                onDeleteEssay={handleDeleteEssay}
              />
            )}

            {activeTab === 'mock-tests' && (
              <MockTestTracker 
                mockTests={mockTests}
                onAddMockTest={handleAddMockTest}
                onDeleteMockTest={handleDeleteMockTest}
              />
            )}

            {activeTab === 'flashcards' && (
              <FlashcardsApp 
                flashcards={flashcards}
                onAddFlashcard={handleAddFlashcard}
                onUpdateFlashcard={handleUpdateFlashcard}
                onDeleteFlashcard={handleDeleteFlashcard}
              />
            )}

            {activeTab === 'rewards' && (
              <RewardsView 
                currentLevel={streakDays || 1}
              />
            )}

            {activeTab === 'editor' && (
              <ControlPanel initialSection={editorSection}
                topics={topics}
                onUpdateTopic={handleUpdateTopic}
                onAddTopic={handleAddTopic}
                onDeleteTopic={handleDeleteTopic}
                streakDays={streakDays}
                onIncrementStreak={handleIncrementStreak}
                onResetStreak={handleResetStreak}
                onSetStreak={handleSetStreak}
                weeklySchedule={weeklySchedule}
                onUpdateWeeklySchedule={handleUpdateWeeklySchedule}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

    </ApplicationShell>
  );
}
