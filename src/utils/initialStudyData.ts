import { StudyTopic, ErrorEntry, FiveStepSession, DailyDecisionLog } from '../types';

export const initialStudyTopics: StudyTopic[] = [
  // NATUREZA - BIOLOGIA
  {
    id: "nat-bio-1",
    name: "Ecologia e Relações Ecológicas",
    subjectName: "Biologia",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Revisado",
    level: 5,
    questionsSolved: 40,
    questionsCorrect: 36,
    notes: "Tópico mais cobrado do ENEM. Foco em cadeias alimentares, ciclos biogeoquímicos (Nitrogênio) e impactos ambientais (Eutrofização).",
    sublevels: ["Níveis de Organização e Nicho", "Cadeias e Teias Alimentares", "Ciclos Biogeoquímicos", "Eutrofização e Magnificação Trófica"]
  },
  {
    id: "nat-bio-2",
    name: "Citologia e Organelas Celulares",
    subjectName: "Biologia",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Estudando",
    level: 3,
    questionsSolved: 20,
    questionsCorrect: 16,
    notes: "Foco em respiração celular, fotossíntese, mitocôndria, cloroplasto e transporte de membrana.",
    sublevels: ["Membrana e Transportes", "Organelas Celulares", "Respiração Celular e Fermentação", "Fotossíntese"]
  },
  {
    id: "nat-bio-3",
    name: "Genética e Biotecnologia",
    subjectName: "Biologia",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Primeira lei de Mendel, grupos sanguíneos, DNA recombinante, transgenia e terapia gênica.",
    sublevels: ["1ª Lei de Mendel", "Grupos Sanguíneos (ABO e Rh)", "DNA Recombinante e Transgênicos", "CRISPR e PCR"]
  },
  {
    id: "nat-bio-4",
    name: "Fisiologia Humana e Imunologia",
    subjectName: "Biologia",
    area: "Ciências da Natureza",
    incidence: "Média",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Sistemas digestório, circulatório, endócrino e ação de vacinas vs soros."
  },

  // NATUREZA - QUÍMICA
  {
    id: "nat-qui-1",
    name: "Estequiometria e Cálculos Químicos",
    subjectName: "Química",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Estudando",
    level: 4,
    questionsSolved: 30,
    questionsCorrect: 24,
    notes: "Cálculos estequiométricos com pureza, rendimento e reagente limitante."
  },
  {
    id: "nat-qui-2",
    name: "Química Orgânica (Reações e Isomeria)",
    subjectName: "Química",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Pendente",
    level: 2,
    questionsSolved: 10,
    questionsCorrect: 7,
    notes: "Identificação de funções orgânicas, isomeria plana e óptica, reações de esterificação e saponificação."
  },
  {
    id: "nat-qui-3",
    name: "Eletroquímica (Pilhas e Eletrólise)",
    subjectName: "Química",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Cálculo de ddp, agentes oxidantes/redutores e eletrólise ígnea/aquosa."
  },
  {
    id: "nat-qui-4",
    name: "Soluções e Concentrações",
    subjectName: "Química",
    area: "Ciências da Natureza",
    incidence: "Média",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Cálculo de molaridade, partes por milhão (ppm) e diluições."
  },

  // NATUREZA - FÍSICA
  {
    id: "nat-fis-1",
    name: "Eletrodinâmica (Circuitos Elétricos)",
    subjectName: "Física",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Revisado",
    level: 5,
    questionsSolved: 40,
    questionsCorrect: 35,
    notes: "Leis de Ohm, associação de resistores em série/paralelo, potência elétrica e consumo de energia."
  },
  {
    id: "nat-fis-2",
    name: "Ondulatória (Fenômenos Ondulatórios)",
    subjectName: "Física",
    area: "Ciências da Natureza",
    incidence: "Alta",
    status: "Pendente",
    level: 2,
    questionsSolved: 15,
    questionsCorrect: 11,
    notes: "Equação fundamental da ondulatória, refração, difração, reflexão, interferência e efeito Doppler."
  },
  {
    id: "nat-fis-3",
    name: "Termologia e Calorimetria",
    subjectName: "Física",
    area: "Ciências da Natureza",
    incidence: "Média",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Trocas de calor, calor sensível e latente, propagação do calor."
  },
  {
    id: "nat-fis-4",
    name: "Cinemática e Dinâmica",
    subjectName: "Física",
    area: "Ciências da Natureza",
    incidence: "Média",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Movimento Uniforme e Uniformemente Variado, Trabalho e Energia, Leis de Conservação."
  },

  // MATEMÁTICA
  {
    id: "mat-1",
    name: "Razão, Proporção e Regra de Três",
    subjectName: "Matemática",
    area: "Matemática",
    incidence: "Alta",
    status: "Dominado",
    level: 6,
    questionsSolved: 50,
    questionsCorrect: 47,
    notes: "Tópico com maior número de questões no ENEM. Escalas, proporção direta e inversa."
  },
  {
    id: "mat-2",
    name: "Estatística (Média, Moda e Mediana)",
    subjectName: "Matemática",
    area: "Matemática",
    incidence: "Alta",
    status: "Dominado",
    level: 5,
    questionsSolved: 40,
    questionsCorrect: 36,
    notes: "Leitura de gráficos complexos, cálculo de médias simples e ponderadas, mediana e desvio padrão."
  },
  {
    id: "mat-3",
    name: "Geometria Espacial (Sólidos e Volumes)",
    subjectName: "Matemática",
    area: "Matemática",
    incidence: "Alta",
    status: "Estudando",
    level: 3,
    questionsSolved: 20,
    questionsCorrect: 15,
    notes: "Cálculo de volume de prismas, cilindros, cones, esferas e pirâmides."
  },
  {
    id: "mat-4",
    name: "Geometria Plana (Áreas e Perímetros)",
    subjectName: "Matemática",
    area: "Matemática",
    incidence: "Alta",
    status: "Estudando",
    level: 4,
    questionsSolved: 30,
    questionsCorrect: 25,
    notes: "Área de triângulos, círculos, quadriláteros e aplicação do Teorema de Pitágoras."
  },
  {
    id: "mat-5",
    name: "Porcentagem e Matemática Financeira",
    subjectName: "Matemática",
    area: "Matemática",
    incidence: "Alta",
    status: "Pendente",
    level: 2,
    questionsSolved: 10,
    questionsCorrect: 8,
    notes: "Aumentos e descontos sucessivos, juros simples e compostos aplicados."
  },
  {
    id: "mat-6",
    name: "Funções de 1º e 2º Grau",
    subjectName: "Matemática",
    area: "Matemática",
    incidence: "Média",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Gráficos de retas e parábolas, cálculo de máximos e mínimos (vértice da parábola)."
  },

  // HUMANAS
  {
    id: "hum-his-1",
    name: "Brasil Colônia e Economia Açucareira",
    subjectName: "História",
    area: "Ciências Humanas",
    incidence: "Média",
    status: "Pendente",
    level: 2,
    questionsSolved: 10,
    questionsCorrect: 8,
    notes: "Estrutura do plantation, escravidão e invasões holandesas."
  },
  {
    id: "hum-his-2",
    name: "Segundo Reinado e Era Vargas",
    subjectName: "História",
    area: "Ciências Humanas",
    incidence: "Alta",
    status: "Dominado",
    level: 5,
    questionsSolved: 40,
    questionsCorrect: 37,
    notes: "Crise do império, transição do café para indústria, CLT e autoritarismo na Era Vargas."
  },
  {
    id: "hum-geo-1",
    name: "Climatologia e Domínios Morfoclimáticos",
    subjectName: "Geografia",
    area: "Ciências Humanas",
    incidence: "Alta",
    status: "Estudando",
    level: 4,
    questionsSolved: 25,
    questionsCorrect: 21,
    notes: "Domínios de Ab'Saber (Cerrado, Caatinga, Amazônia), climas brasileiros e impactos do El Niño."
  },
  {
    id: "hum-geo-2",
    name: "Urbanização e Demografia Brasileira",
    subjectName: "Geografia",
    area: "Ciências Humanas",
    incidence: "Alta",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Metropolização, favelização, transição demográfica e pirâmides etárias."
  },
  {
    id: "hum-fil-1",
    name: "Filosofia Antiga e Ética Contemporânea",
    subjectName: "Filosofia e Sociologia",
    area: "Ciências Humanas",
    incidence: "Média",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Nascimento da filosofia, dialética socrática, mito da caverna e ética das virtudes aristotélica."
  },

  // LINGUAGENS
  {
    id: "lin-por-1",
    name: "Variação Linguística e Funções da Linguagem",
    subjectName: "Português",
    area: "Linguagens",
    incidence: "Alta",
    status: "Dominado",
    level: 5,
    questionsSolved: 40,
    questionsCorrect: 38,
    notes: "Variações diatópicas, históricas e sociais. Funções metalinguística, poética, apelativa, etc."
  },
  {
    id: "lin-por-2",
    name: "Interpretação e Estrutura Textual",
    subjectName: "Português",
    area: "Linguagens",
    incidence: "Alta",
    status: "Estudando",
    level: 4,
    questionsSolved: 30,
    questionsCorrect: 27,
    notes: "Tipos textuais (narrativo, dissertativo, injuntivo), estratégias argumentativas e pressupostos."
  },
  {
    id: "lin-lit-1",
    name: "Modernismo no Brasil (As Três Fases)",
    subjectName: "Literatura",
    area: "Linguagens",
    incidence: "Alta",
    status: "Pendente",
    level: 2,
    questionsSolved: 10,
    questionsCorrect: 8,
    notes: "Semana de Arte Moderna de 1922, geração de 30 (Drummond, Graciliano), e geração de 45."
  },

  // INGLÊS
  {
    id: "ing-1",
    name: "Cognatos, Falsos Amigos e Vocabulário de Prova",
    subjectName: "Inglês",
    area: "Inglês",
    incidence: "Alta",
    status: "Dominado",
    level: 5,
    questionsSolved: 30,
    questionsCorrect: 29,
    notes: "Identificação de false friends (actually, pretend, push) e ampliação do repertório lexical técnico do ENEM."
  },
  {
    id: "ing-2",
    name: "Estratégias de Leitura: Skimming & Scanning",
    subjectName: "Inglês",
    area: "Inglês",
    incidence: "Alta",
    status: "Pendente",
    level: 3,
    questionsSolved: 15,
    questionsCorrect: 13,
    notes: "Técnica de leitura rápida para captar a ideia central (Skimming) e buscar dados específicos no texto (Scanning)."
  },
  {
    id: "ing-3",
    name: "Conectivos, Operadores Argumentativos e Referência Pronomial",
    subjectName: "Inglês",
    area: "Inglês",
    incidence: "Alta",
    status: "Pendente",
    level: 1,
    questionsSolved: 0,
    questionsCorrect: 0,
    notes: "Linking words (however, although, moreover, sequence, cause & effect) e anáfora pronominal."
  },

  // REDAÇÃO
  {
    id: "red-1",
    name: "Estrutura do Texto Dissertativo-Argumentativo (Projeto de Texto)",
    subjectName: "Redação Nota 1000",
    area: "Redação",
    incidence: "Alta",
    status: "Dominado",
    level: 5,
    questionsSolved: 20,
    questionsCorrect: 19,
    notes: "Introdução com tese dupla, Desenvolvimento 1 e 2 com estrutura D1/D2 e Conclusão com PI completa."
  },
  {
    id: "red-2",
    name: "Repertórios Socioculturais Coringa e Produtivos",
    subjectName: "Redação Nota 1000",
    area: "Redação",
    incidence: "Alta",
    status: "Estudando",
    level: 4,
    questionsSolved: 15,
    questionsCorrect: 14,
    notes: "Bauman (Modernidade Líquida), Kant (Imperativo Categórico), Constituição Cidadã de 1988 e Thomas Hobbes."
  },
  {
    id: "red-3",
    name: "Proposta de Intervenção Detalhada (Competência 5 - 5 Elementos)",
    subjectName: "Redação Nota 1000",
    area: "Redação",
    incidence: "Alta",
    status: "Pendente",
    level: 2,
    questionsSolved: 10,
    questionsCorrect: 9,
    notes: "GOMIFES: Agente, Ação, Meio/Modo, Efeito e Detalhamento explicativo. Garantia dos 200 pontos na C5."
  },

  // MACETES & ESTRATÉGIA
  {
    id: "mac-1",
    name: "Macetes de Gestão de Tempo e Estratégia das 3 Passadas",
    subjectName: "Macetes & Truques de Prova",
    area: "Macetes & Estratégia",
    incidence: "Alta",
    status: "Dominado",
    level: 6,
    questionsSolved: 30,
    questionsCorrect: 28,
    notes: "Passada 1: Questões fáceis e rápidas. Passada 2: Médias e interpretações. Passada 3: Questões trabalhosas. Evita falta de tempo no gabarito."
  },
  {
    id: "mac-2",
    name: "Estratégia TRI e Identificação de Questões Fáceis vs Difíceis",
    subjectName: "Macetes & Truques de Prova",
    area: "Macetes & Estratégia",
    incidence: "Alta",
    status: "Dominado",
    level: 5,
    questionsSolved: 25,
    questionsCorrect: 24,
    notes: "Como a TRI penaliza chutes incoerentes. Foco absoluto em não errar questões fáceis de Matemática e Natureza para inflar a nota."
  },
  {
    id: "mac-3",
    name: "Técnica de Descarte de Distratores e Chute Consciente",
    subjectName: "Macetes & Truques de Prova",
    area: "Macetes & Estratégia",
    incidence: "Alta",
    status: "Pendente",
    level: 2,
    questionsSolved: 10,
    questionsCorrect: 8,
    notes: "Identificação de alternativas com palavras radicais (sempre, nunca, exclusivamente), extrapolação e tangenciamento."
  },
  {
    id: "mac-4",
    name: "Fórmulas Essenciais, Mnemônicos e Atalhos de Cálculo",
    subjectName: "Macetes & Truques de Prova",
    area: "Macetes & Estratégia",
    incidence: "Alta",
    status: "Estudando",
    level: 4,
    questionsSolved: 20,
    questionsCorrect: 18,
    notes: "Mnemônicos de Biologia (REFICOFAGE), Química (CãoPão na Pilha, Reações de Esterificação), Física (Vovô Ateu, Sorvetão) e simplificações matemáticos."
  }
];

