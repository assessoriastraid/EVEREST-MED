import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, CheckCircle2, Lock, Plus, Sparkles, Flame, Trophy, Trash2, Edit2, Zap, Coffee, Pizza, Utensils, Tv, Moon } from 'lucide-react';
import { UchihaCrest } from './UchihaCrest';
import { playLevelUpSound, playImpactMilestoneSound } from '../utils/audioSynth';

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  requiredLevel: number;
  category: 'Comida & Doce' | 'Lazer & Game' | 'Relaxamento' | 'Liberdade';
  icon: string;
  isClaimed: boolean;
  claimedAt?: string;
}

const DEFAULT_REWARDS: RewardItem[] = [
  // ANTES DO NÍVEL 90: Lazer, Séries, Cinema, Dormir, Doritos Pequeno, 1 TRIO, Relaxamento
  {
    id: 'r1',
    title: '🚿 BANHO QUENTE ATÉ 30MIN',
    description: 'Banho relaxante com água bem quente sem pressa.',
    requiredLevel: 1,
    category: 'Relaxamento',
    icon: '🚿',
    isClaimed: false
  },
  {
    id: 'r2',
    title: '📺 1 HORA DE SÉRIE',
    description: 'Assistir episódios da sua série favorita sem peso na consciência.',
    requiredLevel: 5,
    category: 'Lazer & Game',
    icon: '📺',
    isClaimed: false
  },
  {
    id: 'r3',
    title: '🍿 DORITOS PEQUENO (80G)',
    description: 'Pacote pequeno de Doritos crocante com refrigerante ou bebida gelada.',
    requiredLevel: 10,
    category: 'Comida & Doce',
    icon: '🍿',
    isClaimed: false
  },
  {
    id: 'r4',
    title: '🎮 1 HORA DE GAME',
    description: 'Jogar no PC ou console livremente para desopilar.',
    requiredLevel: 15,
    category: 'Lazer & Game',
    icon: '🎮',
    isClaimed: false
  },
  {
    id: 'r5',
    title: '😴 DORMIR + 5 HORAS',
    description: 'Dormir até mais tarde ou tirar uma soneca renovadora sem culpa.',
    requiredLevel: 20,
    category: 'Relaxamento',
    icon: '😴',
    isClaimed: false
  },
  {
    id: 'r6',
    title: '📺 1 HORA DE SÉRIE',
    description: 'Assistir ao lançamento da sua série favorita.',
    requiredLevel: 30,
    category: 'Lazer & Game',
    icon: '📺',
    isClaimed: false
  },
  {
    id: 'r7',
    title: '🍔 1 TRIO (BURGER + FRITAS + BEBIDA)',
    description: 'Combo completo fast food (lanche + batata + refri) liberado antes do Nível 90.',
    requiredLevel: 35,
    category: 'Comida & Doce',
    icon: '🍔',
    isClaimed: false
  },
  {
    id: 'r8',
    title: '🎬 CINEMA (INGRESSO + PIPOCA)',
    description: 'Sessão no cinema no fim de semana para ver o filme do momento.',
    requiredLevel: 45,
    category: 'Lazer & Game',
    icon: '🎬',
    isClaimed: false
  },
  {
    id: 'r9',
    title: '📺 1 HORA DE SÉRIE / FILME',
    description: 'Maratonar 1h sem preocupação com o edital.',
    requiredLevel: 60,
    category: 'Lazer & Game',
    icon: '📺',
    isClaimed: false
  },
  {
    id: 'r10',
    title: '🏞️ PASSEIO NO PARQUE OU PRAIA',
    description: 'Tarde inteira de descanso ao ar livre para renovar as energias.',
    requiredLevel: 75,
    category: 'Liberdade',
    icon: '🏞️',
    isClaimed: false
  },

  // APÓS O NÍVEL 90: Doces, Guloseimas e Sobremesas Pesadas Liberadas!
  {
    id: 'r11',
    title: '🍬 1 FINI (LIBERADO PÓS-NÍVEL 90)',
    description: 'Pacote de guloseimas Fini liberado após alcançar o Nível 90.',
    requiredLevel: 90,
    category: 'Comida & Doce',
    icon: '🍬',
    isClaimed: false
  },
  {
    id: 'r12',
    title: '🍫 1 KIT KAT (LIBERADO PÓS-NÍVEL 90)',
    description: 'Chocolate Kit Kat liberado para comemorar o marco de 90+ níveis.',
    requiredLevel: 95,
    category: 'Comida & Doce',
    icon: '🍫',
    isClaimed: false
  },
  {
    id: 'r13',
    title: '🍦 SORVETE DE ATÉ 300ML',
    description: 'Pote ou casquinha dupla do seu sorvete preferido.',
    requiredLevel: 100,
    category: 'Comida & Doce',
    icon: '🍦',
    isClaimed: false
  },
  {
    id: 'r14',
    title: '🍕 1 PIZZA INTEIRA',
    description: 'Pizza grande inteira do sabor favorito no fim de semana.',
    requiredLevel: 120,
    category: 'Comida & Doce',
    icon: '🍕',
    isClaimed: false
  },
  {
    id: 'r15',
    title: '🍧 1 AÇAÍ COM LEITE NINHO & NUTELLA',
    description: 'Açaí caprichado de 500ml com acompanhamentos liberados.',
    requiredLevel: 140,
    category: 'Comida & Doce',
    icon: '🍧',
    isClaimed: false
  },
  {
    id: 'r16',
    title: '🍰 1 SOBREMESA ESPECIAL DA CONFEITARIA',
    description: 'Torta, petit gâteau ou fatia de bolo gourmet.',
    requiredLevel: 155,
    category: 'Comida & Doce',
    icon: '🍰',
    isClaimed: false
  },
  {
    id: 'r17',
    title: '🍣 JANTAR DE RODÍZIO (JAPONÊS OU ITALIANO)',
    description: 'Jantar especial com rodízio completo para celebrar os estudos.',
    requiredLevel: 170,
    category: 'Liberdade',
    icon: '🍣',
    isClaimed: false
  },
  {
    id: 'r18',
    title: '😴 1 DIA OFF (REST DAY TOTAL)',
    description: '24 horas de descanso absoluto sem pegar nos livros.',
    requiredLevel: 185,
    category: 'Liberdade',
    icon: '😴',
    isClaimed: false
  },
  {
    id: 'r19',
    title: '👑 RECOMPENSA SUPREMA DA APROVAÇÃO',
    description: 'Prêmio principal da sua escolha por atingir o topo da constância.',
    requiredLevel: 200,
    category: 'Liberdade',
    icon: '👑',
    isClaimed: false
  }
];

