import re

with open('src/components/FlashcardsApp.tsx', 'r') as f:
    content = f.read()

# Add bulk import state and UI
import_state = """  // Create Form State"""
import_state_new = """  // Bulk Import State
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');
  
  const handleBulkImport = () => {
    const lines = bulkText.split('\\n');
    let imported = 0;
    lines.forEach(line => {
      // Expecting format: Frente | Verso
      if (line.includes('|')) {
        const [front, back] = line.split('|');
        if (front.trim() && back.trim()) {
          onAddFlashcard({
            front: front.trim(),
            back: back.trim(),
            deckName: newDeck,
            level: Number(newLevel),
            nextReviewDate: new Date().toISOString(),
            interval: Number(newInterval)
          });
          imported++;
        }
      }
    });
    if (imported > 0) {
      alert(`${imported} flashcards importados com sucesso!`);
      setBulkText('');
      setShowBulkImport(false);
    } else {
      alert("Nenhum flashcard válido encontrado. Use o formato: Frente | Verso");
    }
  };

  // Create Form State"""

content = content.replace(import_state, import_state_new)

# Add Bulk Import UI
form_button = """                  <div className="flex gap-4 pt-2">"""
form_button_new = """                  <div className="flex gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowBulkImport(!showBulkImport)}
                      className="px-4 py-2.5 bg-zinc-900 border border-zinc-700 hover:bg-zinc-800 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2"
                    >
                      <Layers className="w-4 h-4" /> Importação em Massa
                    </button>"""
content = content.replace(form_button, form_button_new)

bulk_ui = """                <button
                  type="button"
                  onClick={handleCreateFlashcard}
                  className="w-full py-4 bg-red-600 hover:bg-red-700 text-white font-black text-sm rounded-xl transition shadow-lg shadow-red-600/20 flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Adicionar Flashcard
                </button>
              </div>"""

bulk_ui_new = """                <button
                  type="button"
                  onClick={handleCreateFlashcard}
                  className="w-full py-4 bg-red-600 hover:bg-red-700 text-white font-black text-sm rounded-xl transition shadow-lg shadow-red-600/20 flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Adicionar Flashcard
                </button>
              </div>

              {/* Bulk Import Section */}
              {showBulkImport && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl mt-8">
                  <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-white">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-white">Gerar Vários Flashcards</h2>
                      <p className="text-xs text-neutral-400">Cole uma lista. Use o formato: <strong>Pergunta | Resposta</strong> (uma por linha)</p>
                    </div>
                  </div>
                  <div>
                    <textarea
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder="Qual a capital do Brasil? | Brasília\nO que é mitocôndria? | Organela responsável pela respiração celular"
                      rows={6}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-red-500 transition-colors resize-none font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleBulkImport}
                    className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-black text-sm rounded-xl transition shadow-lg flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Importar Flashcards
                  </button>
                </div>
              )}"""

content = content.replace(bulk_ui, bulk_ui_new)

with open('src/components/FlashcardsApp.tsx', 'w') as f:
    f.write(content)