export const defaultErrorBank: ErrorEntry[] = [
  {
    id: "err-1",
    topicName: "Estequiometria e Cálculos Químicos",
    area: "Ciências da Natureza",
    category: "Erro de Cálculo",
    questionContext: "Questão de queima de metano com rendimento de 80%.",
    causeAnalysis: "Multipliquei a massa teórica pelo rendimento antes de balancear a equação.",
    correctionAction: "Sempre balancear a equação estequiométrica primeiro antes de aplicar a porcentagem de rendimento.",
    date: new Date().toISOString().split('T')[0],
    resolved: false
  },
  {
    id: "err-2",
    topicName: "Eletrodinâmica (Circuitos Elétricos)",
    area: "Ciências da Natureza",
    category: "Erro Conceitual",
    questionContext: "Circuito misto com chave aberta e voltímetro ideal.",
    causeAnalysis: "Considerei que o voltímetro ideal consumia corrente do ramo paralelo.",
    correctionAction: "Lembrar que voltímetro ideal possui resistência infinita e não passa corrente por ele.",
    date: new Date().toISOString().split('T')[0],
    resolved: false
  },
  {
    id: "err-3",
    topicName: "Geometria Espacial (Sólidos e Volumes)",
    area: "Matemática",
    category: "Erro de Atenção",
    questionContext: "Cálculo do volume de um reservatório cilíndrico.",
    causeAnalysis: "Confundi o raio (3m) com o diâmetro (6m) fornecido no enunciado.",
    correctionAction: "Sublinhar a palavra 'diâmetro' na leitura e escrever r = d/2 imediatamente no rascunho.",
    date: new Date().toISOString().split('T')[0],
    resolved: false
  },
  {
    id: "err-4",
    topicName: "Interpretação e Estrutura Textual",
    area: "Linguagens",
    category: "Erro de Interpretação",
    questionContext: "Identificação da tese implícita em tirinha da Mafalda.",
    causeAnalysis: "Marquei a alternativa que resumia apenas o último quadrinho, ignorando a ironia global.",
    correctionAction: "Buscar a alternativa que abranja a totalidade do texto verbal e não-verbal.",
    date: new Date().toISOString().split('T')[0],
    resolved: true
  }
];

