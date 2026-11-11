import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { 
  Brain, 
  Plus, 
  Trash2, 
  Check, 
  Eye, 
  Sparkles, 
  HelpCircle, 
  ArrowRight, 
  BookOpen, 
  Layers, 
  Settings, 
  Clock, 
  Sliders, 
  CheckCircle2, 
  RotateCcw,
  BarChart3,
  List,
  Play,
  TrendingUp,
  Award,
  Activity,
  Zap,
  Folder,
  FolderPlus,
  FolderOpen,
  Crown,
  Flame,
  RotateCw,
  RefreshCw,
  Edit2,
  X,
  Filter
} from 'lucide-react';
import { Flashcard, StudyArea } from '../types';
import { LevelUpParticleEffect } from './LevelUpParticleEffect';
import { playLevelUpSound, playImpactMilestoneSound } from '../utils/audioSynth';

type FlashcardsAppProps = {
  flashcards: Flashcard[];
  onAddFlashcard: (card: Omit<Flashcard, 'id'>) => void;
  onUpdateFlashcard: (card: Flashcard) => void;
  onDeleteFlashcard: (id: string) => void;
};

export const defaultFlashcards: Omit<Flashcard, 'id'>[] = [
  {
    front: "Qual organela é responsável pela respiração celular aeróbica e possui DNA próprio?",
    back: "Mitocôndria. Ela realiza o Ciclo de Krebs e a Fosforilação Oxidativa para gerar ATP.",
    deckName: "Biologia",
    level: 2,
    nextReviewDate: new Date().toISOString(),
    box: 1,
    intervalDays: 1
  },
  {
    front: "Qual a fórmula matemática fundamental da Ondulatória?",
    back: "v = λ * f (Velocidade = Comprimento de onda * Frequência). Lembrete: 'Quem vê, lamber ferida'.",
    deckName: "Física",
    level: 3,
    nextReviewDate: new Date().toISOString(),
    box: 1,
    intervalDays: 1
  },
  {
    front: "Quais são os 5 elementos obrigatórios de uma proposta de intervenção (Competência 5) nota 200?",
    back: "1. Agente (Quem fará?)\n2. Ação (O que fará?)\n3. Meio/Modo (Como fará?)\n4. Efeito (Para que fará?)\n5. Detalhamento (Explicação adicional de um dos itens).",
    deckName: "Redação",
    level: 5,
    nextReviewDate: new Date().toISOString(),
    box: 1,
    intervalDays: 1
  },
  {
    front: "O que é Eutrofização no contexto de Ecologia (ENEM)?",
    back: "Aumento de nutrientes na água (por esgoto/fertilizantes), causando proliferação de algas. Isso bloqueia a luz, mata plantas aquáticas, decompõe matéria organicamente gerando consumo de O2 e resultando na morte de peixes.",
    deckName: "Biologia",
    level: 8,
    nextReviewDate: new Date().toISOString(),
    box: 1,
    intervalDays: 1
  },
  {
    front: "Em química, qual a principal diferença de ânodo/cátodo entre Pilha e Eletrólise?",
    back: "Pilha (espontânea): Ânodo é polo NEGATIVO (oxidação); Cátodo é polo POSITIVO (redução).\nEletrólise (não-espontânea): Ânodo é polo POSITIVO (oxidação); Cátodo é polo NEGATIVO (redução).",
    deckName: "Química",
    level: 7,
    nextReviewDate: new Date().toISOString(),
    box: 1,
    intervalDays: 1
  },
  {
    front: "O que diz o Teorema de Pitágoras e em qual triângulo ele se aplica?",
    back: "a² = b² + c² (A hipotenusa ao quadrado é igual à soma dos quadrados dos catetos). Aplica-se exclusivamente em Triângulos Retângulos (com ângulo de 90°).",
    deckName: "Matemática",
    level: 1,
    nextReviewDate: new Date().toISOString(),
    box: 1,
    intervalDays: 1
  }
];

// Default Folders (Pastas) Structure
export const DEFAULT_FOLDERS: Record<string, string[]> = {
  '🧬 Ciências da Natureza': ['Biologia', 'Química', 'Física'],
  '📐 Matemática & Exatas': ['Matemática'],
  '📚 Linguagens & Redação': ['Redação', 'Língua Portuguesa', 'Literatura'],
  '🏛️ Ciências Humanas': ['Humanas', 'Filosofia', 'História', 'Geografia'],
  '🩺 Medicina & TRI': ['Geral', 'Erros de Simulados', 'Anatomia / TRI']
};

