# Everest Med

Aplicativo de estudos em React e TypeScript. Inclui início, matérias, sessão de foco, trilha, desempenho, simulados, banco de erros, conquistas e planejamento.

## Desenvolvimento

Requer Node.js 22 ou superior.

```sh
npm ci
npm run dev
```

Abra `http://localhost:3000`. Os dados locais ficam em `study_data.json`. A avaliação opcional por IA aparece somente quando `GEMINI_API_KEY` está definida em `.env.local` ou no ambiente.

## Verificação e builds

```sh
npm run lint
npm run build
npm run build:hosted
```

O build local gera o frontend e o servidor Express. O build hospedado gera `dist/server/index.js`, um Worker com os arquivos do frontend incorporados. `.openai/hosting.json` mantém a identidade do Site e o binding R2 `BUCKET`. A publicação usa o mesmo bucket e preserva os estudos já salvos.

O salvamento mantém a ordem das alterações e informa falhas de conexão. Registros, preferências e progresso da trilha ficam no mesmo conjunto de dados. O backup preserva campos antigos de redação e flashcards, embora essas páginas tenham sido removidas.
