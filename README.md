# EVERWESTY

Aplicação React, TypeScript e Vite para jornadas de aprendizagem. Kevin Zenark Nicolau Barbosa idealizou a Montanha do Lapso Cognitivo. A API de produção roda na Vercel e usa a sessão do Supabase para acessar a linha privada de cada usuário em `public.study_states`. A escrita condicional por ETag impede que uma aba desatualizada sobrescreva outra.

## Executar e verificar

Use Node 22. O servidor Express de desenvolvimento utiliza os mesmos handlers autenticados da Vercel. Use uma conta de teste para operações de escrita.

```sh
npm ci
npm run build:hosted
npm run lint
npx tsx --test tests/journey.test.ts
npm run build
npm run dev
```

O build hospedado acima gera os arquivos referenciados pelo Worker legado durante a verificação de tipos. O endereço de desenvolvimento é http://localhost:3000. O deploy Vercel usa o build Vite. O Worker e o bucket do antigo site possuem um ciclo de publicação independente.

## Configurar o Supabase e publicar

1. Aplique `supabase/migrations/20261129_journey_access.sql` ao banco que já contém `study_states` com RLS por proprietário. A migração é transacional e pode ser reaplicada. Ela cria o vínculo do único administrador, os módulos por jornada, o histórico de versões e a proteção dos dados do módulo de redações.
2. Identifique o UUID da conta autorizada do proprietário em Authentication → Users. Em sessão administrativa do banco, insira esse UUID em `public.everwesty_owner(user_id)`. A chave primária singleton admite apenas um proprietário. A interface não concede esse papel.
3. Em Authentication → Sign In / Providers, desative **Allow new users to sign up**. Configure Site URL e as URLs de redirecionamento para o domínio aprovado. Confira os modelos e a entrega de e-mail de convite e recuperação.
4. Configure **SUPABASE_SERVICE_ROLE_KEY** como segredo de servidor na Vercel para o gerenciamento de contas. O código utiliza esse segredo exclusivamente na rota administrativa. A leitura e escrita das jornadas utiliza a chave publicável e o JWT individual.
5. Teste em preview com duas contas autorizadas e o proprietário. Após conferir as regras e os dados históricos, integre a branch à principal para publicar no projeto Vercel existente.

## Decisões e parâmetros provisórios

- As jornadas usam o armazenamento por conta existente. O cadastro salva um rascunho por usuário. O primeiro acesso a Medicina conserva a rotina de restauração do catálogo. Registros anteriores à medição por cronômetro mantêm o tempo desconhecido.
- Os intervalos iniciais do método são 20, 10, 10, 10 e 20 minutos. O critério inicial de validação é 80% de vinte questões inéditas. O modo rígido exige todas as vinte respostas dentro do tempo. A tentativa registra os limites utilizados.
- O IPC utiliza a última validação concluída de cada conteúdo. Uma interrupção preserva a evidência anterior. O peso inicial é um. O RDA utiliza semanas equivalentes de disponibilidade. O IVT usa uma estimativa preliminar de ciclos por complexidade, recalibrada após três conteúdos aprovados, mais avaliações planejadas e revisões agendadas com duração estimada. O IDV compara a última avaliação expressa na unidade da meta. Os resultados originais permanecem acessíveis.
- O nível de frequência aumenta nos dias 4, 7 e seguintes até o dia 31. A sequência continua acima de 33 e um descanso programado é tolerado por padrão.
- A aplicação usa a imagem da montanha já existente. Os títulos de frequência usam Cinzel e as áreas funcionais usam Geist. A abertura definitiva depende do arquivo aprovado em resolução adequada. A administração aceita um endereço HTTPS individual para a arte de cada nível. As imagens finais e a família tipográfica exata dos anexos ainda dependem dos arquivos originais.

## Estado da entrega

O navegador foi exercitado em fluxo de primeiro acesso com autenticação e persistência simuladas, incluindo importação, ciclo, recarga e navegação. A migração e as políticas foram executadas em PostgreSQL isolado, com contas de proprietário e usuário. O banco de produção e a conta pessoal do idealizador não foram modificados durante esses testes.

Ainda exigem homologação ou ampliação os filtros analíticos completos, as rubricas por habilidade e por prova, a homologação de pré-requisitos e movimentação de subpilares com catálogos reais, a modelagem de cenários do motor, os relatórios avançados de retenção e o gerenciamento de permissões de terceiros por jornada. A integração real de convites, recuperação e acesso administrativo depende da configuração acima.
