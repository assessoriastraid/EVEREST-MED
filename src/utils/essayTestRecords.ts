import type { StudyData } from "../hooks/useStudyData";
import { dateKey, parseStudyDate } from "./dates";
import { numberedEssays, type EssayError, type NumberedEssay } from "./essays";

type Sample = Pick<NumberedEssay, "theme" | "scores" | "feedback" | "notes" | "partNotes" | "strengths" | "difficulties" | "improvements" | "nextEssay"> & {
  daysAgo: number;
  errors: Omit<EssayError, "id">[];
};

const samples: Sample[] = [
  {
    daysAgo: 52,
    theme: "Insegurança alimentar nas cidades brasileiras",
    scores: [120, 120, 120, 120, 120],
    feedback: [
      "Desvios de concordância e de pontuação aparecem em mais de um período.",
      "O tema é reconhecido, mas a introdução não desenvolve o contexto urbano.",
      "O texto enumera causas sem explicar como afetam o acesso aos alimentos.",
      "Os conectivos dão continuidade ao texto, mas repetem a mesma relação.",
      "A proposta cita o poder público, com pouca indicação de como agir.",
    ],
    errors: [
      { categoryId: "context", competence: 1, part: "intro" },
      { categoryId: "depth", competence: 2, part: "d1" },
      { categoryId: "grammar", competence: 0, part: "d2" },
      { categoryId: "cohesion", competence: 3, part: "d2" },
      { categoryId: "intervention-2", competence: 4, part: "conclusion" },
    ],
    partNotes: {
      intro: "Situar por que preço e distância aos mercados tornam o acesso desigual.",
      d1: "Demonstrar a relação entre renda disponível e escolhas alimentares.",
      d2: "Revisar concordância e substituir a sequência de conectivos repetidos.",
      conclusion: "Indicar como os municípios podem ampliar o acesso em bairros periféricos.",
    },
    notes: "O texto permanece dentro do tema, mas precisa desenvolver as relações de causa e consequência.",
    strengths: "Recorte brasileiro claro e dois fatores identificados.",
    difficulties: "Aprofundar os argumentos e explicar o meio de execução da proposta.",
    improvements: "Trocar afirmações genéricas por exemplos que ajudem a explicar o mecanismo.",
    nextEssay: "Esboçar a tese, os dois encadeamentos causais e a intervenção antes de escrever.",
  },
  {
    daysAgo: 37,
    theme: "Desinformação nas redes sociais e educação midiática",
    scores: [160, 160, 120, 160, 160],
    feedback: [
      "Há bom domínio da escrita formal, com uma vírgula separando sujeito e verbo.",
      "A referência à educação midiática é pertinente, mas o uso de um autor ficou decorativo.",
      "O texto explica a circulação das notícias, porém desenvolve pouco os incentivos das plataformas.",
      "A progressão é clara, apesar de um conector impreciso no segundo desenvolvimento.",
      "A proposta tem agente, ação e meio, mas o detalhamento da avaliação é vago.",
    ],
    errors: [
      { categoryId: "punctuation", competence: 0, part: "d1" },
      { categoryId: "unproductive-repertoire", competence: 1, part: "d1" },
      { categoryId: "depth", competence: 2, part: "d2" },
      { categoryId: "cohesion", competence: 3, part: "d2" },
      { categoryId: "intervention-4", competence: 4, part: "conclusion" },
    ],
    partNotes: {
      intro: "A tese delimita o problema e anuncia os dois fatores discutidos.",
      d1: "Mostrar como a referência citada explica a verificação de fontes.",
      d2: "Diferenciar o incentivo econômico da facilidade de compartilhamento.",
      conclusion: "Detalhar como medir a efetividade das atividades de educação midiática.",
    },
    notes: "A estrutura é clara, com espaço para tornar o repertório mais produtivo.",
    strengths: "Tese explícita e intervenção compatível com o problema.",
    difficulties: "Integrar o repertório ao raciocínio em vez de apenas nomear uma fonte.",
    improvements: "Explicar a função de cada referência e revisar a pontuação de períodos longos.",
    nextEssay: "Vincular cada referência a uma afirmação que ela ajude a demonstrar.",
  },
  {
    daysAgo: 21,
    theme: "Barreiras à acessibilidade no transporte coletivo",
    scores: [120, 160, 160, 120, 120],
    feedback: [
      "Períodos extensos provocam erros de pontuação que prejudicam a clareza.",
      "O tema é compreendido, com exemplo pertinente de infraestrutura urbana.",
      "O argumento sobre manutenção é coerente, mas uma ideia se repete sem avançar.",
      "Algumas retomadas pronominais deixam dúvida sobre o referente.",
      "A ação e o agente são identificáveis, mas a proposta não explicita a finalidade.",
    ],
    errors: [
      { categoryId: "punctuation", competence: 0, part: "d1" },
      { categoryId: "repertoire", competence: 1, part: "intro" },
      { categoryId: "repetition", competence: 2, part: "d2" },
      { categoryId: "cohesion", competence: 3, part: "d2" },
      { categoryId: "intervention-3", competence: 4, part: "conclusion" },
    ],
    partNotes: {
      intro: "Distinguir o direito de acesso da existência efetiva de veículos adaptados.",
      d1: "Separar os exemplos em períodos mais curtos e explicitar a causa do problema.",
      d2: "Remover a repetição sobre manutenção e explicar o impacto na autonomia.",
      conclusion: "Explicitar que a fiscalização deve reduzir interrupções de deslocamentos.",
    },
    notes: "O recorte melhora, mas a coesão e a intervenção reduziram a nota.",
    strengths: "Argumentos ligados a situações concretas de mobilidade.",
    difficulties: "Manter referentes claros e evitar períodos longos demais.",
    improvements: "Conferir a finalidade da proposta e ligar cada parágrafo a um argumento distinto.",
    nextEssay: "Reservar a revisão final para pontuação, referentes e elementos da intervenção.",
  },
  {
    daysAgo: 8,
    theme: "Prevenção do descarte irregular de lixo eletrônico",
    scores: [160, 200, 160, 160, 160],
    feedback: [
      "Há desvios pontuais de concordância, sem prejuízo relevante da leitura.",
      "A proposta temática é plenamente atendida com repertório jurídico produtivo.",
      "A relação entre logística e descarte é consistente, mas o efeito local admite aprofundamento.",
      "A progressão funciona, embora um conectivo indique oposição quando há adição.",
      "A intervenção é completa em seus elementos principais, com detalhamento breve.",
    ],
    errors: [
      { categoryId: "grammar", competence: 0, part: "d1" },
      { categoryId: "depth", competence: 2, part: "d2" },
      { categoryId: "cohesion", competence: 3, part: "d2" },
      { categoryId: "intervention-4", competence: 4, part: "conclusion" },
    ],
    partNotes: {
      intro: "O contexto legislativo prepara a tese sem desviar do problema.",
      d1: "Conferir a concordância nas enumerações sobre logística reversa.",
      d2: "Explicar como a ausência de pontos de coleta afeta o comportamento local.",
      conclusion: "Detalhar a frequência e os responsáveis pelo acompanhamento dos pontos de entrega.",
    },
    notes: "O repertório sustenta a tese e a proposta responde aos problemas desenvolvidos.",
    strengths: "Uso produtivo da legislação e organização causal.",
    difficulties: "Aprofundar as consequências locais e detalhar o acompanhamento da ação.",
    improvements: "Revisar conectivos e indicar como a execução será acompanhada.",
    nextEssay: "Manter o repertório produtivo e incluir um mecanismo verificável de acompanhamento.",
  },
  {
    daysAgo: 0,
    theme: "Adaptação das cidades a eventos climáticos extremos",
    scores: [200, 200, 160, 160, 200],
    feedback: [
      "A escrita formal se mantém consistente ao longo de todo o texto.",
      "A tese responde ao recorte e o repertório sobre planejamento urbano sustenta a análise.",
      "Os argumentos são independentes, mas faltou detalhar um efeito nas áreas mais vulneráveis.",
      "A transição entre os argumentos é clara, com uma retomada pontualmente imprecisa.",
      "A intervenção apresenta agente, ação, meio, finalidade e detalhamento coerentes.",
    ],
    errors: [
      { categoryId: "depth", competence: 2, part: "d2" },
      { categoryId: "cohesion", competence: 3, part: "d2" },
    ],
    partNotes: {
      intro: "A contextualização conecta o risco climático às escolhas de planejamento.",
      d1: "O parágrafo explica como alertas e infraestrutura de drenagem se complementam.",
      d2: "Nomear o referente da retomada e desenvolver o impacto sobre áreas vulneráveis.",
      conclusion: "A articulação de agentes e ações responde aos dois argumentos.",
    },
    notes: "A redação apresenta tese, desenvolvimento e intervenção consistentes.",
    strengths: "Repertório integrado à tese e intervenção completa.",
    difficulties: "Aprofundar efeitos indiretos sem alongar demais o segundo desenvolvimento.",
    improvements: "Especificar referentes e usar um exemplo de impacto nas áreas de maior risco.",
    nextEssay: "Repetir o planejamento prévio e revisar as transições entre os argumentos.",
  },
];

