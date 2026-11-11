import re

with open('src/components/StudyDashboard.tsx', 'r') as f:
    content = f.read()

# Change dailyRating to string
old_rating_state = """  // Daily Feedback Journal State
  const [dailyRating, setDailyRating] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`everest_daily_rating_${todayStr}`);
      return saved ? Number(saved) : 5;
    } catch (e) {
      return 5;
    }
  });"""

new_rating_state = """  // Daily Feedback Journal State
  const [dailyRating, setDailyRating] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`everest_daily_rating_${todayStr}`);
      return saved ? saved : 'Motivado';
    } catch (e) {
      return 'Motivado';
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
      default: return 0;
    }
  };

  const chartDataRating = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const dayLabel = d.toLocaleDateString('pt-BR', { weekday: 'short' });
    const r = ratingHistoryMap[dateStr] ?? (dateStr === todayStr ? dailyRating : 'Constante');
    return { dateStr, dayLabel, state: r, val: ratingToNumber(r) };
  });
"""

content = content.replace(old_rating_state, new_rating_state)

# Change saveDailyFeedback signature
old_save_feedback = """  const saveDailyFeedback = (rating: number, notes: string, tag: string) => {
    setDailyRating(rating);
    setDailyNotes(notes);
    setDailyTag(tag);
    try {
      localStorage.setItem(`everest_daily_rating_${todayStr}`, String(rating));
      localStorage.setItem(`everest_daily_notes_${todayStr}`, notes);
      localStorage.setItem(`everest_daily_tag_${todayStr}`, tag);
      setFeedbackSavedMsg(true);
      setTimeout(() => setFeedbackSavedMsg(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };"""

new_save_feedback = """  const saveDailyFeedback = (rating: string, notes: string, tag: string) => {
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
  };"""

content = content.replace(old_save_feedback, new_save_feedback)

# Now we find the whole Grid at the bottom containing "Planejamento de Hoje" and "Feedback Diário"
# Let's replace the grid grid-cols-1 lg:grid-cols-3... with just a full width Feedback Diario + Chart
import re

start_tag = "{/* Main Core Section: Study Suggestions & Pomodoro Focus Timer */}"
end_tag = "{/* EDITABLE WEEKLY STUDY DIVISION SECTION */}"

start_idx = content.find(start_tag)
end_idx = content.find(end_tag)

if start_idx != -1 and end_idx != -1:
    new_section = """{/* Feedback Diário de Estudos Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-xl flex flex-col justify-between space-y-5 relative overflow-hidden">
          <div className="w-full">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-red-500" /> Feedback Diário
              </h3>
              <span className="text-[10px] font-extrabold text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 uppercase tracking-wider">
                Sessão do Dia
              </span>
            </div>
            
            <div className="mt-5 space-y-4">
              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-2">Estado Mental:</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Puto', 'Só na Disciplina', 'Constante', 'Motivado'].map((state) => (
                    <button
                      key={state}
                      type="button"
                      onClick={() => saveDailyFeedback(state, dailyNotes, dailyTag)}
                      className={`py-2 rounded-xl text-xs font-black transition-all border ${
                        dailyRating === state
                          ? 'bg-red-500/20 text-red-400 border-red-500/40 shadow-sm'
                          : 'bg-zinc-950 text-neutral-600 border-zinc-800 hover:text-neutral-400'
                      }`}
                    >
                      {state}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-2">Resumo / Aprendizados:</label>
                <textarea
                  value={dailyNotes}
                  onChange={(e) => setDailyNotes(e.target.value)}
                  placeholder="Escreva como foi o estudo hoje..."
                  rows={3}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-red-500 transition-colors resize-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-2">Tag Principal:</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Dia Produtivo 🚀',
                    'Cansativo mas foi 🥱',
                    'Muitos Erros 📉',
                    'Dificuldade de Foco 🤯',
                    'Revisões em Dia 📚'
                  ].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => saveDailyFeedback(dailyRating, dailyNotes, tag)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold text-left transition border ${
                        dailyTag === tag
                          ? 'bg-red-600/20 text-red-300 border-red-500/40 font-extrabold'
                          : 'bg-zinc-950 text-neutral-400 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-1">
            <button
              onClick={() => saveDailyFeedback(dailyRating, dailyNotes, dailyTag)}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-red-600/20 flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" /> Salvar Feedback de Hoje
            </button>
            {feedbackSavedMsg && (
              <p className="text-[10px] text-emerald-400 font-bold text-center mt-2 flex items-center justify-center gap-1">
                <CheckCircle className="w-3 h-3" /> Salvo com sucesso!
              </p>
            )}
          </div>
        </div>

        {/* Gráfico de Feedback */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-xl flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-red-500" /> Gráfico de Humor
            </h3>
          </div>
          <p className="text-xs text-neutral-400">Evolução do seu estado mental nos últimos 7 dias</p>
          
          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartDataRating}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="dayLabel" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                <YAxis 
                  stroke="#a1a1aa" 
                  fontSize={11} 
                  tickLine={false} 
                  ticks={[1, 2, 3, 4]} 
                  domain={[0, 4]} 
                  tickFormatter={(val) => {
                    if (val === 1) return 'Puto';
                    if (val === 2) return 'Disc.';
                    if (val === 3) return 'Const.';
                    if (val === 4) return 'Motiv.';
                    return '';
                  }} 
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }}
                  labelStyle={{ color: '#ffffff', fontWeight: 'bold' }}
                  formatter={(val, name, props) => [props.payload.state, 'Estado']}
                />
                <Area type="monotone" dataKey="val" stroke="#ef4444" fill="#ef4444" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      """
    
    content = content[:start_idx] + new_section + content[end_idx:]

with open('src/components/StudyDashboard.tsx', 'w') as f:
    f.write(content)
