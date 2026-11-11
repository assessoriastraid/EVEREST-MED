# Reestruturação Visual Mobile-First — EVEREST MED

Reengenharia completa de UI/UX e sistema de design do EVEREST MED para proporcionar uma experiência de aplicativo nativo de iPhone (iOS), com barra inferior flutuante em cápsula, bottom sheet de ferramentas complementares, cartões de alta performance escuros com realce vermelho EVEREST, e layout 100% responsivo livre de vazamentos ou quebras em telas de 320px a desktop.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Decisões estratégicas confirmadas na entrevista de alinhamento visual com base nas referências visuais anexadas (STRAID, cápsula flutuante e dashboard dark automotivo/esportivo):

- **Barra de Navegação Inferior (Floating Pill Bar)**: Formato de cápsula flutuante escuro (`bg-zinc-950/90 backdrop-blur-xl border border-zinc-800/80 shadow-[0_8px_32px_rgba(0,0,0,0.8)]`), com o item ativo envelopado em pílula vermelha vibrante (`bg-red-600 text-white shadow-lg shadow-red-600/30`), com suporte a Safe Area do iOS (`pb-[env(safe-area-inset-bottom)]`).
- **Menu Expandido ("Mais" / Outras Ferramentas)**: Acionado pelo 5º botão da barra inferior ("Menu"), abre uma **Folha Deslizante Inferior (iOS Bottom Sheet)** com fundo escuro e desfoque vítreo (`backdrop-blur-2xl`), alça de arrasto (`drag handle`), dividida em categorias claras: *Estratégia & Método*, *Prática & Treino*, *Metas & Gamificação*, e *Configurações & Editor*.
- **Estrutura da Barra Principal (5 abas)**:
  1. `Início` (Painel Geral / Dashboard com KPIs diários e cronômetro)
  2. `Evolução` (Analytics & gráficos de rendimento)
  3. `Estudos` (Cronograma semanal de matérias e cronômetro de foco)
  4. `Simulados` (Tracker TRI, notas e metas de corte Medicina)
  5. `Menu` (Acesso rápido ao Método 1h, 10 Pilares, Banco de Erros, Redação 1000, Flashcards Anki, Recompensas e Modo Editor).
- **Dashboard Compacto Mobile**: Substituição de blocos verticais excessivamente longos por cartões modulares e compactos:
  - Header compacto de boas-vindas com contagem regressiva para o ENEM e chamas de sequência (`streak`).
  - Barra de metas rápidas (Questões de hoje, acertos %, horas estudadas).
  - Cronômetro de Foco / Pomodoro integrado em gaveta de toque rápido.
  - Grade de matérias do dia e status de revisão sem overflow.

---

## 1. Overview & Core Concept

- **O que faz**: Oferece uma estação de estudos para vestibulandos de Medicina de alta performance, agora com ergonomia e fluidez de aplicativo nativo para celular, mantendo todas as funcionalidades acadêmicas (método de 5 etapas, cálculo TRI, banco de erros categorizado, redação nota 1000 e flashcards com repetição espaçada).
- **Público-alvo**: Estudantes e vestibulandos de Medicina que realizam revisões, resolução de questões e monitoramento diário prioritariamente pelo smartphone (iPhone/Android) ou tablet/laptop.
- **Valor central**: Eliminar atrito de leitura, eliminar qualquer barra de rolagem horizontal acidental, padronizar a tipografia em escala coesa e fornecer alcance confortável com o polegar (Thumb Zone) em todas as telas.

---

## 2. User Experience & Visual Design

### Paleta & Tokens Visuais (Design System EVEREST Dark)
- **Canvas Principal**: Preto profundo (`#09090b` / `bg-zinc-950`).
- **Superfícies & Cartões**: Grafite acetinado (`#121215` / `bg-zinc-900/80` com bordas sutis `border-zinc-800/80`).
- **Acento Primário**: Vermelho EVEREST (`#dc2626` / `bg-red-600`, hover `#b91c1c`, bordas `#ef4444/30`).
- **Cores Semânticas**:
  - *Sucesso & Metas*: Verde esmeralda (`#10b981`).
  - *Atenção & Recompensas*: Âmbar (`#f59e0b`).
  - *Metadados e Legendas*: Cinza neutro (`#a1a1aa` / `text-zinc-400`).
- **Tipografia**: Sistema de tipografia limpo e moderno com `Plus Jakarta Sans` / `Inter`, com números tabulares (`tabular-nums`) para cronômetros, pontuações TRI e contadores de questões.
- **Regra de Pílulas e Metadados (Anti-Slop)**: Metadados renderizados com separadores tipográficos limpos (`·` ou `/`), sem caixas de pílula estáticas repetitivas. Pílulas visuais são reservadas estritamente para estados interativos e a navegação ativa.

