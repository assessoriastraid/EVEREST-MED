# Migração para objetivos universais

## Armazenamento

Cada registro de `study_states.data.everests[]` continua com o mesmo `id`, `objective` e `data`. A configuração nova fica em `data.learningGoal` com `version: 1`; evidências genéricas ficam em `data.learningRecords`. Modelos salvos ficam em `data.customTemplates`, no nível da conta. Não há alteração de tabela, chave, política RLS ou histórico do PAC.

Ao carregar uma conta antiga, o cliente cria a configuração em memória. Abrir a jornada não grava a migração automaticamente; a próxima ação explícita de salvamento envia o resultado com o ETag lido. A recuperação de uma ação PAC ou exclusão de jornada pendente ainda conclui o salvamento já solicitado pelo usuário. A jornada legada de id `medicina`, ou uma jornada com marcadores reais do ENEM, recebe o modelo `enem`. O nome textual do objetivo não determina o modelo. O catálogo ENEM é restaurado somente quando o id de modelo é `enem` e a marca de catálogo ainda não está presente. A operação conserva os registros já cadastrados.

O modelo `enem` mantém `mockTests`, `assessments`, `essays`, `questionHistory`, `errorBank`, `fiveStepSessions`, `pillarsData`, metas e progressão existentes. Modelos genéricos não recebem conteúdo programático presumido. Modelos personalizados copiam somente estrutura e critérios; registros e valores atuais não passam para o novo objetivo. A edição de estrutura e configuração é enviada em uma única gravação versionada.

## Segurança e publicação

`/api/study-data` continua a consultar o usuário autenticado e filtrar `study_states` por `user_id`. Uma gravação exige `If-Match`, inclusive a primeira (`"new"`), para evitar a substituição silenciosa de dados de outra aba. A permissão existente do módulo de Redações continua em `journey_modules`. Ativar o módulo na configuração do objetivo não concede essa permissão.

Nenhum SQL destrutivo é necessário. A publicação pode ser revertida para a versão anterior do aplicativo, pois os campos novos são opcionais e os campos antigos não foram removidos. O preview da Vercel usa o mesmo projeto Supabase configurado no código; teste apenas com uma conta descartável até existir um backend de homologação. Antes de publicar, exporte um backup da conta. Na reversão, não apague `learningGoal`, `learningRecords` nem `customTemplates`; a versão antiga ignora os campos desconhecidos, mas não apresenta as jornadas genéricas corretamente.

## Verificações

Execute `npm run lint`, `node --import tsx --test tests/*.test.ts` e `npm run build`. Teste uma jornada antiga ENEM, um novo objetivo de prova e um novo objetivo de habilidade. Confira criação, alternância, recarga, módulos, pontuação em escalas comparáveis e telas de 390, 768 e 1280 px. Os testes automatizados de API usam respostas simuladas; a política RLS e a permissão de Redações precisam ser verificadas no ambiente de implantação antes de liberar o recurso a usuários.
