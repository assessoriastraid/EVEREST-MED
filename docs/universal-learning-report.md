# EVEREST — arquitetura universal de aprendizagem

## Alterações realizadas

- Cada jornada tem uma configuração versionada com modalidade, modelo, identificador estável, áreas, módulos, nomes, critérios, indicadores e estado próprios. Modelos iniciais cobrem ENEM, outros exames e habilidades; modelos pessoais podem ser salvos e reutilizados sem transferir valores de progresso.
- A aba **Usuário** contém o Gerenciamento de Aprendizagem: objetivos, modelos, estrutura, módulos, nomenclaturas, metas, personalização e dados. A criação segue sete etapas. Áreas, dez pilares iniciais, subpilares, conteúdos e competências podem ser editados. Edições que mudariam a identidade de conteúdos com histórico vinculado são recusadas.
- Provas e habilidades usam registros de evidência tipados. Pontuações só são comparadas dentro do mesmo tipo, área e escala. Indicadores manuais não são inventados; o domínio de conteúdo e o IPC continuam dependendo da validação PAC. Módulos inativos saem da navegação e seus dados permanecem salvos.
- O ENEM mantém o catálogo, as telas e os cálculos anteriores. A configuração ENEM usa o identificador do modelo, e as metas editadas no formulário original ou no novo gerenciamento são sincronizadas. O painel de análises respeita os módulos ativos.
- Estrutura e configuração de uma jornada são salvas no mesmo registro de conta. A API mantém a consulta limitada ao usuário autenticado e exige a versão lida (`If-Match`) antes de gravar, evitando uma substituição silenciosa entre abas.

## Arquivos principais

| Parte | Arquivos |
| --- | --- |
| Modelos, migração e evidências | `src/utils/learningGoals.ts`, `src/utils/learningEvidence.ts`, `src/utils/learningMetricValues.ts`, `src/utils/enemGoalSync.ts`, `src/hooks/useStudyData.ts` |
| Interface de configuração | `src/components/LearningGoalWizard.tsx`, `src/components/LearningManagement.tsx`, `src/components/KnowledgeManagement.tsx`, `src/components/MetricConfigurationEditor.tsx`, `src/components/GoalSpecificSettings.tsx` e os CSS correspondentes |
| Telas e navegação | `src/App.tsx`, `src/components/ApplicationShell.tsx`, `src/components/UniversalLearningViews.tsx`, `src/components/HoursLog.tsx`, `src/components/AnalyticsView.tsx`, `src/components/AscentOverview.tsx`, `src/components/UserJourney.tsx` |
| Armazenamento e segurança | `shared/everests.ts`, `api/study-data.ts`, `src/utils/restoreMedicine.ts` |
| Testes | `tests/enem-goal-sync.test.ts`, `tests/learning-account-migration.test.ts`, `tests/learning-goals.test.ts`, `tests/learning-evidence.test.ts`, `tests/learning-metrics.test.ts`, `tests/study-data.test.ts` |

## Migração e reversão

O estado continua no JSON da tabela `study_states`; não há SQL nem exclusão de tabela ou registro. A leitura de uma jornada antiga acrescenta `learningGoal` em memória e preserva seu `id` e histórico; uma abertura isolada não salva a migração. A primeira gravação explícita usa o ETag da leitura. Modelos pessoais são armazenados no nível da conta; evidências novas, dentro da jornada. Consulte [universal-learning-migration.md](universal-learning-migration.md) para detalhes, backup e reversão. Nenhuma migração foi executada em produção nesta implementação.

## Validação

- `npm run lint` e `npm run build`.
- `node --import tsx --test tests/*.test.ts`: 66 testes, incluindo regras PAC preexistentes, isolamento, migração e conflito de versão.
- Navegador Chromium com sessão/API simuladas: criação de prova e habilidade, modelo pessoal, resultado pontuado e dashboard, indicador manual, módulos ocultos após recarga e jornada ENEM antiga em larguras de 390, 768 e 1280 px.

## Limites e verificações de implantação

- Os testes locais usam API simulada. A política RLS, o fluxo de autenticação e a gravação com dados reais precisam de verificação em um ambiente de implantação antes da liberação.
- O preview automático da Vercel usa o mesmo projeto Supabase do aplicativo principal; utilize somente uma conta descartável para verificar ações de gravação.
- A permissão existente de Redações continua separada da configuração visual do módulo. Habilitá-lo em uma jornada não concede acesso ao recurso.
- O aviso de chunk JavaScript acima de 500 kB permanece na compilação. O carregamento funciona, mas a divisão do pacote pode ser otimizada depois.
- Os demais modelos são estruturas editáveis; nenhum conteúdo programático oficial foi presumido.