### Top Bar & Bottom Bar (Ergonomia Mobile)
- **Top Bar Compacta (Mobile)**:
  - Altura máxima: 56px (`sticky top-0 z-30`).
  - Logotipo EVEREST MED refinado com emblema da caveira rubra e botão de sincronização em nuvem discreto.
- **Floating Bottom Pill Bar**:
  - Flutuando a 16px da borda inferior com margem lateral para efeito cápsula.
  - Hitbox de toque $\ge 48\text{px}$ por botão para toque confortável.
  - Animação suave com Framer Motion na transição da pílula vermelha ativa.
- **Bottom Sheet de Ferramentas**:
  - Animação de subida (`slide-up`) com backdrop com desfoque e fecho com swipe/clique fora.
  - Grid de 2 colunas com cartões táteis para cada ferramenta (com contadores de pendências ou atalhos diretos).

---

## 3. Auditoria e Correção de Overflow por Módulo

1. **Dashboard & Estatísticas**:
   - Resolução de números que quebravam em telas de 360px a 390px (uso de `minmax(0, 1fr)`, `truncate` inteligente e `clamp()`).
   - Adaptação dos gráficos Recharts para containers flexíveis com `ResponsiveContainer width="100%" minHeight={200}`.
2. **Método 1h & 10 Pilares**:
   - Cards de etapas com altura auto-ajustável e sem textos sobrepostos.
   - Cronômetro com botões de tamanho de toque acessível (mínimo 44px).
3. **Banco de Erros**:
   - Filtros de área e categoria adaptados com rolagem horizontal suave (`overflow-x-auto no-scrollbar`) ou chips funcionais.
   - Formulário de novo erro com inputs adequados ao teclado virtual do iOS.
4. **Simulados & TRI**:
   - Tabela e cards de notas formatados em cartões expansíveis no mobile (evitando quebra de tabelas largas).
5. **Redação 1000 & Flashcards**:
   - Flip card tátil do flashcard com gestos e botões de classificação Leitner de toque amplo.
   - Editor de texto da redação com teclado sem empurrar a barra inferior para cima de forma quebrada.

---

## 4. Technical Architecture & Component Hierarchy

```
┌─────────────────────────────────────────────────────────────┐
│                       App.tsx (Root)                        │
│  - State: topics, mockTests, essays, flashcards, schedule   │
│  - Global Sync: SQLite/JSON backend proxy routes            │
├─────────────────────────────────────────────────────────────┤
│  Top Bar (EverestHeader)                                    │
│  - Logo EVEREST MED + Cloud Sync Status                     │
├─────────────────────────────────────────────────────────────┤
│  Main Viewport (Padding-bottom compensando a barra)         │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Active View (Dashboard / Analytics / Subjects / etc.) │  │
│  │ - Responsive Grid (1 col mobile -> 2-3 col desktop)  │  │
│  │ - Compact Stat Cards (tabular-nums)                   │  │
│  │ - Zero Horizontal Overflow Guarantee                  │  │
│  └───────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│  Floating Pill Bar (MobileBottomNav)                        │
│  [ Início ]  [ Evolução ]  [ Estudos ]  [ Simulados ] [Menu]│
├─────────────────────────────────────────────────────────────┤
│  iOS Bottom Sheet (ExpandedMenuDrawer)                      │
│  - Overlay Backdrop Blur                                    │
│  - Drag Handle                                              │
│  - Categorized Cards: Método 1h, Pilares, Erros, Redação,   │
│    Flashcards, Recompensas, Editor                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. Plano de Execução em Fases

1. **Fase 1: Design System & Componentes de Navegação Mobile**:
   - Criação do componente `MobileBottomNav.tsx` com estilo cápsula flutuante e relevo suave.
   - Criação do componente `MobileMenuDrawer.tsx` com gaveta deslizante inferior categorizada.
   - Atualização do `Navigation.tsx` para chavear harmoniosamente entre a barra desktop limpa e a experiência mobile.
2. **Fase 2: Reformulação do Dashboard Principal**:
   - Compactar bloco de boas-vindas e contagem regressiva para caber na primeira dobra do celular.
   - Criar grade responsiva de métricas com números tabulares e hierarquia nítida.
   - Organizar seção de matérias do dia e metas rápidas.
3. **Fase 3: Auditoria e Refatoração de Telas Secundárias**:
   - Ajustar `AnalyticsView`, `MockTestTracker`, `ErrorBankView`, `EssayStudio`, `FlashcardsApp`, `StudyMethodView` e `PillarsView` com a mesma gramática visual escura com toques vermelhos.
   - Garantir área de toque de 44px em todos os botões e formulários.
4. **Fase 4: Verificação de Build & Validação**:
   - Executar `compile_applet` para assegurar integridade de tipos TypeScript e compilação sem falhas.
   - Testar quebras de layout em resoluções de 320px, 375px, 390px, 430px e desktop.
