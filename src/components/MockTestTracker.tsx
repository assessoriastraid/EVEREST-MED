import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Trophy, Calendar, Plus, Trash2, HelpCircle, Activity, Award, BarChart3, Clock, TrendingUp } from 'lucide-react';
import { MockTest } from '../types';

type MockTestTrackerProps = {
  mockTests: MockTest[];
  onAddMockTest: (mock: Omit<MockTest, 'id'>) => void;
  onDeleteMockTest: (id: string) => void;
};

// TRI Score Formula Estimator (Real ENEM scales)
export function estimateTriScores(m: Omit<MockTest, 'id'> | MockTest) {
  const ling = Math.min(820, m.correctLinguagens * 11 + 350);
  const hum = Math.min(860, m.correctHumanas * 12 + 360);
  const nat = Math.min(910, m.correctNatureza * 13 + 340);
  const mat = Math.min(995, m.correctMatematica * 16 + 360);
  const essay = m.essayScore || 0;
  const total = Math.round((ling + hum + nat + mat + essay) / 5);
  return { ling, hum, nat, mat, total };
}

export function MockTestTracker({
  mockTests,
  onAddMockTest,
  onDeleteMockTest
}: MockTestTrackerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [formTab, setFormTab] = useState<'geral'|'dia1'|'dia2'|'redacao'>('geral');
  const [testTitle, setTestTitle] = useState('');
  const [testType, setTestType] = useState<'Simulado' | 'Prova Oficial ENEM'>('Simulado');
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0]);
  const [lingCorrect, setLingCorrect] = useState(30);
  const [humCorrect, setHumCorrect] = useState(32);
  const [natCorrect, setNatCorrect] = useState(25);
  const [matCorrect, setMatCorrect] = useState(28);
  const [essayScore, setEssayScore] = useState(800);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testTitle) return;

    onAddMockTest({
      title: testType === 'Prova Oficial ENEM' ? `[PROVA ENEM] ${testTitle}` : testTitle,
      date: new Date(testDate).toLocaleDateString('pt-BR'),
      correctLinguagens: Number(lingCorrect),
      correctHumanas: Number(humCorrect),
      correctNatureza: Number(natCorrect),
      correctMatematica: Number(matCorrect),
      essayScore: Number(essayScore)
    });

    // Reset Form
    setTestTitle('');
    setShowAddForm(false);
  };

  // Prepare chart data for TRI Progress
  const progressChartData = mockTests.map((t) => {
    const { total } = estimateTriScores(t);
    return {
      name: t.title.substring(0, 15),
      'Média Geral TRI': total,
      'Redação': t.essayScore
    };
  });

  // Prepare chart data for Area Comparison (averages)
  const averageCorrects = () => {
    if (mockTests.length === 0) return [];
    const totals = mockTests.reduce(
      (acc, curr) => {
        acc.ling += curr.correctLinguagens;
        acc.hum += curr.correctHumanas;
        acc.nat += curr.correctNatureza;
        acc.mat += curr.correctMatematica;
        return acc;
      },
      { ling: 0, hum: 0, nat: 0, mat: 0 }
    );
    const count = mockTests.length;
    return [
      { area: 'Linguagens', 'Média de Acertos': Math.round((totals.ling / count) * 10) / 10 },
      { area: 'Humanas', 'Média de Acertos': Math.round((totals.hum / count) * 10) / 10 },
      { area: 'Natureza', 'Média de Acertos': Math.round((totals.nat / count) * 10) / 10 },
      { area: 'Matemática', 'Média de Acertos': Math.round((totals.mat / count) * 10) / 10 }
    ];
  };

  const chartAreaColors = ['#f87171', '#ef4444', '#dc2626', '#b91c1c'];

  return (
    <div className="space-y-8 text-neutral-100">
      
      {/* Header */}
      <div className="screen-intro flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Trophy className="w-6 h-6 text-red-500" /> Simulados e resultados
          </h1>
          <p className="text-xs text-neutral-400 mt-1 font-sans">Adicione seus acertos e veja em quais matérias você pode melhorar.</p>
        </div>
        <button 
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 active:scale-95 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-red-600/10"
        >
          <Plus className="w-4 h-4" /> Registrar simulado
        </button>
      </div>

      {/* Add Simulado Form */}
      {showAddForm && (
        <form 
          onSubmit={handleAddSubmit}
          className="p-6 rounded-2xl bg-panel border border-zinc-800 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h3 className="font-bold text-white text-sm">Registrar Novo Desempenho</h3>
            <div className="flex gap-2">
              <button type="button" onClick={() => setFormTab('geral')} className={`px-3 py-1 text-[10px] uppercase font-bold rounded ${formTab === 'geral' ? 'bg-zinc-800 text-white' : 'text-neutral-500 hover:bg-zinc-800/50'}`}>Geral</button>
              <button type="button" onClick={() => setFormTab('dia1')} className={`px-3 py-1 text-[10px] uppercase font-bold rounded ${formTab === 'dia1' ? 'bg-zinc-800 text-white' : 'text-neutral-500 hover:bg-zinc-800/50'}`}>Dia 1 (Ling & Hum)</button>
              <button type="button" onClick={() => setFormTab('dia2')} className={`px-3 py-1 text-[10px] uppercase font-bold rounded ${formTab === 'dia2' ? 'bg-zinc-800 text-white' : 'text-neutral-500 hover:bg-zinc-800/50'}`}>Dia 2 (Nat & Mat)</button>
              <button type="button" onClick={() => setFormTab('redacao')} className={`px-3 py-1 text-[10px] uppercase font-bold rounded ${formTab === 'redacao' ? 'bg-zinc-800 text-white' : 'text-neutral-500 hover:bg-zinc-800/50'}`}>Redação</button>
            </div>
          </div>

          {formTab === 'geral' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-400 uppercase">Tipo de Avaliação</label>
                <select
                  value={testType}
                  onChange={(e) => setTestType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500 font-bold"
                >
                  <option value="Simulado">Simulado de Cursinho / Plataforma</option>
                  <option value="Prova Oficial ENEM">Prova Oficial ENEM (Edições Anteriores)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-400 uppercase">Identificação / Nome</label>
                <input 
                  type="text" 
                  required
                  placeholder="Ex: Bernoulli #1, Poliedro 2026, ENEM 2024" 
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-400 uppercase">Data da Realização</label>
                <input 
                  type="date" 
                  required
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          )}

          {formTab === 'dia1' && (
            <div className="p-4 rounded-xl bg-canvas/40 border border-zinc-850 grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[11px] font-bold uppercase">
                  <span className="text-neutral-400">Linguagens (/45)</span>
                  <span className="text-red-400">{45 - lingCorrect} Erros</span>
                </div>
                <input 
                  type="number" 
                  min="0" max="45" required
                  value={lingCorrect}
                  onChange={(e) => setLingCorrect(Math.min(45, Math.max(0, parseInt(e.target.value) || 0)))}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[11px] font-bold uppercase">
                  <span className="text-neutral-400">Humanas (/45)</span>
                  <span className="text-red-400">{45 - humCorrect} Erros</span>
                </div>
                <input 
                  type="number" 
                  min="0" max="45" required
                  value={humCorrect}
                  onChange={(e) => setHumCorrect(Math.min(45, Math.max(0, parseInt(e.target.value) || 0)))}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          )}

          {formTab === 'dia2' && (
            <div className="p-4 rounded-xl bg-canvas/40 border border-zinc-850 grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-400 uppercase">Natureza (/45)</label>
                <input 
                  type="number" 
                  min="0" max="45" required
                  value={natCorrect}
                  onChange={(e) => setNatCorrect(Math.min(45, Math.max(0, parseInt(e.target.value) || 0)))}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-neutral-400 uppercase">Matemática (/45)</label>
                <input 
                  type="number" 
                  min="0" max="45" required
                  value={matCorrect}
                  onChange={(e) => setMatCorrect(Math.min(45, Math.max(0, parseInt(e.target.value) || 0)))}
                  className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          )}

          {formTab === 'redacao' && (
            <div className="p-4 rounded-xl bg-canvas/40 border border-zinc-850">
              <div className="space-y-1.5 max-w-sm">
                <label className="text-[11px] font-bold text-neutral-400 uppercase">Nota da Redação (0 - 1000)</label>
                <input 
                  type="number" 
                  min="0" max="1000" step="40" required
                  value={essayScore}
                  onChange={(e) => setEssayScore(Math.min(1000, Math.max(0, parseInt(e.target.value) || 0)))}
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          )}

          <div className="flex justify-between gap-3 pt-4 border-t border-zinc-800">
            <div>
              {formTab !== 'geral' && (
                <button type="button" onClick={() => setFormTab(formTab === 'redacao' ? 'dia2' : formTab === 'dia2' ? 'dia1' : 'geral')} className="px-3 py-1.5 text-xs font-bold text-neutral-400 hover:text-white">
                  &larr; Voltar
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button 
                type="button" 
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 text-xs text-neutral-400 hover:text-white"
              >
                Cancelar
              </button>
              {formTab !== 'redacao' ? (
                <button 
                  type="button" 
                  onClick={() => setFormTab(formTab === 'geral' ? 'dia1' : formTab === 'dia1' ? 'dia2' : 'redacao')}
                  className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white transition"
                >
                  Próximo &rarr;
                </button>
              ) : (
                <button 
                  type="submit" 
                  className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold text-white transition"
                >
                  Salvar Simulado Completo
                </button>
              )}
            </div>
          </div>
        </form>
      )}

      {/* Analytics Dashboard Grid charts */}
      {mockTests.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* TRI Progress Chart (8/12) */}
          <div className="lg:col-span-8 p-6 rounded-2xl bg-panel border border-zinc-800 space-y-4">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-red-500" /> Progresso da Nota TRI Estimada
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart data={progressChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={11} />
                  <YAxis stroke="#71717a" domain={[300, 1000]} fontSize={11} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '8px' }}
                    labelStyle={{ fontWeight: 'bold', color: '#fff' }}
                  />
                  <Legend />
                  <Bar dataKey="Média Geral TRI" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Redação" fill="#b91c1c" radius={[4, 4, 0, 0]} />
                </RechartsBarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Area averages (4/12) */}
          <div className="lg:col-span-4 p-6 rounded-2xl bg-panel border border-zinc-800 space-y-4">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Activity className="w-4 h-4 text-red-500" /> Média de Acertos por Prova (/45)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsBarChart data={averageCorrects()} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis type="number" stroke="#71717a" domain={[0, 45]} fontSize={11} />
                  <YAxis dataKey="area" type="category" stroke="#71717a" fontSize={11} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', borderRadius: '8px' }}
                  />
                  <Bar dataKey="Média de Acertos" fill="#ef4444" radius={[0, 4, 4, 0]} />
                </RechartsBarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      ) : null}

      {/* Ledger lists */}
      <div className="p-4 sm:p-6 rounded-2xl bg-canvas/80 border border-zinc-800/80 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <h3 className="font-bold text-white text-sm sm:text-base">Histórico de simulados e provas</h3>
          <span className="text-[10px] font-bold text-zinc-400 tabular-nums">
            {mockTests.length} avaliações
          </span>
        </div>

        {mockTests.length > 0 ? (
          <>
            {/* Mobile Cards View (Zero Horizontal Overflow) */}
            <div className="block md:hidden space-y-3">
              {mockTests.map((mock) => {
                const correctsSum = mock.correctLinguagens + mock.correctHumanas + mock.correctNatureza + mock.correctMatematica;
                const percent = Math.round((correctsSum / 180) * 100);
                const { total } = estimateTriScores(mock);

                return (
                  <div key={mock.id} className="p-4 rounded-2xl bg-panel/70 border border-zinc-800/80 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-white truncate">{mock.title}</h4>
                        <span className="text-[11px] text-zinc-500 font-medium">{mock.date}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="px-2.5 py-1 rounded-xl bg-red-600/15 border border-red-500/30 text-red-400 font-bold text-xs tabular-nums shadow-sm">
                          {total} TRI
                        </div>
                        <button 
                          onClick={() => {
                            if (confirm('Deletar esse registro de simulado permanentemente?')) {
                              onDeleteMockTest(mock.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 transition-colors"
                          title="Excluir"
                          aria-label="Excluir simulado"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                      <div className="p-2 rounded-xl bg-canvas/70 border border-zinc-800/60">
                        <span className="text-[9px] font-bold text-zinc-400 block uppercase">Ling</span>
                        <span className="text-xs font-bold text-white tabular-nums">{mock.correctLinguagens}/45</span>
                      </div>
                      <div className="p-2 rounded-xl bg-canvas/70 border border-zinc-800/60">
                        <span className="text-[9px] font-bold text-zinc-400 block uppercase">Hum</span>
                        <span className="text-xs font-bold text-white tabular-nums">{mock.correctHumanas}/45</span>
                      </div>
                      <div className="p-2 rounded-xl bg-canvas/70 border border-zinc-800/60">
                        <span className="text-[9px] font-bold text-zinc-400 block uppercase">Nat</span>
                        <span className="text-xs font-bold text-white tabular-nums">{mock.correctNatureza}/45</span>
                      </div>
                      <div className="p-2 rounded-xl bg-canvas/70 border border-zinc-800/60">
                        <span className="text-[9px] font-bold text-red-400 block uppercase">Mat</span>
                        <span className="text-xs font-bold text-red-400 tabular-nums">{mock.correctMatematica}/45</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-zinc-800/50 text-zinc-400">
                      <span>Total: <b className="text-white tabular-nums">{correctsSum}/180</b> ({percent}%)</span>
                      <span>Redação: <b className="text-red-400 tabular-nums">{mock.essayScore} pts</b></span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-3">Simulado</th>
                    <th className="py-3 px-3">Data</th>
                    <th className="py-3 px-3 text-center">Linguagens</th>
                    <th className="py-3 px-3 text-center">Humanas</th>
                    <th className="py-3 px-3 text-center">Natureza</th>
                    <th className="py-3 px-3 text-center">Matemática</th>
                    <th className="py-3 px-3 text-center">Acertos Totais</th>
                    <th className="py-3 px-3 text-center">Redação</th>
                    <th className="py-3 px-3 text-right">Média TRI (Est.)</th>
                    <th className="py-3 px-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {mockTests.map((mock) => {
                    const correctsSum = mock.correctLinguagens + mock.correctHumanas + mock.correctNatureza + mock.correctMatematica;
                    const percent = Math.round((correctsSum / 180) * 100);
                    const { total } = estimateTriScores(mock);

                    return (
                      <tr key={mock.id} className="hover:bg-panel/40 text-zinc-300">
                        <td className="py-3.5 px-3 font-bold text-white">{mock.title}</td>
                        <td className="py-3.5 px-3 text-zinc-500">{mock.date}</td>
                        <td className="py-3.5 px-3 text-center font-semibold tabular-nums">{mock.correctLinguagens}/45</td>
                        <td className="py-3.5 px-3 text-center font-semibold tabular-nums">{mock.correctHumanas}/45</td>
                        <td className="py-3.5 px-3 text-center font-semibold tabular-nums">{mock.correctNatureza}/45</td>
                        <td className="py-3.5 px-3 text-center font-semibold text-red-400 tabular-nums">{mock.correctMatematica}/45</td>
                        <td className="py-3.5 px-3 text-center">
                          <span className="font-bold text-white tabular-nums">{correctsSum}/180</span>
                          <span className="text-[10px] text-zinc-500 ml-1">({percent}%)</span>
                        </td>
                        <td className="py-3.5 px-3 text-center font-bold text-red-400 tabular-nums">{mock.essayScore}</td>
                        <td className="py-3.5 px-3 text-right font-bold text-red-500 text-sm tabular-nums">{total} pts</td>
                        <td className="py-3.5 px-3 text-center">
                          <button 
                            onClick={() => {
                              if (confirm('Deletar esse registro de simulado permanentemente?')) {
                                onDeleteMockTest(mock.id);
                              }
                            }}
                            className="p-1 text-zinc-500 hover:text-red-500 transition-colors"
                            aria-label="Deletar simulado"
                          >
                            <Trash2 className="w-4 h-4 mx-auto" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="p-10 text-center rounded-2xl bg-canvas/40 border border-zinc-800/80 border-dashed space-y-2">
            <Trophy className="w-8 h-8 text-zinc-600 mx-auto" />
            <h4 className="font-bold text-white text-sm">Nenhum simulado cadastrado ainda</h4>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">Adicione seu primeiro simulado para começar a acompanhar seus resultados.</p>
          </div>
        )}
      </div>

    </div>
  );
}