interface RewardsViewProps {
  currentLevel: number;
}

export function RewardsView({ currentLevel }: RewardsViewProps) {
  const [rewards, setRewards] = useState<RewardItem[]>(() => {
    try {
      const saved = localStorage.getItem('everest_rewards_v5');
      return saved ? JSON.parse(saved) : DEFAULT_REWARDS;
    } catch (e) {
      return DEFAULT_REWARDS;
    }
  });

  const [activeFilter, setActiveFilter] = useState<'all' | 'available' | 'claimed'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingReward, setEditingReward] = useState<RewardItem | null>(null);

  // Form State (used for both Add and Edit)
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formLevelReq, setFormLevelReq] = useState(1);
  const [formCategory, setFormCategory] = useState<RewardItem['category']>('Comida & Doce');
  const [formIcon, setFormIcon] = useState('🎁');

  const saveRewardsToStorage = (updated: RewardItem[]) => {
    setRewards(updated);
    try {
      localStorage.setItem('everest_rewards_v5', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const handleClaimReward = (id: string) => {
    playImpactMilestoneSound();
    const updated = rewards.map((r) => {
      if (r.id === id) {
        return {
          ...r,
          isClaimed: true,
          claimedAt: new Date().toLocaleDateString('pt-BR')
        };
      }
      return r;
    });
    saveRewardsToStorage(updated);
  };

  const handleDeleteReward = (id: string) => {
    if (confirm('Deseja excluir esta recompensa?')) {
      const updated = rewards.filter((r) => r.id !== id);
      saveRewardsToStorage(updated);
    }
  };

  const handleOpenAddModal = () => {
    setEditingReward(null);
    setFormTitle('');
    setFormDesc('');
    setFormLevelReq(1);
    setFormCategory('Comida & Doce');
    setFormIcon('🎁');
    setShowAddModal(true);
  };

  const handleOpenEditModal = (reward: RewardItem) => {
    setEditingReward(reward);
    setFormTitle(reward.title);
    setFormDesc(reward.description);
    setFormLevelReq(reward.requiredLevel);
    setFormCategory(reward.category);
    setFormIcon(reward.icon);
    setShowAddModal(true);
  };

  const handleSaveRewardForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingReward) {
      // Edit mode
      const updated = rewards.map((r) => {
        if (r.id === editingReward.id) {
          return {
            ...r,
            title: formTitle.trim(),
            description: formDesc.trim() || 'Sem descrição.',
            requiredLevel: Number(formLevelReq) || 1,
            category: formCategory,
            icon: formIcon || '🎁'
          };
        }
        return r;
      });
      saveRewardsToStorage(updated);
    } else {
      // Create mode
      const newItem: RewardItem = {
        id: String(Date.now()),
        title: formTitle.trim(),
        description: formDesc.trim() || 'Recompensa personalizada.',
        requiredLevel: Number(formLevelReq) || 1,
        category: formCategory,
        icon: formIcon || '🎁',
        isClaimed: false
      };
      saveRewardsToStorage([newItem, ...rewards]);
    }

    setShowAddModal(false);
    setEditingReward(null);
  };

  const filteredRewards = rewards.filter((r) => {
    if (activeFilter === 'available') return !r.isClaimed && currentLevel >= r.requiredLevel;
    if (activeFilter === 'claimed') return r.isClaimed;
    return true;
  });

  const availableCount = rewards.filter(r => !r.isClaimed && currentLevel >= r.requiredLevel).length;
  const claimedCount = rewards.filter(r => r.isClaimed).length;

  return (
    <div className="space-y-6 text-neutral-100">
      
      {/* Header Banner */}
      <div className="screen-intro relative overflow-hidden bg-gradient-to-r from-zinc-950 via-[#18080a] to-zinc-950 border border-red-900/50 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(220,38,38,0.2)]">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-panel border-2 border-red-600 flex items-center justify-center p-2 shadow-sm">
              <Gift className="w-9 h-9 text-red-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-0.5 rounded-full bg-red-600/30 border border-red-500/50 text-red-400 text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
                  <Flame className="w-3 h-3 text-red-500" /> RECOMPENSAS DE ALTA PERFORMANCE
                </span>
                <span className="text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-lg">
                  Nível Atual: {currentLevel} ⚡
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Metas e conquistas
              </h1>
              <p className="text-xs sm:text-sm text-neutral-300 mt-1">
                Desbloqueie banho quente, séries, cinema e descanso nos níveis iniciais. Doces e refeições pesadas apenas após o Nível 90!
              </p>
            </div>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="px-5 py-3 bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-red-600/30 transition flex items-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" /> Criar Recompensa
          </button>
        </div>
      </div>

      {/* Filter Tabs & Quick Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-canvas/80 p-2.5 sm:p-3 rounded-2xl border border-zinc-800">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveFilter('all')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap active:scale-95 ${
              activeFilter === 'all' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Todas ({rewards.length})
          </button>
          <button
            onClick={() => setActiveFilter('available')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
              activeFilter === 'available' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-amber-400" /> Prontas ({availableCount})
          </button>
          <button
            onClick={() => setActiveFilter('claimed')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
              activeFilter === 'claimed' ? 'bg-red-600 text-white shadow-sm' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Resgatadas ({claimedCount})
          </button>
        </div>

        <div className="text-xs font-semibold text-neutral-400 px-3">
          Resgates Efetuados: <strong className="text-emerald-400">{claimedCount} de {rewards.length}</strong>
        </div>
      </div>

      {/* Modal Criar / Editar Recompensa */}
      {showAddModal && (
        <motion.form
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSaveRewardForm}
          className="p-6 bg-canvas border border-red-600/50 rounded-2xl space-y-4 shadow-sm"
        >
          <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-red-500" /> {editingReward ? 'Editar Recompensa' : 'Adicionar Nova Recompensa'}
            </h3>
            <button
              type="button"
              onClick={() => { setShowAddModal(false); setEditingReward(null); }}
              className="text-xs text-neutral-400 hover:text-white font-bold"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-neutral-300 block mb-1">Título da Recompensa</label>
              <input
                type="text"
                placeholder="Ex: 🍔 1 Trio Mc'Donalds ou 📺 1h de Série"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                required
                className="w-full bg-panel border border-zinc-700 px-3 py-2.5 rounded-xl text-xs text-white focus:border-red-500 outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-300 block mb-1">Emoji / Ícone</label>
              <input
                type="text"
                placeholder="Ex: 🍔 ou 🍫 ou 📺"
                value={formIcon}
                onChange={(e) => setFormIcon(e.target.value)}
                className="w-full bg-panel border border-zinc-700 px-3 py-2.5 rounded-xl text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-300 block mb-1">Nível Necessário p/ Desbloquear</label>
              <input
                type="number"
                min="1"
                value={formLevelReq}
                onChange={(e) => setFormLevelReq(Number(e.target.value) || 1)}
                className="w-full bg-panel border border-zinc-700 px-3 py-2.5 rounded-xl text-xs text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-neutral-300 block mb-1">Categoria</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as any)}
                className="w-full bg-panel border border-zinc-700 px-3 py-2.5 rounded-xl text-xs text-white"
              >
                <option value="Comida & Doce">Comida & Doce</option>
                <option value="Lazer & Game">Lazer & Game</option>
                <option value="Relaxamento">Relaxamento</option>
                <option value="Liberdade">Liberdade</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-neutral-300 block mb-1">Descrição</label>
            <input
              type="text"
              placeholder="Explicação do prêmio"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              className="w-full bg-panel border border-zinc-700 px-3 py-2.5 rounded-xl text-xs text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs uppercase tracking-wider rounded-xl shadow-lg transition"
          >
            {editingReward ? 'Salvar Alterações' : 'Salvar Recompensa'}
          </button>
        </motion.form>
      )}

      {/* Rewards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredRewards.length === 0 ? (
          <div className="col-span-full p-12 text-center text-neutral-500 border-2 border-dashed border-zinc-800 rounded-2xl">
            Nenhuma recompensa encontrada nesta categoria.
          </div>
        ) : (
          filteredRewards.map((reward) => {
            const isUnlocked = currentLevel >= reward.requiredLevel;

            return (
              <div
                key={reward.id}
                className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-5 relative overflow-hidden ${
                  reward.isClaimed
                    ? 'bg-canvas/60 border-emerald-900/40 opacity-80'
                    : isUnlocked
                    ? 'bg-gradient-to-br from-zinc-900 via-[#180a0c] to-zinc-900 border-red-600/60 shadow-sm shadow-red-950/40'
                    : 'bg-canvas/80 border-zinc-850 opacity-60'
                }`}
              >
                {/* Status Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{reward.icon}</span>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-red-400 tracking-wider block">
                        {reward.category}
                      </span>
                      <h3 className="text-base font-bold text-white leading-tight mt-0.5">
                        {reward.title}
                      </h3>
                    </div>
                  </div>

                  {reward.isClaimed ? (
                    <span className="px-2.5 py-1 bg-emerald-950/80 border border-emerald-500/40 rounded-full text-[10px] font-bold text-emerald-400 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Resgatada
                    </span>
                  ) : isUnlocked ? (
                    <span className="px-2.5 py-1 bg-amber-500/20 border border-amber-500/50 rounded-full text-[10px] font-bold text-amber-300 flex items-center gap-1 animate-pulse shrink-0">
                      <Zap className="w-3 h-3 text-amber-400" /> Liberada!
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 bg-panel border border-zinc-800 rounded-full text-[10px] font-bold text-neutral-500 flex items-center gap-1 shrink-0">
                      <Lock className="w-3 h-3" /> Nível {reward.requiredLevel}
                    </span>
                  )}
                </div>

                <p className="text-xs text-neutral-300 leading-relaxed font-serif">
                  {reward.description}
                </p>

                {/* Footer Action */}
                <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3">
                  <span className="text-[10px] font-mono font-bold text-neutral-400">
                    {reward.isClaimed && reward.claimedAt
                      ? `Resgatado em ${reward.claimedAt}`
                      : `Requer Nível ${reward.requiredLevel}`}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {!reward.isClaimed && isUnlocked && (
                      <button
                        onClick={() => handleClaimReward(reward.id)}
                        className="px-3.5 py-1.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-semibold text-xs uppercase tracking-wider rounded-xl shadow-lg transition active:scale-95"
                      >
                        Resgatar 🎉
                      </button>
                    )}

                    {!reward.isClaimed && !isUnlocked && (
                      <span className="text-[11px] font-bold text-neutral-500 italic mr-1">
                        Faltam {reward.requiredLevel - currentLevel} Níveis
                      </span>
                    )}

                    <button
                      onClick={() => handleOpenEditModal(reward)}
                      className="p-1.5 bg-panel hover:bg-zinc-800 border border-zinc-800 text-neutral-400 hover:text-white rounded-lg transition"
                      title="Editar esta recompensa"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDeleteReward(reward.id)}
                      className="p-1.5 bg-panel hover:bg-zinc-800 border border-zinc-800 text-neutral-400 hover:text-red-400 rounded-lg transition"
                      title="Excluir esta recompensa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