export function FlashcardsApp({
  flashcards,
  onAddFlashcard,
  onUpdateFlashcard,
  onDeleteFlashcard
}: FlashcardsAppProps) {
  const [activeTab, setActiveTab] = useState<'folders' | 'decks' | 'study' | 'manage' | 'stats'>('folders');
  const [selectedDeck, setSelectedDeck] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  
  // Study Mode: 'scheduled' (Anki SM-2 due cards) vs 'infinite' (Revisar De Novo / Sem Limites)
  const [studyMode, setStudyMode] = useState<'scheduled' | 'infinite'>('scheduled');

  // Particle & Impact FX States
  const [showParticles, setShowParticles] = useState(false);
  const [impactMilestone, setImpactMilestone] = useState<number | null>(null);

  const [filterDeckManage, setFilterDeckManage] = useState<string>('Todos');
  const [filterLevelManage, setFilterLevelManage] = useState<string>('Todos');

  // Folder -> Decks Mapping state
  const [folderDecksMap, setFolderDecksMap] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('everest_folder_decks_map_v3');
      return saved ? JSON.parse(saved) : DEFAULT_FOLDERS;
    } catch (e) {
      return DEFAULT_FOLDERS;
    }
  });

  const saveFolderDecksMap = (updated: Record<string, string[]>) => {
    setFolderDecksMap(updated);
    try {
      localStorage.setItem('everest_folder_decks_map_v3', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Custom Pastas (Folders) created by user
  const [customFolders, setCustomFolders] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('everest_custom_folders');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);

  // Deck Creation Inside Folder Modal
  const [showCreateDeckModal, setShowCreateDeckModal] = useState(false);
  const [targetFolderForNewDeck, setTargetFolderForNewDeck] = useState<string>('');
  const [newDeckNameInput, setNewDeckNameInput] = useState('');
  const [newDeckSubjectInput, setNewDeckSubjectInput] = useState<string>('Biologia');

  const handleCreateDeckInFolder = () => {
    if (!newDeckNameInput.trim() || !targetFolderForNewDeck) return;
    const cleanDeckName = newDeckNameInput.trim();
    const currentList = folderDecksMap[targetFolderForNewDeck] || [];
    
    if (!currentList.includes(cleanDeckName)) {
      const updatedFolderDecks = {
        ...folderDecksMap,
        [targetFolderForNewDeck]: [...currentList, cleanDeckName]
      };
      saveFolderDecksMap(updatedFolderDecks);
    }

    setNewDeck(cleanDeckName);
    setShowCreateDeckModal(false);
    setNewDeckNameInput('');
    triggerAutoSync();
    alert(`Baralho "${cleanDeckName}" criado com sucesso dentro da pasta "${targetFolderForNewDeck}"!`);
  };

  // Edit Mode & Auto Sync Indicator
  const [appLinkMode, setAppLinkMode] = useState<'study' | 'edit'>('edit');
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);

  const triggerAutoSync = () => {
    setSyncStatusMsg("Sincronizado automaticamente com sucesso!");
    setTimeout(() => setSyncStatusMsg(null), 3000);
  };

  // Card Editing State
  const [editingCard, setEditingCard] = useState<Flashcard | null>(null);

  // Deleted Folders List state (allows deleting both default and custom folders)
  const [deletedFolders, setDeletedFolders] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('everest_deleted_folders');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Custom Filter Tags state
  const [customFilterTags, setCustomFilterTags] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('everest_flashcard_custom_filters');
      return saved ? JSON.parse(saved) : ['🔥 Alta Prioridade', '⚠️ Erros Recorrentes', '⚡ Revisão de Véspera', '🧠 Mnemônicos'];
    } catch (e) {
      return ['🔥 Alta Prioridade', '⚠️ Erros Recorrentes', '⚡ Revisão de Véspera', '🧠 Mnemônicos'];
    }
  });

  const [selectedCustomFilter, setSelectedCustomFilter] = useState<string>('Todos');
  const [showNewFilterModal, setShowNewFilterModal] = useState(false);
  const [newFilterInput, setNewFilterInput] = useState('');

  const handleCreateCustomFilter = () => {
    if (!newFilterInput.trim()) return;
    const cleanFilter = newFilterInput.trim();
    if (!customFilterTags.includes(cleanFilter)) {
      const updated = [...customFilterTags, cleanFilter];
      setCustomFilterTags(updated);
      try {
        localStorage.setItem('everest_flashcard_custom_filters', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }
    setNewFilterInput('');
    setShowNewFilterModal(false);
    triggerAutoSync();
  };

  const handleDeleteCustomFilter = (filterName: string) => {
    if (confirm(`Excluir o filtro personalizado "${filterName}"?`)) {
      const updated = customFilterTags.filter(f => f !== filterName);
      setCustomFilterTags(updated);
      if (selectedCustomFilter === filterName) setSelectedCustomFilter('Todos');
      try {
        localStorage.setItem('everest_flashcard_custom_filters', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      triggerAutoSync();
    }
  };

  // Folder Rename & Delete Handlers
  const handleRenameFolder = (oldFolder: string) => {
    const newName = prompt('Novo nome para a pasta:', oldFolder);
    if (newName && newName.trim() !== '' && newName !== oldFolder) {
      const formatted = newName.startsWith('📁') ? newName : `📁 ${newName.trim()}`;
      if (customFolders.includes(oldFolder)) {
        const updated = customFolders.map(f => f === oldFolder ? formatted : f);
        setCustomFolders(updated);
        try {
          localStorage.setItem('everest_custom_folders', JSON.stringify(updated));
        } catch (e) { console.error(e); }
      }
      triggerAutoSync();
    }
  };

  const handleDeleteFolder = (folderName: string) => {
    if (confirm(`Excluir a pasta "${folderName}"? (Os baralhos e flashcards continuarão preservados no sistema)`)) {
      // 1. Remove from customFolders if present
      const updatedCustom = customFolders.filter(f => f !== folderName);
      setCustomFolders(updatedCustom);
      try {
        localStorage.setItem('everest_custom_folders', JSON.stringify(updatedCustom));
      } catch (e) { console.error(e); }

      // 2. Add to deletedFolders list
      const updatedDeleted = Array.from(new Set([...deletedFolders, folderName]));
      setDeletedFolders(updatedDeleted);
      try {
        localStorage.setItem('everest_deleted_folders', JSON.stringify(updatedDeleted));
      } catch (e) { console.error(e); }

      // 3. Clean from folderDecksMap
      const updatedFolderDecksMap = { ...folderDecksMap };
      delete updatedFolderDecksMap[folderName];
      saveFolderDecksMap(updatedFolderDecksMap);

      if (selectedFolder === folderName) setSelectedFolder(null);

      triggerAutoSync();
    }
  };

  const handleAddCustomFolder = () => {
    if (!newFolderName.trim()) return;
    const nameWithIcon = newFolderName.startsWith('📁') ? newFolderName : `📁 ${newFolderName.trim()}`;
    if (!customFolders.includes(nameWithIcon)) {
      const updated = [...customFolders, nameWithIcon];
      setCustomFolders(updated);
      try {
        localStorage.setItem('everest_custom_folders', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }
    setNewFolderName('');
    setShowNewFolderModal(false);
    triggerAutoSync();
  };

  // Custom Spacing Intervals Settings
  const [showIntervalSettings, setShowIntervalSettings] = useState(false);
  const [intervalConfig, setIntervalConfig] = useState<{
    againVal: number; againUnit: 'm' | 'h' | 'd';
    hardVal: number; hardUnit: 'm' | 'h' | 'd';
    goodVal: number; goodUnit: 'm' | 'h' | 'd';
    easyVal: number; easyUnit: 'm' | 'h' | 'd';
  }>(() => {
    try {
      const saved = localStorage.getItem('everest_anki_intervals_v2');
      return saved ? JSON.parse(saved) : {
        againVal: 10, againUnit: 'm',
        hardVal: 1, hardUnit: 'h',
        goodVal: 1, goodUnit: 'd',
        easyVal: 4, easyUnit: 'd'
      };
    } catch (e) {
      return {
        againVal: 10, againUnit: 'm',
        hardVal: 1, hardUnit: 'h',
        goodVal: 1, goodUnit: 'd',
        easyVal: 4, easyUnit: 'd'
      };
    }
  });

  const saveIntervalConfig = (newCfg: typeof intervalConfig) => {
    setIntervalConfig(newCfg);
    try {
      localStorage.setItem('everest_anki_intervals_v2', JSON.stringify(newCfg));
    } catch (e) {
      console.error(e);
    }
  };

  // Review Logs for Daily Stats
  const [reviewLogs, setReviewLogs] = useState<{
    id: string;
    date: string; // YYYY-MM-DD
    timestamp: number;
    outcome: 'again' | 'hard' | 'good' | 'easy';
    deckName: string;
  }[]>(() => {
    try {
      const saved = localStorage.getItem('everest_flashcard_logs');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const saveReviewLog = (outcome: 'again' | 'hard' | 'good' | 'easy', deckName: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const newEntry = {
      id: String(Date.now()),
      date: todayStr,
      timestamp: Date.now(),
      outcome,
      deckName
    };
    const updated = [newEntry, ...reviewLogs];
    setReviewLogs(updated);
    try {
      localStorage.setItem('everest_flashcard_logs', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Bulk Import State
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');
  
  const handleBulkImport = () => {
    const lines = bulkText.split('\n');
    let imported = 0;
    lines.forEach(line => {
      let front = '';
      let back = '';
      if (line.includes('|')) {
        const parts = line.split('|');
        front = parts[0];
        back = parts.slice(1).join('|');
      } else if (line.includes('?')) {
        const parts = line.split('?');
        front = parts[0] + '?';
        back = parts.slice(1).join('?');
      } else if (line.includes('-')) {
        const parts = line.split('-');
        front = parts[0];
        back = parts.slice(1).join('-');
      }

      if (front.trim() && back.trim()) {
        onAddFlashcard({
          front: front.trim(),
          back: back.trim(),
          deckName: newDeck || 'Geral',
          level: Number(newLevel) || 1,
          nextReviewDate: new Date().toISOString(),
          box: 1,
          intervalDays: Number(newInterval) || 1
        });
        imported++;
      }
    });

    if (imported > 0) {
      alert(`${imported} flashcards importados com sucesso!`);
      setBulkText('');
      setShowBulkImport(false);
    } else {
      alert("Nenhum flashcard válido encontrado. Digite no formato: Frente | Verso");
    }
  };

  const handleGenerate10AutoFlashcards = () => {
    const autoCards: Omit<Flashcard, 'id'>[] = [
      {
        front: "Qual é o saldo energético líquido do Ciclo de Krebs por molécula de glicose?",
        back: "6 NADH, 2 FADH2, 2 ATP (ou GTP) e 4 CO2 (considerando as 2 voltas do ciclo a partir de 2 Acetil-CoA).",
        deckName: "Biologia",
        level: 3,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "Qual a diferença entre Reação Endotérmica e Exotérmica na Termoquímica?",
        back: "Endotérmica: Absorve calor (ΔH > 0, produtos com maior energia).\nExotérmica: Libera calor (ΔH < 0, produtos com menor energia).",
        deckName: "Química",
        level: 2,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "O que diz a Segunda Lei de Newton (Princípio Fundamental da Dinâmica)?",
        back: "F_resultante = m * a (A força resultante aplicada a um corpo é igual ao produto da sua massa pela aceleração adquirida).",
        deckName: "Física",
        level: 2,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "Como calcular o Volume de um Cilindro em Geometria Espacial?",
        back: "V = π * r² * h (Área da base circular vezes a altura do cilindro).",
        deckName: "Matemática",
        level: 1,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "O que é o Detalhamento na proposta de intervenção da Redação ENEM (Competência 5)?",
        back: "É a explicação ou exemplo adicional referente ao Agente, à Ação, ao Modo/Meio ou ao Efeito, garantindo maior especificidade à proposta.",
        deckName: "Redação",
        level: 5,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "O que caracterizou o Estado Novo na Era Vargas (1937-1945)?",
        back: "Ditadura varguista, outorga da Constituição de 1937 ('Polaca'), censura através do DIP e criação da CLT.",
        deckName: "Humanas",
        level: 4,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "O que é o Efeito Doppler na Ondulatória?",
        back: "Alteração aparente da frequência de uma onda percebida pelo observador devido ao movimento relativo entre a fonte emissora e o observador.",
        deckName: "Física",
        level: 4,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "Diferencie Imunização Ativa de Imunização Passiva:",
        back: "Ativa: O próprio organismo produz anticorpos e memória imunológica (ex: Vacinas).\nPassiva: O organismo recebe anticorpos prontos (ex: Soros e leite materno).",
        deckName: "Biologia",
        level: 3,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "Qual a fórmula para calcular a DENSIDADE MISTURA de duas substâncias?",
        back: "d = m_total / V_total = (m1 + m2) / (V1 + V2).",
        deckName: "Química",
        level: 2,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      },
      {
        front: "Em Filosofia, o que é o Imperativo Categórico de Immanuel Kant?",
        back: "Regra moral racional incondicional: 'Age apenas segundo uma máxima tal que possas querer ao mesmo tempo que se torne lei universal'.",
        deckName: "Humanas",
        level: 5,
        nextReviewDate: new Date().toISOString(),
        box: 1,
        intervalDays: 1
      }
    ];

    autoCards.forEach(c => onAddFlashcard(c));
    alert("10 Flashcards Automáticos para Medicina/ENEM gerados e adicionados com sucesso!");
  };

  // Create Form State
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newImageUrlFront, setNewImageUrlFront] = useState('');
  const [newImageUrlBack, setNewImageUrlBack] = useState('');
  const [newDeck, setNewDeck] = useState('Biologia');
  const [newLevel, setNewLevel] = useState<number>(1);
  const [newInterval, setNewInterval] = useState<number>(1);

  // Stats Subject Filter State
  const [statsSubjectFilter, setStatsSubjectFilter] = useState<string>('Todos');

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isFront: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const res = event.target?.result as string;
      if (isFront) setNewImageUrlFront(res);
      else setNewImageUrlBack(res);
    };
    reader.readAsDataURL(file);
  };

  // Study Mode State
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  // Check if card is due today
  const isCardDue = (c: Flashcard) => {
    const due = new Date(c.nextReviewDate);
    const today = new Date();
    return due <= today;
  };

  // Map Folder -> Decks
  const allFoldersMap = useMemo(() => {
    const map = { ...DEFAULT_FOLDERS, ...folderDecksMap };
    customFolders.forEach(f => {
      if (!map[f]) map[f] = [];
    });
    // Filter out deleted folders
    deletedFolders.forEach(df => {
      delete map[df];
    });
    return map;
  }, [customFolders, folderDecksMap, deletedFolders]);

  const getDecksForFolder = (folderName: string): string[] => {
    const folderDecks = allFoldersMap[folderName] || [];
    const extraDecks = flashcards
      .map(c => c.deckName || 'Geral')
      .filter(d => folderDecks.includes(d));
    return Array.from(new Set([...folderDecks, ...extraDecks]));
  };

  // Active study queue calculation based on selectedDeck / selectedFolder & studyMode
  const activeCardsQueue = useMemo(() => {
    let filtered = flashcards;

    if (selectedDeck) {
      filtered = filtered.filter(c => (c.deckName || 'Geral') === selectedDeck);
    } else if (selectedFolder) {
      const folderDecks = getDecksForFolder(selectedFolder);
      filtered = filtered.filter(c => folderDecks.includes(c.deckName || 'Geral'));
    } else {
      // Banco Geral de Revisão Automática do Dia (Global Daily Queue)
      filtered = flashcards;
    }

    if (studyMode === 'scheduled') {
      return filtered.filter(c => isCardDue(c));
    } else {
      // Modo Treino Infinito / Revisar De Novo: Returns ALL cards in the set!
      return filtered;
    }
  }, [flashcards, selectedDeck, selectedFolder, studyMode, allFoldersMap]);

  // Statistics Breakdown
  const totalCardsCount = flashcards.length;
  const globalDueCount = useMemo(() => flashcards.filter(isCardDue).length, [flashcards]);
  const globalNewCount = useMemo(() => flashcards.filter(c => (c.level || 1) <= 1 || c.box <= 1).length, [flashcards]);
  const reviewedTodayCount = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    return reviewLogs.filter(l => l.date === todayStr).length;
  }, [reviewLogs]);

  const decksStats = useMemo(() => {
    const deckMap = new Map<string, { total: number, due: number }>();
    flashcards.forEach(card => {
      const deck = card.deckName || 'Geral';
      if (!deckMap.has(deck)) {
        deckMap.set(deck, { total: 0, due: 0 });
      }
      const data = deckMap.get(deck)!;
      data.total++;
      if (isCardDue(card)) data.due++;
    });
    return Array.from(deckMap.entries()).map(([name, stats]) => ({ name, ...stats }));
  }, [flashcards]);

  // Quantity by Level (Nível 1 to 11+)
  const levelStats = useMemo(() => {
    const stats: Record<number, number> = {};
    for (let i = 1; i <= 11; i++) stats[i] = 0;
    flashcards.forEach(card => {
      const lvl = card.level || 1;
      stats[lvl] = (stats[lvl] || 0) + 1;
    });
    return stats;
  }, [flashcards]);

  const handleStartGlobalDailyReview = (mode: 'scheduled' | 'infinite' = 'scheduled') => {
    setSelectedDeck(null);
    setSelectedFolder(null);
    setStudyMode(mode);
    setCurrentIndex(0);
    setShowAnswer(false);
    setActiveTab('study');
  };

  const handleStartStudyDeck = (deck: string, mode: 'scheduled' | 'infinite' = 'scheduled') => {
    setSelectedDeck(deck);
    setSelectedFolder(null);
    setStudyMode(mode);
    setCurrentIndex(0);
    setShowAnswer(false);
    setActiveTab('study');
  };

  const handleStartStudyFolder = (folderName: string, mode: 'scheduled' | 'infinite' = 'scheduled') => {
    setSelectedFolder(folderName);
    setSelectedDeck(null);
    setStudyMode(mode);
    setCurrentIndex(0);
    setShowAnswer(false);
    setActiveTab('study');
  };

  const handleResetDeckProgress = (deckName: string) => {
    if (confirm(`Deseja resetar a data de revisão de todos os cards de "${deckName}" para agora?`)) {
      flashcards
        .filter(c => (c.deckName || 'Geral') === deckName)
        .forEach(card => {
          onUpdateFlashcard({
            ...card,
            nextReviewDate: new Date().toISOString()
          });
        });
      alert(`Cards do baralho "${deckName}" liberados para revisão imediata!`);
    }
  };

  const formatIntervalLabel = (val: number, unit: 'm' | 'h' | 'd') => {
    if (unit === 'm') return `${val}m`;
    if (unit === 'h') return `${val}h`;
    return `${val}d`;
  };

  // Review Feedback + Particle Explosion + 10-Level Milestone Check
  const handleReviewFeedback = (card: Flashcard, response: 'again' | 'hard' | 'good' | 'easy') => {
    let nextBox = card.box;
    let val = intervalConfig.againVal;
    let unit = intervalConfig.againUnit;
    let newLevel = card.level || 1;

    if (response === 'easy') {
      nextBox = Math.min(5, card.box + 1);
      val = intervalConfig.easyVal;
      unit = intervalConfig.easyUnit;
      newLevel += 1;
    } else if (response === 'good') {
      val = intervalConfig.goodVal;
      unit = intervalConfig.goodUnit;
      newLevel += 1;
    } else if (response === 'hard') {
      val = intervalConfig.hardVal;
      unit = intervalConfig.hardUnit;
    } else {
      nextBox = 1;
      val = intervalConfig.againVal;
      unit = intervalConfig.againUnit;
    }

    // Trigger Particle Effect on Level Up
    if (newLevel > (card.level || 1)) {
      setShowParticles(true);
      setTimeout(() => setShowParticles(false), 1000);

      // Check 10-Level Milestone Impact (10, 20, 30, 40, 50, 60...)
      if (newLevel % 10 === 0) {
        setImpactMilestone(newLevel);
      }
    }

    const nextDate = new Date();
    if (unit === 'm') {
      nextDate.setMinutes(nextDate.getMinutes() + val);
    } else if (unit === 'h') {
      nextDate.setHours(nextDate.getHours() + val);
    } else {
      nextDate.setDate(nextDate.getDate() + val);
    }

    onUpdateFlashcard({
      ...card,
      box: nextBox,
      level: newLevel,
      intervalDays: val,
      nextReviewDate: nextDate.toISOString()
    });

    saveReviewLog(response, card.deckName || 'Geral');

    setShowAnswer(false);
    if (activeCardsQueue.length <= 1) {
      setCurrentIndex(0);
    } else {
      setCurrentIndex((prev) => (prev + 1) % activeCardsQueue.length);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront || !newBack) return;

    onAddFlashcard({
      front: newFront,
      back: newBack,
      imageUrlFront: newImageUrlFront || undefined,
      imageUrlBack: newImageUrlBack || undefined,
      deckName: newDeck,
      level: Number(newLevel),
      nextReviewDate: new Date().toISOString(),
      box: 1,
      intervalDays: Number(newInterval) || 1
    });

    setNewFront('');
    setNewBack('');
    setNewImageUrlFront('');
    setNewImageUrlBack('');
    alert("Flashcard criado com sucesso!");
  };

  const currentCard = activeCardsQueue[currentIndex];

  return (
    <div className="space-y-6 text-neutral-100 relative">
      
      {/* Particle Burst & Milestone Overlay */}
      <LevelUpParticleEffect
        showParticles={showParticles}
        impactMilestone={impactMilestone}
        onCloseMilestone={() => setImpactMilestone(null)}
        cardLevel={currentCard?.level}
      />

      {/* Header with Title and Settings */}
      <div className="screen-intro flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3 h-3 text-red-500" /> REVISÃO ESPAÇADA
            </span>
            <span className="text-xs text-neutral-400 font-bold">Total: {totalCardsCount} Flashcards</span>

            {/* Link Mode Selector */}
            <div className="flex items-center bg-canvas p-1 rounded-xl border border-zinc-800 text-[10px] font-bold">
              <button
                onClick={() => setAppLinkMode('study')}
                className={`px-2 py-0.5 rounded-lg transition ${
                  appLinkMode === 'study' ? 'bg-zinc-800 text-emerald-400 font-bold' : 'text-neutral-500 hover:text-neutral-300'
                }`}
                title="Modo Leitura e Estudo sem botões de edição"
              >
                🔗 Sem Editar
              </button>
              <button
                onClick={() => setAppLinkMode('edit')}
                className={`px-2 py-0.5 rounded-lg transition ${
                  appLinkMode === 'edit' ? 'bg-red-600/20 text-red-400 border border-red-500/30 font-bold' : 'text-neutral-500 hover:text-neutral-300'
                }`}
                title="Modo Gestão Ativo com lápis para editar tudo"
              >
                ✏️ Modo Edição
              </button>
            </div>

            <button
              onClick={triggerAutoSync}
              className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-xl text-[10px] font-semibold transition flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3 text-emerald-400" /> Atualizar / Sincronizar
            </button>
          </div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2 mt-1">
            <Brain className="w-6 h-6 text-red-500" /> Revisão e retenção
          </h1>
          {syncStatusMsg && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs font-bold text-emerald-400 mt-1">
              ✓ {syncStatusMsg}
            </motion.p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowIntervalSettings(!showIntervalSettings)}
            className="px-3 py-2 bg-panel/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 active:scale-95"
            title="Configurar Tempos da Repetição Espaçada"
          >
            <Sliders className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span className="truncate">
              Tempos ({formatIntervalLabel(intervalConfig.againVal, intervalConfig.againUnit)} / {formatIntervalLabel(intervalConfig.goodVal, intervalConfig.goodUnit)})
            </span>
          </button>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-canvas p-1 rounded-xl border border-zinc-800 overflow-x-auto no-scrollbar max-w-full">
            <button 
              onClick={() => { setActiveTab('folders'); setSelectedDeck(null); setSelectedFolder(null); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                activeTab === 'folders' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Folder className="w-3.5 h-3.5" /> Pastas
            </button>
            <button 
              onClick={() => { setActiveTab('decks'); setSelectedDeck(null); setSelectedFolder(null); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                activeTab === 'decks' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Baralhos
            </button>
            <button 
              onClick={() => setActiveTab('stats')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                activeTab === 'stats' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Métricas
            </button>
            <button 
              onClick={() => setActiveTab('manage')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                activeTab === 'manage' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" /> Gerenciar
            </button>
          </div>
        </div>
      </div>

      {/* Interval Settings Modal */}
      <AnimatePresence>
        {showIntervalSettings && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-5 bg-canvas border border-zinc-800 rounded-2xl space-y-4 overflow-hidden"
          >
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-red-400" />
                <h3 className="text-sm font-semibold text-white">Configurar Tempos da Revisão Espaçada</h3>
              </div>
              <button onClick={() => setShowIntervalSettings(false)} className="text-xs text-neutral-400 hover:text-white font-bold">
                Fechar
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 bg-panel border border-red-500/30 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-red-400 uppercase block">Novamente</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="number" min="1" 
                    value={intervalConfig.againVal} 
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, againVal: Number(e.target.value) || 1 })}
                    className="w-16 px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-white font-bold"
                  />
                  <select
                    value={intervalConfig.againUnit}
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, againUnit: e.target.value as any })}
                    className="px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-neutral-200 font-bold"
                  >
                    <option value="m">min</option>
                    <option value="h">horas</option>
                    <option value="d">dias</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-panel border border-amber-500/30 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-amber-400 uppercase block">Difícil</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="number" min="1" 
                    value={intervalConfig.hardVal} 
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, hardVal: Number(e.target.value) || 1 })}
                    className="w-16 px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-white font-bold"
                  />
                  <select
                    value={intervalConfig.hardUnit}
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, hardUnit: e.target.value as any })}
                    className="px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-neutral-200 font-bold"
                  >
                    <option value="m">min</option>
                    <option value="h">horas</option>
                    <option value="d">dias</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-panel border border-blue-500/30 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-blue-400 uppercase block">Bom</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="number" min="1" 
                    value={intervalConfig.goodVal} 
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, goodVal: Number(e.target.value) || 1 })}
                    className="w-16 px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-white font-bold"
                  />
                  <select
                    value={intervalConfig.goodUnit}
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, goodUnit: e.target.value as any })}
                    className="px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-neutral-200 font-bold"
                  >
                    <option value="m">min</option>
                    <option value="h">horas</option>
                    <option value="d">dias</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-panel border border-emerald-500/30 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-emerald-400 uppercase block">Fácil</span>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="number" min="1" 
                    value={intervalConfig.easyVal} 
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, easyVal: Number(e.target.value) || 1 })}
                    className="w-16 px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-white font-bold"
                  />
                  <select
                    value={intervalConfig.easyUnit}
                    onChange={(e) => saveIntervalConfig({ ...intervalConfig, easyUnit: e.target.value as any })}
                    className="px-2 py-1 bg-canvas border border-zinc-700 rounded text-xs text-neutral-200 font-bold"
                  >
                    <option value="m">min</option>
                    <option value="h">horas</option>
                    <option value="d">dias</option>
                  </select>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        
        {/* 1. TAB PASTAS ORGANIZADAS (FOLDERS) */}
        {activeTab === 'folders' && (
          <motion.div
            key="folders-panel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* ⚡ BANCO GERAL DE REVISÃO AUTOMÁTICA DO DIA */}
            <div className="bg-gradient-to-br from-red-950/80 via-zinc-950 to-zinc-900 border-2 border-red-500/40 rounded-2xl p-6 shadow-sm relative overflow-hidden space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-red-600 text-white font-bold text-[10px] uppercase tracking-widest rounded-full flex items-center gap-1 shadow">
                      <Zap className="w-3 h-3 fill-current text-amber-300" /> ALGORITMO ANKI SM-2
                    </span>
                    <span className="text-xs font-bold text-amber-400">🔥 Fila Única Geral</span>
                  </div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2 mt-1">
                    ⚡ Banco Geral de Revisão Automática do Dia
                  </h2>
                  <p className="text-xs text-neutral-300 max-w-xl">
                    Todos os flashcards devidos hoje no sistema agrupados em uma fila do dia para revisão inteligente diária.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => handleStartGlobalDailyReview('scheduled')}
                    className="px-5 py-3.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-2xl shadow-sm shadow-red-600/30 transition flex items-center justify-center gap-2 group"
                  >
                    <Play className="w-4 h-4 fill-current group-hover:scale-110 transition-transform" />
                    Iniciar Revisão Geral ({globalDueCount} devidos hoje)
                  </button>

                  <button
                    onClick={() => handleStartGlobalDailyReview('infinite')}
                    className="px-4 py-3.5 bg-panel hover:bg-zinc-800 border border-zinc-700 text-neutral-200 hover:text-white font-bold text-xs rounded-2xl transition flex items-center justify-center gap-2"
                    title="Estudar todos os flashcards do banco geral sem limite de data"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                    Treino Livre sem Limites ({totalCardsCount})
                  </button>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 border-t border-zinc-800/80">
                <div className="p-3 bg-panel/90 border border-red-500/30 rounded-2xl">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase block">Devidos Hoje</span>
                  <span className="text-xl font-bold text-amber-400 flex items-center gap-1 mt-0.5">
                    <Clock className="w-4 h-4 text-amber-400" /> {globalDueCount}
                  </span>
                </div>

                <div className="p-3 bg-panel/90 border border-zinc-800 rounded-2xl">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase block">Total no Banco Geral</span>
                  <span className="text-xl font-bold text-white flex items-center gap-1 mt-0.5">
                    <Layers className="w-4 h-4 text-neutral-400" /> {totalCardsCount}
                  </span>
                </div>

                <div className="p-3 bg-panel/90 border border-zinc-800 rounded-2xl">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase block">Revisados Hoje</span>
                  <span className="text-xl font-bold text-emerald-400 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {reviewedTodayCount}
                  </span>
                </div>

                <div className="p-3 bg-panel/90 border border-zinc-800 rounded-2xl">
                  <span className="text-[10px] font-semibold text-neutral-400 uppercase block">Cards Novos</span>
                  <span className="text-xl font-bold text-blue-400 flex items-center gap-1 mt-0.5">
                    <Sparkles className="w-4 h-4 text-blue-400" /> {globalNewCount}
                  </span>
                </div>
              </div>
            </div>

            {/* Header com botão de criar pasta */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 p-5 rounded-2xl border border-zinc-800">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <FolderOpen className="w-5 h-5 text-red-500" /> Pastas & Baralhos por Matéria
                </h2>
                <p className="text-xs text-neutral-400 mt-1">
                  Separe seus baralhos em pastas para encontrar o que quer revisar.
                </p>
              </div>

              <button
                onClick={() => setShowNewFolderModal(true)}
                className="px-3.5 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 rounded-xl text-xs font-bold transition flex items-center gap-1.5 self-start sm:self-auto"
              >
                <FolderPlus className="w-4 h-4 text-red-400" /> Criar Nova Pasta
              </button>
            </div>

            {/* Modal de Nova Pasta */}
            {showNewFolderModal && (
              <div className="p-4 bg-canvas border border-red-500/30 rounded-2xl space-y-3">
                <span className="text-xs font-bold text-white block">Criar Nova Pasta de Flashcards</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ex: 🧠 Neurologia & Farmacologia"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    className="flex-1 bg-panel border border-zinc-700 px-3 py-2 rounded-xl text-xs text-white"
                  />
                  <button
                    onClick={handleAddCustomFolder}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl"
                  >
                    Salvar Pasta
                  </button>
                  <button
                    onClick={() => setShowNewFolderModal(false)}
                    className="px-3 py-2 bg-zinc-800 text-neutral-400 text-xs rounded-xl"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Modal de Criar Baralho na Pasta */}
            {showCreateDeckModal && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-canvas border border-zinc-800 rounded-2xl p-6 max-w-md w-full space-y-4 shadow-sm">
                  <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-red-500" /> Criar Baralho na Pasta: <span className="text-red-400">{targetFolderForNewDeck}</span>
                    </h3>
                    <button onClick={() => setShowCreateDeckModal(false)} className="text-neutral-400 hover:text-white">
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                        Nome do Novo Baralho:
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Citologia, Eletrodinâmica, Sintaxe..."
                        value={newDeckNameInput}
                        onChange={(e) => setNewDeckNameInput(e.target.value)}
                        className="w-full bg-panel border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                        Matéria / Disciplina Associada:
                      </label>
                      <select
                        value={newDeckSubjectInput}
                        onChange={(e) => setNewDeckSubjectInput(e.target.value)}
                        className="w-full bg-panel border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                      >
                        <option value="Biologia">Biologia</option>
                        <option value="Química">Química</option>
                        <option value="Física">Física</option>
                        <option value="Matemática">Matemática</option>
                        <option value="Redação">Redação</option>
                        <option value="História">História</option>
                        <option value="Geografia">Geografia</option>
                        <option value="Filosofia">Filosofia</option>
                        <option value="Sociologia">Sociologia</option>
                        <option value="Língua Portuguesa">Língua Portuguesa</option>
                        <option value="Literatura">Literatura</option>
                        <option value="Inglês">Inglês</option>
                        <option value="Geral">Geral / Erros de Simulados</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleCreateDeckInFolder}
                      className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition"
                    >
                      Criar Baralho
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateDeckModal(false)}
                      className="px-4 py-2.5 bg-panel text-neutral-400 hover:text-white text-xs font-bold rounded-xl"
                    >
                      Cancelar
                    </button>
                  </div>
                </motion.div>
              </div>
            )}

            {/* Grid de Pastas Organizadas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(allFoldersMap).map(([folderName, folderDecks]) => {
                // Find all cards in this folder
                const folderCards = flashcards.filter(c => folderDecks.includes(c.deckName || 'Geral'));
                const folderDueCount = folderCards.filter(isCardDue).length;
                const folderTotalCount = folderCards.length;

                return (
                  <div 
                    key={folderName}
                    className="bg-panel/90 border border-zinc-800 hover:border-red-600/50 transition-all rounded-2xl p-6 space-y-5 group shadow-sm"
                  >
                    <div className="flex items-start justify-between border-b border-zinc-800/80 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-red-600/10 border border-red-500/20 text-red-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Folder className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-white">{folderName}</h3>
                            {appLinkMode === 'edit' && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleRenameFolder(folderName)}
                                  className="p-1 text-neutral-500 hover:text-white transition"
                                  title="Editar Nome da Pasta"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFolder(folderName)}
                                  className="p-1 text-neutral-500 hover:text-red-400 transition"
                                  title="Excluir Pasta"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                          <p className="text-xs text-neutral-400 mt-0.5">{folderDecks.length} Baralhos • {folderTotalCount} Flashcards</p>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 bg-canvas border border-zinc-800 rounded-lg text-xs font-bold text-neutral-300">
                        {folderDueCount} devidos
                      </span>
                    </div>

                    {/* Baralhos contidos nesta Pasta + Botão de Criar Baralho */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block">Baralhos da Pasta:</span>
                        <button
                          type="button"
                          onClick={() => {
                            setTargetFolderForNewDeck(folderName);
                            setShowCreateDeckModal(true);
                          }}
                          className="px-2.5 py-1 bg-red-600/10 hover:bg-red-600/20 border border-red-500/30 rounded-lg text-[10px] font-bold text-red-400 flex items-center gap-1 transition"
                        >
                          <Plus className="w-3 h-3" /> Criar Baralho
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {folderDecks.length === 0 ? (
                          <span className="text-xs text-neutral-500 italic">Nenhum baralho criado nesta pasta ainda.</span>
                        ) : (
                          folderDecks.map(deck => {
                            const deckCards = flashcards.filter(c => (c.deckName || 'Geral') === deck);
                            const deckDue = deckCards.filter(isCardDue).length;
                            return (
                              <button
                                key={deck}
                                onClick={() => handleStartStudyDeck(deck, 'scheduled')}
                                className="px-3 py-1.5 bg-canvas border border-zinc-800 hover:border-red-500/50 rounded-xl text-xs font-bold text-neutral-200 hover:text-white flex items-center gap-2 transition"
                              >
                                <span>{deck}</span>
                                <span className="text-[10px] font-mono px-1.5 py-0.2 bg-panel rounded text-red-400">
                                  {deckDue}/{deckCards.length}
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Botões de Ação para a Pasta Toda */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        onClick={() => handleStartStudyFolder(folderName, 'scheduled')}
                        className="py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition flex items-center justify-center gap-2"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Estudar Devidos ({folderDueCount})
                      </button>

                      <button
                        onClick={() => handleStartStudyFolder(folderName, 'infinite')}
                        className="py-2.5 bg-canvas hover:bg-zinc-800 border border-red-500/40 text-red-400 hover:text-red-300 text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5"
                        title="Revisar toda a pasta novamente sem limite de data"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Revisar De Novo ({folderTotalCount})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* 2. TAB BARALHOS INDIVIDUAIS (DECKS) */}
        {activeTab === 'decks' && (
          <motion.div 
            key="decks-panel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            {/* SUMMARY STRIP */}
            <div className="bg-panel/80 border border-zinc-800 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-red-500" />
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-neutral-400 block leading-none">Total Cards</span>
                    <span className="text-base font-bold text-white">{totalCardsCount}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-l border-zinc-800 pl-4">
                  <Layers className="w-4 h-4 text-emerald-500" />
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-neutral-400 block leading-none">Baralhos</span>
                    <span className="text-base font-bold text-white">{decksStats.length}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-l border-zinc-800 pl-4">
                  <Clock className="w-4 h-4 text-amber-500" />
                  <div>
                    <span className="text-[10px] font-semibold uppercase text-neutral-400 block leading-none">Devidos Hoje</span>
                    <span className="text-base font-bold text-amber-400">{decksStats.reduce((acc, d) => acc + d.due, 0)}</span>
                  </div>
                </div>
              </div>

              {/* Levels Strip */}
              <div className="flex flex-wrap items-center gap-1 bg-canvas p-2 rounded-xl border border-zinc-800/80">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase mr-1 flex items-center gap-1">
                  <BarChart3 className="w-3 h-3 text-red-500" /> Níveis:
                </span>
                {Array.from({ length: 11 }, (_, i) => i + 1).map(lvl => {
                  const count = levelStats[lvl] || 0;
                  return (
                    <span 
                      key={lvl}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        count > 0 
                          ? 'bg-panel border-red-500/30 text-red-400' 
                          : 'bg-canvas border-zinc-850 text-neutral-600'
                      }`}
                      title={`Nível ${lvl}: ${count} flashcards`}
                    >
                      N{lvl}: {count}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* GRID DE BARALHOS */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-red-500" /> Baralhos por Matéria
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {decksStats.length === 0 ? (
                  <div className="col-span-full p-8 text-center text-neutral-500 border-2 border-dashed border-zinc-800 rounded-2xl">
                    Nenhum baralho criado ainda.
                  </div>
                ) : (
                  decksStats.map(deck => (
                    <div key={deck.name} className="p-5 bg-panel border border-zinc-800 hover:border-zinc-700 transition-all rounded-2xl flex flex-col justify-between gap-4 group">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-red-600/10 border border-red-500/20 text-red-500 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
                            <Layers className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-white">{deck.name}</h3>
                            <p className="text-xs text-neutral-400">{deck.total} cards cadastrados</p>
                          </div>
                        </div>
                        <span className="text-xs font-bold px-2 py-1 bg-canvas border border-zinc-800 rounded-lg text-neutral-400">
                          {deck.due} devidos
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => handleStartStudyDeck(deck.name, 'scheduled')}
                          className="py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" /> Devidos ({deck.due})
                        </button>

                        <button 
                          onClick={() => handleStartStudyDeck(deck.name, 'infinite')}
                          className="py-2.5 bg-canvas hover:bg-zinc-800 border border-zinc-700 text-neutral-300 hover:text-white text-xs font-semibold rounded-xl transition flex items-center justify-center gap-1.5"
                          title="Revisar todos os cards deste baralho de novo sem restrição de data"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-red-400" /> Revisar De Novo
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* 3. TAB ESTUDO (STUDY VIEW) */}
        {activeTab === 'study' && (
          <motion.div 
            key="study-panel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex flex-col items-center justify-center max-w-2xl mx-auto py-2 space-y-6"
          >
            {activeCardsQueue.length > 0 && currentCard ? (
              <div className="w-full space-y-5">
                {/* Header info */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-zinc-800 pb-3 gap-3">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-red-600 text-white font-semibold text-xs rounded-xl border border-red-500 shadow">
                      {selectedDeck || selectedFolder || 'Sessão Ativa'}
                    </span>
                    <span className="text-xs text-neutral-400 font-bold bg-panel border border-zinc-800 px-2.5 py-1 rounded-lg flex items-center gap-1">
                      <Crown className="w-3 h-3 text-yellow-400" /> Nível {currentCard.level || 1}
                    </span>
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 bg-red-950/80 text-red-400 border border-red-800 rounded">
                      {studyMode === 'infinite' ? 'Modo Infinito (Revisar De Novo)' : 'Modo Agendado (Anki)'}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">
                    Card {currentIndex + 1} de {activeCardsQueue.length}
                  </span>
                </div>

                {/* CARD BOX */}
                <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 md:p-8 space-y-6 shadow-sm min-h-[320px] flex flex-col justify-between relative overflow-hidden">
                  
                  {/* FRENTE */}
                  <div className="space-y-3">
                    <div className="text-[10px] font-semibold text-red-400 uppercase tracking-widest flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-red-500" /> PERGUNTA (FRENTE)
                    </div>
                    <p className="text-base md:text-lg font-bold text-white leading-relaxed">
                      {currentCard.front}
                    </p>
                    {currentCard.imageUrlFront && (
                      <div className="mt-2 overflow-hidden rounded-2xl border border-zinc-800 bg-panel/80 p-2 max-h-64 flex items-center justify-center">
                        <img src={currentCard.imageUrlFront} alt="Imagem da Frente" className="max-h-60 object-contain rounded-xl" />
                      </div>
                    )}
                  </div>

                  {/* VERSO */}
                  {showAnswer ? (
                    <motion.div 
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="pt-6 border-t border-zinc-800/80 space-y-3"
                    >
                      <div className="text-[10px] font-semibold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> RESPOSTA / GABARITO (VERSO)
                      </div>
                      <div className="p-4 rounded-2xl bg-panel border border-zinc-800 text-sm md:text-base text-neutral-200 leading-relaxed font-serif whitespace-pre-wrap">
                        {currentCard.back}
                      </div>
                      {currentCard.imageUrlBack && (
                        <div className="mt-2 overflow-hidden rounded-2xl border border-zinc-800 bg-panel/80 p-2 max-h-64 flex items-center justify-center">
                          <img src={currentCard.imageUrlBack} alt="Imagem do Verso" className="max-h-60 object-contain rounded-xl" />
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-panel/50 border border-dashed border-zinc-800 text-center text-xs text-neutral-500">
                      Clique no botão abaixo para revelar o verso com a resposta.
                    </div>
                  )}
                </div>

                {/* RESPONSE BUTTONS BAR */}
                <div className="pt-2">
                  {!showAnswer ? (
                    <button 
                      onClick={() => setShowAnswer(true)}
                      className="w-full py-4 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-2xl transition shadow-lg shadow-red-600/20 tracking-wider uppercase flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" /> Mostrar Resposta
                    </button>
                  ) : (
                    <div className="grid grid-cols-4 gap-2.5 w-full">
                      <button 
                        onClick={() => handleReviewFeedback(currentCard, 'again')}
                        className="py-3 px-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-bold text-xs rounded-xl transition flex flex-col items-center justify-center gap-1"
                      >
                        <span className="uppercase tracking-wider">Novamente</span>
                        <span className="text-[10px] text-neutral-400 font-mono font-normal">+{formatIntervalLabel(intervalConfig.againVal, intervalConfig.againUnit)}</span>
                      </button>

                      <button 
                        onClick={() => handleReviewFeedback(currentCard, 'hard')}
                        className="py-3 px-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold text-xs rounded-xl transition flex flex-col items-center justify-center gap-1"
                      >
                        <span className="uppercase tracking-wider">Difícil</span>
                        <span className="text-[10px] text-neutral-400 font-mono font-normal">+{formatIntervalLabel(intervalConfig.hardVal, intervalConfig.hardUnit)}</span>
                      </button>

                      <button 
                        onClick={() => handleReviewFeedback(currentCard, 'good')}
                        className="py-3 px-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 font-bold text-xs rounded-xl transition flex flex-col items-center justify-center gap-1"
                      >
                        <span className="uppercase tracking-wider">Bom (+Nível)</span>
                        <span className="text-[10px] text-neutral-400 font-mono font-normal">+{formatIntervalLabel(intervalConfig.goodVal, intervalConfig.goodUnit)}</span>
                      </button>

                      <button 
                        onClick={() => handleReviewFeedback(currentCard, 'easy')}
                        className="py-3 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold text-xs rounded-xl transition flex flex-col items-center justify-center gap-1"
                      >
                        <span className="uppercase tracking-wider">Fácil (+Nível)</span>
                        <span className="text-[10px] text-neutral-400 font-mono font-normal">+{formatIntervalLabel(intervalConfig.easyVal, intervalConfig.easyUnit)}</span>
                      </button>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              <div className="py-16 text-center space-y-6 bg-canvas border border-zinc-800 rounded-2xl p-8 max-w-md w-full shadow-sm">
                <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-8 h-8 text-emerald-500 animate-bounce" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Sessão Concluída!</h3>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    Você concluiu todos os cards da fila para <strong className="text-white">{selectedDeck || selectedFolder}</strong>.
                  </p>
                </div>

                {/* Opções de Revisar De Novo Imensas */}
                <div className="space-y-3 pt-2">
                  <button
                    onClick={() => {
                      setStudyMode('infinite');
                      setCurrentIndex(0);
                      setShowAnswer(false);
                    }}
                    className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white font-semibold rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Revisar Este Baralho De Novo Agora
                  </button>

                  {selectedDeck && (
                    <button
                      onClick={() => handleResetDeckProgress(selectedDeck)}
                      className="w-full py-2.5 bg-panel hover:bg-zinc-800 border border-zinc-700 text-neutral-300 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                      Resetar Datas e Recomeçar
                    </button>
                  )}

                  <button
                    onClick={() => { setActiveTab('folders'); setSelectedDeck(null); setSelectedFolder(null); }}
                    className="w-full py-2.5 bg-panel hover:bg-zinc-800 text-neutral-400 hover:text-white rounded-xl text-xs font-bold transition"
                  >
                    Voltar às Pastas & Baralhos
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* 4. TAB DESEMPENHO (STATS) */}
        {activeTab === 'stats' && (
          <motion.div 
            key="stats-panel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {(() => {
              const todayStr = new Date().toISOString().split('T')[0];
              const todayLogs = reviewLogs.filter(l => l.date === todayStr);
              const todayCount = todayLogs.length;
              const todayGood = todayLogs.filter(l => l.outcome === 'good' || l.outcome === 'easy').length;
              const todayAccuracy = todayCount > 0 ? Math.round((todayGood / todayCount) * 100) : 0;

              const againCount = reviewLogs.filter(l => l.outcome === 'again').length;
              const hardCount = reviewLogs.filter(l => l.outcome === 'hard').length;
              const goodCount = reviewLogs.filter(l => l.outcome === 'good').length;
              const easyCount = reviewLogs.filter(l => l.outcome === 'easy').length;

              const outcomeChartData = [
                { name: 'Novamente', count: againCount, color: '#ef4444' },
                { name: 'Difícil', count: hardCount, color: '#f59e0b' },
                { name: 'Bom', count: goodCount, color: '#3b82f6' },
                { name: 'Fácil', count: easyCount, color: '#10b981' },
              ];

              const last7DaysData = Array.from({ length: 7 }, (_, i) => {
                const d = new Date();
                d.setDate(d.getDate() - (6 - i));
                const dateStr = d.toISOString().split('T')[0];
                const dayName = d.toLocaleDateString('pt-BR', { weekday: 'short' });
                const count = reviewLogs.filter(l => l.date === dateStr).length;
                return { dateStr, dayName, count };
              });

              return (
                <div className="space-y-6">
                  {/* METRIC CARDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-panel border border-zinc-800 p-5 rounded-2xl flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-neutral-400">Cards Feitos Hoje</span>
                        <div className="text-3xl font-bold text-white mt-1">{todayCount}</div>
                        <span className="text-[10px] text-emerald-400 font-bold">Revisados Hoje</span>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-panel border border-zinc-800 p-5 rounded-2xl flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-neutral-400">Taxa de Acertos Hoje</span>
                        <div className="text-3xl font-bold text-white mt-1">{todayAccuracy}%</div>
                        <span className="text-[10px] text-blue-400 font-bold">Bom & Fácil</span>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                        <Award className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-panel border border-zinc-800 p-5 rounded-2xl flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-neutral-400">Total de Revisões</span>
                        <div className="text-3xl font-bold text-white mt-1">{reviewLogs.length}</div>
                        <span className="text-[10px] text-neutral-400 font-bold">Histórico Acumulado</span>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                        <Brain className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-panel border border-zinc-800 p-5 rounded-2xl flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-neutral-400">Erros (Novamente)</span>
                        <div className="text-3xl font-bold text-red-400 mt-1">{againCount}</div>
                        <span className="text-[10px] text-red-400 font-bold">Para Repetição</span>
                      </div>
                      <div className="w-12 h-12 rounded-2xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400">
                        <RotateCcw className="w-6 h-6" />
                      </div>
                    </div>
                  </div>

                  {/* CHARTS GRID */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-red-500" /> Distribuição das Respostas (Acertos x Erros)
                        </h3>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsBarChart data={outcomeChartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                            <XAxis dataKey="name" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                            <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }}
                              labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                            />
                            <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                              {outcomeChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Bar>
                          </RechartsBarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-emerald-500" /> Atividade dos Últimos 7 Dias
                        </h3>
                      </div>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsBarChart data={last7DaysData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                            <XAxis dataKey="dayName" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                            <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }}
                              labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                            />
                            <Bar dataKey="count" fill="#ef4444" radius={[8, 8, 0, 0]} />
                          </RechartsBarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </motion.div>
        )}

        {/* 5. TAB GERENCIAR & CRIAR */}
        {activeTab === 'manage' && (
          <motion.div 
            key="manage-panel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* FORMULARIO DE CRIAÇÃO */}
            <div className="lg:col-span-1 bg-panel border border-zinc-800 rounded-2xl p-6 h-fit space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-red-500" /> Criar Flashcard
                </h3>
                <button
                  type="button"
                  onClick={() => setShowBulkImport(!showBulkImport)}
                  className="px-2.5 py-1 bg-red-600/20 text-red-400 hover:bg-red-600/30 border border-red-500/30 rounded-lg text-[10px] font-bold transition flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Em Lote
                </button>
              </div>

              <button
                type="button"
                onClick={handleGenerate10AutoFlashcards}
                className="w-full py-2.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4 fill-current" />
                Gerar 10 Flashcards Automáticos (Medicina/ENEM)
              </button>

              {/* MODAL DE IMPORTAÇÃO EM LOTE */}
              {showBulkImport && (
                <div className="p-4 bg-canvas border border-red-500/30 rounded-2xl space-y-3">
                  <span className="text-xs font-bold text-white block">Cola em lote (Formato: Frente | Verso)</span>
                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder="Mitocôndria | Organela da respiração celular&#10;Ondulatória | v = lambda * f"
                    className="w-full p-2.5 bg-panel border border-zinc-700 rounded-xl text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    className="w-full py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl"
                  >
                    Importar Flashcards
                  </button>
                </div>
              )}

              <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
                <div>
                  <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                    Baralho / Matéria:
                  </label>
                  <div className="space-y-2">
                    <select
                      value={newDeck}
                      onChange={(e) => setNewDeck(e.target.value)}
                      className="w-full p-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white font-bold"
                    >
                      <option value="Biologia">Biologia</option>
                      <option value="Química">Química</option>
                      <option value="Física">Física</option>
                      <option value="Matemática">Matemática</option>
                      <option value="Redação">Redação</option>
                      <option value="Humanas">Humanas (História / Geografia / Filosofia)</option>
                      <option value="Língua Portuguesa">Língua Portuguesa</option>
                      <option value="Literatura">Literatura</option>
                      <option value="Inglês">Inglês</option>
                      <option value="Geral">Geral / Erros de Simulados</option>
                      {decksStats.map(d => {
                        if (['Biologia', 'Química', 'Física', 'Matemática', 'Redação', 'Humanas', 'Língua Portuguesa', 'Literatura', 'Inglês', 'Geral'].includes(d.name)) return null;
                        return <option key={d.name} value={d.name}>{d.name}</option>;
                      })}
                    </select>
                    <input
                      type="text"
                      value={newDeck}
                      onChange={(e) => setNewDeck(e.target.value)}
                      placeholder="Ou digite o nome de um novo baralho personalizado..."
                      className="w-full p-2 bg-canvas/80 border border-zinc-800/80 rounded-xl text-xs text-neutral-300 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                    Frente (Pergunta):
                  </label>
                  <textarea
                    rows={3}
                    value={newFront}
                    onChange={(e) => setNewFront(e.target.value)}
                    placeholder="Digite a pergunta ou conceito..."
                    className="w-full p-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                    Verso (Resposta / Explicação):
                  </label>
                  <textarea
                    rows={3}
                    value={newBack}
                    onChange={(e) => setNewBack(e.target.value)}
                    placeholder="Digite o gabarito explicativo..."
                    className="w-full p-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                      Nível Inicial:
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={newLevel}
                      onChange={(e) => setNewLevel(Number(e.target.value))}
                      className="w-full p-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                      Intervalo (Dias):
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={newInterval}
                      onChange={(e) => setNewInterval(Number(e.target.value))}
                      className="w-full p-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white font-bold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-red-600/20"
                >
                  Salvar Flashcard
                </button>
              </form>
            </div>

            {/* LISTA DE FLASHCARDS EXISTENTES */}
            <div className="lg:col-span-2 bg-panel border border-zinc-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-zinc-800 pb-3 gap-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <List className="w-5 h-5 text-red-500" /> Todos os Flashcards ({flashcards.length})
                </h3>

                <div className="flex items-center gap-2">
                  <select
                    value={filterDeckManage}
                    onChange={(e) => setFilterDeckManage(e.target.value)}
                    className="bg-canvas border border-zinc-800 text-white font-bold text-xs px-2.5 py-1.5 rounded-xl"
                  >
                    <option value="Todos">Todos os Baralhos</option>
                    {decksStats.map(d => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {flashcards
                  .filter(c => filterDeckManage === 'Todos' || (c.deckName || 'Geral') === filterDeckManage)
                  .map(card => (
                    <div key={card.id} className="p-4 bg-canvas border border-zinc-800 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group hover:border-zinc-700 transition">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-red-600/20 border border-red-500/30 text-red-400 font-semibold text-[10px] rounded">
                            {card.deckName || 'Geral'}
                          </span>
                          <span className="text-[10px] font-bold text-neutral-400 bg-panel px-2 py-0.5 rounded">
                            Nível {card.level || 1}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-white">{card.front}</p>
                        <p className="text-xs text-neutral-400 line-clamp-2">{card.back}</p>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <button
                          onClick={() => setEditingCard({ ...card })}
                          className="p-2 bg-panel hover:bg-zinc-800 text-neutral-300 hover:text-white border border-zinc-700 rounded-xl transition"
                          title="Editar Flashcard"
                        >
                          <Edit2 className="w-4 h-4 text-amber-400" />
                        </button>
                        <button
                          onClick={() => onDeleteFlashcard(card.id)}
                          className="p-2 bg-red-950/60 hover:bg-red-900/80 text-red-400 hover:text-white border border-red-800/50 rounded-xl transition"
                          title="Excluir Flashcard"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* MODAL DE EDIÇÃO DE FLASHCARD */}
      <AnimatePresence>
        {editingCard && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-canvas border border-amber-500/30 rounded-2xl p-6 md:p-8 max-w-lg w-full space-y-5 shadow-sm relative"
            >
              <button 
                onClick={() => setEditingCard(null)}
                className="absolute top-6 right-6 text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-amber-400" />
                <h3 className="text-xl font-bold text-white">Editar Flashcard</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                    Baralho / Matéria:
                  </label>
                  <input
                    type="text"
                    value={editingCard.deckName || ''}
                    onChange={(e) => setEditingCard({ ...editingCard, deckName: e.target.value })}
                    className="w-full p-2.5 bg-panel border border-zinc-800 rounded-xl text-xs text-white font-bold"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                    Frente (Pergunta):
                  </label>
                  <textarea
                    rows={3}
                    value={editingCard.front}
                    onChange={(e) => setEditingCard({ ...editingCard, front: e.target.value })}
                    className="w-full p-2.5 bg-panel border border-zinc-800 rounded-xl text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                    Verso (Resposta / Explicação):
                  </label>
                  <textarea
                    rows={3}
                    value={editingCard.back}
                    onChange={(e) => setEditingCard({ ...editingCard, back: e.target.value })}
                    className="w-full p-2.5 bg-panel border border-zinc-800 rounded-xl text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                      Nível:
                    </label>
                    <input
                      type="number"
                      value={editingCard.level || 1}
                      onChange={(e) => setEditingCard({ ...editingCard, level: Number(e.target.value) })}
                      className="w-full p-2.5 bg-panel border border-zinc-800 rounded-xl text-xs text-white font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold uppercase text-neutral-400 block mb-1">
                      Intervalo (Dias):
                    </label>
                    <input
                      type="number"
                      value={editingCard.intervalDays || 1}
                      onChange={(e) => setEditingCard({ ...editingCard, intervalDays: Number(e.target.value) })}
                      className="w-full p-2.5 bg-panel border border-zinc-800 rounded-xl text-xs text-white font-bold"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setEditingCard(null)}
                    className="flex-1 py-3 bg-zinc-800 text-neutral-300 font-bold text-xs rounded-xl"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => {
                      if (editingCard) {
                        onUpdateFlashcard(editingCard);
                        setEditingCard(null);
                        triggerAutoSync();
                      }
                    }}
                    className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-amber-500/20"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