export const defaultFiveStepSessions: FiveStepSession[] = [
  {
    id: "sess-1",
    topicId: "nat-bio-1",
    topicName: "Ecologia e Relações Ecológicas",
    date: new Date().toISOString().split('T')[0],
    feynmanNotes: "Ecologia estuda os ecossistemas. Relações podem ser harmônicas ou desarmônicas, intra ou interespecíficas...",
    step3Correct: 9,
    step4Correct: 9,
    step5Correct: 18,
    passedValidation: true,
    promotedLevel: 5
  }
];

export const defaultWeeklySchedule = [
  {
    dayId: 'seg',
    dayName: 'Segunda-feira',
    shortName: 'SEG',
    tasks: [
      { id: 'sch-seg-1', time: '08:00 - 10:00', subject: 'Biologia', topic: 'Citologia & Organelas', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-seg-2', time: '10:15 - 12:00', subject: 'Matemática', topic: 'Razão, Proporção & Regra de 3', area: 'Matemática', completed: false },
      { id: 'sch-seg-3', time: '14:00 - 16:00', subject: 'Química', topic: 'Estequiometria Fundamental', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-seg-4', time: '16:15 - 17:30', subject: 'Redação', topic: 'Estruturação da Introdução', area: 'Redação', completed: false }
    ]
  },
  {
    dayId: 'ter',
    dayName: 'Terça-feira',
    shortName: 'TER',
    tasks: [
      { id: 'sch-ter-1', time: '08:00 - 10:00', subject: 'Física', topic: 'Eletrodinâmica & Leis de Ohm', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-ter-2', time: '10:15 - 12:00', subject: 'História', topic: 'Brasil Colônia & Economia Açucareira', area: 'Ciências Humanas', completed: false },
      { id: 'sch-ter-3', time: '14:00 - 16:00', subject: 'Matemática', topic: 'Porcentagem & Juros Simples/Compostos', area: 'Matemática', completed: false },
      { id: 'sch-ter-4', time: '16:15 - 17:30', subject: 'Anki Flashcards', topic: 'Revisão de Biologia & Química', area: 'Macetes & Estratégia', completed: false }
    ]
  },
  {
    dayId: 'qua',
    dayName: 'Quarta-feira',
    shortName: 'QUA',
    tasks: [
      { id: 'sch-qua-1', time: '08:00 - 10:00', subject: 'Biologia', topic: 'Ecologia & Relações Ecológicas', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-qua-2', time: '10:15 - 12:00', subject: 'Geografia', topic: 'Geografia Física & Climatologia', area: 'Ciências Humanas', completed: false },
      { id: 'sch-qua-3', time: '14:00 - 16:00', subject: 'Química', topic: 'Química Orgânica & Funções', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-qua-4', time: '16:15 - 17:30', subject: 'Linguagens', topic: 'Interpretação e Funções da Linguagem', area: 'Linguagens', completed: false }
    ]
  },
  {
    dayId: 'qui',
    dayName: 'Quinta-feira',
    shortName: 'QUI',
    tasks: [
      { id: 'sch-qui-1', time: '08:00 - 10:00', subject: 'Física', topic: 'Cinemática Escalar & MUV', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-qui-2', time: '10:15 - 12:00', subject: 'Matemática', topic: 'Geometria Plana (Áreas & Triângulos)', area: 'Matemática', completed: false },
      { id: 'sch-qui-3', time: '14:00 - 16:00', subject: 'Filosofia/Sociologia', topic: 'Contratualismo & Iluminismo', area: 'Ciências Humanas', completed: false },
      { id: 'sch-qui-4', time: '16:15 - 18:00', subject: 'Redação', topic: 'Escrita de Redação Completa (30 Linhas)', area: 'Redação', completed: false }
    ]
  },
  {
    dayId: 'sex',
    dayName: 'Sexta-feira',
    shortName: 'SEX',
    tasks: [
      { id: 'sch-sex-1', time: '08:00 - 10:00', subject: 'Biologia', topic: 'Genética: 1ª Lei de Mendel', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-sex-2', time: '10:15 - 12:00', subject: 'Química', topic: 'Eletroquímica (Pilhas & Eletrólise)', area: 'Ciências da Natureza', completed: false },
      { id: 'sch-sex-3', time: '14:00 - 16:00', subject: 'Matemática', topic: 'Função do 1º e 2º Grau (Gráficos)', area: 'Matemática', completed: false },
      { id: 'sch-sex-4', time: '16:15 - 17:30', subject: 'Banco de Erros', topic: 'Revisão Semanal das Questões Erradas', area: 'Macetes & Estratégia', completed: false }
    ]
  },
  {
    dayId: 'sab',
    dayName: 'Sábado',
    shortName: 'SÁB',
    tasks: [
      { id: 'sch-sab-1', time: '08:00 - 13:00', subject: 'Simulado ENEM', topic: 'Simulado de Prova Completa (Dia 1 ou Dia 2)', area: 'Macetes & Estratégia', completed: false },
      { id: 'sch-sab-2', time: '14:30 - 17:00', subject: 'Análise de Simulado', topic: 'Correção Comentada & Registro de Erros', area: 'Macetes & Estratégia', completed: false }
    ]
  },
  {
    dayId: 'dom',
    dayName: 'Domingo',
    shortName: 'DOM',
    tasks: [
      { id: 'sch-dom-1', time: '09:00 - 11:00', subject: 'Revisão Ativa', topic: 'Sessão Espaçada Anki Flashcards', area: 'Macetes & Estratégia', completed: false },
      { id: 'sch-dom-2', time: '11:00 - 12:00', subject: 'Planejamento Semanal', topic: 'Ajuste de Metas para a Próxima Semana', area: 'Macetes & Estratégia', completed: false }
    ]
  }
];


