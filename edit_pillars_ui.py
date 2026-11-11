import re

with open('src/components/PillarsView.tsx', 'r') as f:
    content = f.read()

# Add edit state functions
edit_logic = """  // EDIT STATE
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [editingLevels, setEditingLevels] = useState<SubjectLevel[]>([]);
  const [editingTitle, setEditingTitle] = useState('');
"""

edit_logic_new = """  // EDIT STATE
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [editingLevels, setEditingLevels] = useState<SubjectLevel[]>([]);
  const [editingTitle, setEditingTitle] = useState('');
  
  const handleStartEdit = () => {
    setEditingTitle(currentSubject.name);
    setEditingLevels(JSON.parse(JSON.stringify(currentSubject.levels)));
    setIsEditingSubject(true);
  };
  
  const handleSaveEdit = () => {
    const newData = SUBJECTS_PILLARS_DATA.map(s => {
      if (s.id === selectedSubjectId) {
        return { ...s, name: editingTitle, levels: editingLevels };
      }
      return s;
    });
    savePillars(newData);
    setIsEditingSubject(false);
  };
  
  const handleAddSubject = () => {
    const newId = 'novo_materia_' + Date.now();
    const novaMateria = {
      id: newId,
      name: 'Nova Matéria',
      area: 'Geral',
      iconName: 'BookOpen',
      levels: [
         { level: 1, title: 'Pilar 1: Básico', desc: 'Conceitos Iniciais', sublevels: ['Tópico 1'] }
      ]
    };
    savePillars([...SUBJECTS_PILLARS_DATA, novaMateria]);
    setSelectedSubjectId(newId);
  };
  
  const handleDeleteSubject = () => {
    if (confirm('Tem certeza que deseja apagar esta matéria?')) {
      const newData = SUBJECTS_PILLARS_DATA.filter(s => s.id !== selectedSubjectId);
      if (newData.length > 0) {
        savePillars(newData);
        setSelectedSubjectId(newData[0].id);
        setIsEditingSubject(false);
      } else {
        alert("Você precisa ter pelo menos uma matéria.");
      }
    }
  };
"""
content = content.replace(edit_logic, edit_logic_new)

# Add "Edit Subject" and "Add Subject" buttons next to the subject tabs
tabs_container = """        <div className="flex flex-wrap items-center gap-2">"""
tabs_container_new = """        <div className="flex flex-wrap items-center justify-between w-full">
          <div className="flex flex-wrap items-center gap-2 flex-1">"""
content = content.replace(tabs_container, tabs_container_new)

tabs_end = """              </button>
            );
          })}
        </div>"""
tabs_end_new = """              </button>
            );
          })}
          </div>
          <div className="flex items-center gap-2 mt-4 sm:mt-0">
            <button
              onClick={handleAddSubject}
              className="px-3 py-1.5 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition"
            >
              <Plus className="w-3 h-3" /> Adicionar Matéria
            </button>
            {!isEditingSubject ? (
              <button
                onClick={handleStartEdit}
                className="px-3 py-1.5 bg-red-600 border border-red-500 hover:bg-red-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition shadow-lg shadow-red-500/20"
              >
                <Edit2 className="w-3 h-3" /> Editar Pilares
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => setIsEditingSubject(false)}
                  className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 text-neutral-300 font-bold text-xs rounded-lg flex items-center gap-1 transition hover:bg-zinc-700"
                >
                  <X className="w-3 h-3" /> Cancelar
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 bg-emerald-600 border border-emerald-500 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition shadow-lg shadow-emerald-500/20"
                >
                  <Check className="w-3 h-3" /> Salvar Alterações
                </button>
              </div>
            )}
          </div>
        </div>"""
content = content.replace(tabs_end, tabs_end_new)

# Add the UI for editing below tabs if isEditingSubject is true
# Find: <div className="space-y-6"> after the tabs
space_y_6 = """        <div className="space-y-6">"""
edit_mode_ui = """        {isEditingSubject ? (
          <div className="bg-zinc-900 border border-red-500/30 rounded-2xl p-6 shadow-2xl animate-in fade-in slide-in-from-top-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-red-500" /> Modo de Edição
              </h3>
              <button
                onClick={handleDeleteSubject}
                className="text-xs font-bold text-red-400 bg-red-900/30 hover:bg-red-900/50 px-3 py-1.5 rounded-lg transition flex items-center gap-1 border border-red-500/20"
              >
                <Trash2 className="w-3 h-3" /> Excluir Matéria
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Nome da Matéria:</label>
                <input
                  type="text"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-white focus:border-red-500 focus:outline-none font-bold"
                />
              </div>
              
              <div className="space-y-6 pt-4">
                <h4 className="text-sm font-bold text-white border-b border-zinc-800 pb-2">Pilares / Níveis</h4>
                {editingLevels.map((lvl, index) => (
                  <div key={index} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3 relative group">
                    <button 
                      onClick={() => setEditingLevels(editingLevels.filter((_, i) => i !== index))}
                      className="absolute top-4 right-4 text-neutral-500 hover:text-red-400 transition"
                      title="Remover Pilar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-8">
                      <div>
                        <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Título do Pilar (Nível {lvl.level}):</label>
                        <input
                          type="text"
                          value={lvl.title}
                          onChange={(e) => {
                            const newLevels = [...editingLevels];
                            newLevels[index].title = e.target.value;
                            setEditingLevels(newLevels);
                          }}
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Descrição Breve:</label>
                        <input
                          type="text"
                          value={lvl.desc}
                          onChange={(e) => {
                            const newLevels = [...editingLevels];
                            newLevels[index].desc = e.target.value;
                            setEditingLevels(newLevels);
                          }}
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1 flex items-center justify-between">
                        <span>Sub-tópicos (separados por nova linha):</span>
                      </label>
                      <textarea
                        value={lvl.sublevels.join('\\n')}
                        onChange={(e) => {
                          const newLevels = [...editingLevels];
                          newLevels[index].sublevels = e.target.value.split('\\n').filter(Boolean);
                          setEditingLevels(newLevels);
                        }}
                        rows={4}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-red-500 focus:outline-none resize-none font-mono"
                      />
                    </div>
                  </div>
                ))}
                
                <button
                  onClick={() => {
                    const newLevel = editingLevels.length > 0 ? Math.max(...editingLevels.map(l => l.level)) + 1 : 1;
                    setEditingLevels([...editingLevels, { level: newLevel, title: 'Novo Pilar', desc: 'Descrição', sublevels: ['Sub-tópico 1'] }]);
                  }}
                  className="w-full py-3 border border-dashed border-zinc-700 text-neutral-400 hover:text-white hover:bg-zinc-800 hover:border-zinc-500 rounded-xl transition font-bold text-xs flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Adicionar Novo Pilar
                </button>
              </div>
            </div>
          </div>
        ) : (
        <div className="space-y-6">"""
space_y_6_new = edit_mode_ui
content = content.replace(space_y_6, space_y_6_new)

# Add matching closing div
end_div = """      </div>
    </div>
  );
}"""
end_div_new = """      </div>
        )}
      </div>
    </div>
  );
}"""
content = content.replace(end_div, end_div_new)

with open('src/components/PillarsView.tsx', 'w') as f:
    f.write(content)
