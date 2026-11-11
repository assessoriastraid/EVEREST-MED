const fs = require('fs');
let content = fs.readFileSync('src/components/PillarsView.tsx', 'utf8');

// We want to add level 11 to all 6 areas.
const level11 = {
  "Matemática": `{ level: 11, title: "Mestre ENEM", desc: "Acima de 900+ pontos. Domínio completo sobre pegadinhas e TRI." }`,
  "Ciências da Natureza": `{ level: 11, title: "Mestre ENEM", desc: "Conhecimento avançado e integrado das três áreas." }`,
  "Ciências Humanas": `{ level: 11, title: "Mestre ENEM", desc: "Domínio histórico e sociológico pleno para os distratores." }`,
  "Linguagens": `{ level: 11, title: "Mestre ENEM", desc: "Gabarito ou quase gabarito com leitura relâmpago." }`,
  "Redação": `{ level: 11, title: "Mestre ENEM", desc: "Redação 1000 com fluidez, vocabulário culto e repertório infalível." }`,
  "Inglês": `{ level: 11, title: "Mestre ENEM", desc: "Fluência em leitura e análise contextual rápida." }`
};

for (const [area, obj] of Object.entries(level11)) {
  const regex = new RegExp(`("${area}":\\s*\\[[\\s\\S]*?)(  \\])`, 'g');
  content = content.replace(regex, `$1    ,\n    ${obj}\n$2`);
}

// Replace "Os 10 Pilares" with "Os 11 Pilares"
content = content.replace(/Os 10 Pilares/g, 'Os 11 Pilares');
content = content.replace(/10 níveis/g, '11 níveis');
content = content.replace(/Nível 1 ao 10/g, 'Nível 1 ao 11');

fs.writeFileSync('src/components/PillarsView.tsx', content);
