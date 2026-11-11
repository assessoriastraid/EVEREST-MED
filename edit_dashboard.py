import re
import os

with open('src/components/StudyDashboard.tsx', 'r') as f:
    content = f.read()

# 1. Top Section - Change Everest Med description and add Quote
top_section_old = """            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-400 mb-3">
              EVEREST MED
            </h2>
            <p className="text-neutral-400 max-w-xl text-sm leading-relaxed">
              Monitore sua evolução nas matérias de maior peso, treine sua redação com feedback inteligente e mantenha seu ciclo de estudos de alta performance atualizado.
            </p>"""

top_section_new = """            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-400 mb-2">
              EVEREST MED
            </h2>
            <div className="bg-zinc-900/50 border-l-4 border-red-600 pl-4 py-2 mt-2 max-w-xl rounded-r-xl">
              <p className="text-neutral-300 italic font-serif text-sm leading-relaxed">
                "O sucesso é a soma de pequenos esforços repetidos dia após dia."
              </p>
              <p className="text-red-500 font-bold text-[10px] uppercase tracking-widest mt-1">
                — Robert Collier
              </p>
            </div>"""

content = content.replace(top_section_old, top_section_new)

# 2. Daily Questions Counter - Instead of +/- buttons, use an input field for the total
# Let's find where the questions counter is rendered
q_counter_old = """          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-white font-mono tracking-tight">{dailyQuestions}</span>
              <span className="text-xs font-bold text-neutral-400">questões</span>
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">Total resolvido na sessão diária</p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              onClick={() => updateDailyQuestions(10)}
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-xl transition border border-zinc-800 text-xs flex items-center justify-center gap-1"
            >
              <Plus className="w-3 h-3" /> 10 Questões
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => updateDailyQuestions(-1)}
                className="flex-1 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-neutral-400 hover:text-white rounded-lg transition border border-zinc-800 flex items-center justify-center"
              >
                <Trash2 className="w-3 h-3" />
              </button>
              <button
                onClick={() => updateDailyQuestions(1)}
                className="flex-1 py-1.5 bg-red-600/10 hover:bg-red-600/20 text-red-500 rounded-lg transition border border-red-500/20 flex items-center justify-center"
              >
                <Plus className="w-3 h-3" /> 1
              </button>
            </div>
          </div>"""

q_counter_new = """          <div className="flex-1">
            <label className="text-[11px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Total Hoje</label>
            <div className="flex items-center gap-2">
              <input 
                type="number"
                min="0"
                value={dailyQuestions}
                onChange={(e) => updateDailyQuestions(Number(e.target.value), true)}
                className="w-24 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-2xl font-black text-white font-mono focus:outline-none focus:border-red-500 transition-colors"
              />
              <span className="text-xs font-bold text-neutral-400">questões</span>
            </div>
          </div>"""

content = content.replace(q_counter_old, q_counter_new)

# 3. TPN rename
content = content.replace("TPN (Metas Semanal)", "TPN (Tempo Padrão Necessário)")

# 4. Remove "Planejamento de Hoje" and update layout
# Look for "Planejamento de Hoje" and remove that div
# Wait, let's use regex or just write it if we know the exact structure.
with open('src/components/StudyDashboard.tsx', 'w') as f:
    f.write(content)
