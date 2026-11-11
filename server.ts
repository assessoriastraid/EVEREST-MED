import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize GoogleGenAI SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

app.use(express.json({ limit: '50mb' }));

const DB_FILE = path.resolve(process.cwd(), 'study_data.json');

// Ensure database file exists with a default structure
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({
    topics: [],
    essays: [],
    mockTests: [],
    flashcards: [],
    sessions: []
  }, null, 2), 'utf-8');
}

// 1. AI Explain Endpoint
app.post("/api/ai-explain", async (req, res) => {
  try {
    const { topic, subject, area } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "Chave do Gemini API não configurada. Defina GEMINI_API_KEY no ambiente." });
    }

    const prompt = `Você é um Tutor especializado no ENEM Medicina (alta performance).
    Explique o tópico "${topic}" da matéria de "${subject}" (Área: ${area}).
    Forneça uma explicação conceitual direta, focada e empolgante, além de mnemônicos úteis de memorização para o vestibular.
    Além disso, gere exatamente 3 questões objetivas no estilo ENEM (com contexto rico, enunciado claro e 5 alternativas de A a E), indicando a resposta correta e uma justificativa detalhada para cada uma.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: { 
              type: Type.STRING, 
              description: "Explicação em Markdown focada e de alta qualidade sobre o tema." 
            },
            mnemonic: { 
              type: Type.STRING, 
              description: "Dica de memorização, acrônimo, metáfora ou frase divertida para fixação." 
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING, description: "O enunciado com contextualização rica estilo ENEM." },
                  options: { 
                    type: Type.ARRAY, 
                    items: { type: Type.STRING },
                    description: "Exatamente 5 alternativas de A a E."
                  },
                  correctIndex: { type: Type.INTEGER, description: "Índice da resposta correta (0 a 4)." },
                  explanation: { type: Type.STRING, description: "Explicação lógica de por que esta alternativa é a correta." }
                },
                required: ["question", "options", "correctIndex", "explanation"]
              }
            }
          },
          required: ["explanation", "mnemonic", "questions"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao gerar explicação de estudo do tutor de IA." });
  }
});

// 2. AI Feynman Evaluator Endpoint
app.post("/api/ai-feynman-evaluate", async (req, res) => {
  try {
    const { topicName, feynmanExplanation } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "Chave do Gemini API não configurada." });
    }

    const prompt = `Você é um mentor especialista na Técnica de Feynman para o ENEM Medicina.
    O aluno tentou explicar o assunto "${topicName}" com suas próprias palavras para testar seu nível de compreensão:
    """
    ${feynmanExplanation}
    """
    
    Avalie se a explicação do aluno demonstra um entendimento sólido e claro do conceito.
    Se a explicação estiver confusa, incompleta ou com erros conceituais, indique gentilmente que ele deve retornar à Teoria.
    Se estiver excelente, parabenize e motive-o para a etapa de Aplicação Inicial (resolução de questões).`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            understandingScore: { type: Type.INTEGER, description: "Pontuação de 0 a 10 do entendimento demonstrado." },
            isClearAndAccurate: { type: Type.BOOLEAN, description: "True se a explicação for clara e conceitualmente correta." },
            feedback: { type: Type.STRING, description: "Análise crítica em tom positivo, apontando lacunas ou elogiando o domínio." },
            recommendation: { type: Type.STRING, description: "'Avançar para Aplicação' ou 'Revisar Teoria'." }
          },
          required: ["understandingScore", "isClearAndAccurate", "feedback", "recommendation"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao avaliar explicação da Técnica de Feynman." });
  }
});

// 3. AI Essay Corrector Endpoint (Supports Text & Handwritten Images)
app.post("/api/evaluate-essay", async (req, res) => {
  try {
    const { title, theme, content, imageUrl } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "Chave do Gemini API não configurada. Defina GEMINI_API_KEY no ambiente." });
    }

    const systemInstructions = `Você é um avaliador oficial da Redação do ENEM. 
    Analise a redação enviada pelo aluno com o tema "${theme}" e título "${title || 'Sem título'}".
    ${imageUrl ? "O aluno enviou a FOTO/IMAGEM da folha de redação manuscrita. Transcreva mentalmente e avalie a caligrafia, estrutura de parágrafos, norma culta, coerência e proposta de intervenção visíveis na foto." : `O texto digitado é:\n"""\n${content}\n"""`}
    
    Avalie o texto rigorosamente com base nas 5 competências do ENEM, atribuindo de 0 a 200 pontos para cada uma (em intervalos de 40 pontos, ou seja: 0, 40, 80, 120, 160, 200):
    Competência 1: Domínio da norma culta da língua escrita.
    Competência 2: Compreensão da proposta de redação e aplicação das áreas de conhecimento (repertório).
    Competência 3: Seleção, relação, organização e interpretação de informações, fatos, opiniões e argumentos para defender um ponto de vista.
    Competência 4: Demonstração de conhecimento dos mecanismos linguísticos necessários para a construção da argumentação (coesão).
    Competência 5: Elaboração de proposta de intervenção para o problema abordado, respeitando os direitos humanos.
    
    Forneça também uma nota total de 0 a 1000 (soma das 5 competências) e um feedback detalhado com pontos fortes, fraquezas gramaticais/argumentativas identificadas, e formas exatas de reescrever trechos com erros.`;

    let contentsArray: any[] = [];

    if (imageUrl && imageUrl.startsWith("data:")) {
      const matches = imageUrl.match(/^data:(.+);base64,(.+)$/);
      if (matches) {
        const mimeType = matches[1];
        const base64Data = matches[2];
        contentsArray = [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          systemInstructions
        ];
      } else {
        contentsArray = [systemInstructions];
      }
    } else {
      contentsArray = [systemInstructions];
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contentsArray,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER, description: "Nota total obtida (soma de c1 a c5, de 0 a 1000)." },
            c1: { type: Type.INTEGER, description: "Nota da Competência 1 (0, 40, 80, 120, 160, 200)." },
            c2: { type: Type.INTEGER, description: "Nota da Competência 2 (0, 40, 80, 120, 160, 200)." },
            c3: { type: Type.INTEGER, description: "Nota da Competência 3 (0, 40, 80, 120, 160, 200)." },
            c4: { type: Type.INTEGER, description: "Nota da Competência 4 (0, 40, 80, 120, 160, 200)." },
            c5: { type: Type.INTEGER, description: "Nota da Competência 5 (0, 40, 80, 120, 160, 200)." },
            feedbackDetails: { type: Type.STRING, description: "Análise profunda estruturada em Markdown de cada competência, críticas construtivas e dicas práticas de reescrita." }
          },
          required: ["score", "c1", "c2", "c3", "c4", "c5", "feedbackDetails"]
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Erro ao gerar a correção da redação." });
  }
});

// 3. Get Study Data
app.get("/api/study-data", (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: "Falha ao ler dados de estudo." });
  }
});

// 4. Save Study Data
app.post("/api/study-data", (req, res) => {
  try {
    const data = req.body;
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Falha ao salvar dados de estudo." });
  }
});

// Start Dev or Production Server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