export function addEssayTestRecords(data: StudyData, today = dateKey()): StudyData {
  if (data.essays?.some((row) => row.testSample)) return data;
  const records = numberedEssays(data.essays);
  const numbers = new Map(records.map((row) => [row.id, row.number]));
  const existing = (data.essays ?? []).map((row) => {
    const number = numbers.get(row.id);
    return row.number === number ? row : { ...row, number };
  });
  const next = records.reduce((number, row) => Math.max(number, row.number + 1), data.essaySettings?.nextNumber ?? 1);
  const batch = samples.map(({ daysAgo, errors, ...fields }, index): NumberedEssay => {
    const date = parseStudyDate(today);
    date.setDate(date.getDate() - daysAgo);
    const id = crypto.randomUUID();
    return {
      ...fields,
      id,
      number: next + index,
      date: dateKey(date),
      theme: `[Teste] ${fields.theme}`,
      errors: errors.map((error, position) => ({ ...error, id: `${id}-${position + 1}` })),
      testSample: true,
    };
  });
  return { ...data, essays: [...existing, ...batch] };
}

export function removeEssayTestRecords(data: StudyData): StudyData {
  const ids = new Set(data.essays?.filter((row) => row.testSample).map((row) => row.id));
  if (!ids.size) return data;
  return {
    ...data,
    essays: data.essays?.filter((row) => !ids.has(row.id)),
    assessments: data.assessments?.map((row) => row.essayId && ids.has(row.essayId) ? { ...row, essayId: undefined } : row),
  };
}
