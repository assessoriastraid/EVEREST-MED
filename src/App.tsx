import { ImportCurriculum } from "./components/ImportCurriculum";
import { questionEntries } from "./utils/journey";
import React, { lazy, Suspense, useEffect, useReducer, useState } from "react";
import { ApplicationShell } from "./components/ApplicationShell";

import { useStudyData } from "./hooks/useStudyData";
import type { StudyData } from "./hooks/useStudyData";
import { MethodParameters } from "./components/MethodParameters";
import { AdminUsers } from "./components/AdminUsers";
import { JourneyPortal } from "./components/JourneyPortal";
import { useJourneyAccess } from "./components/JourneyAccess";
import { Protocol } from "./components/Protocol";
import { Overview } from "./components/AscentOverview";
import { CalendarPlanner } from "./components/CalendarPlanner";
import {
  Essays,
  Assessments,
  Reviews,
} from "./components/JourneyRecords";
import { QuestionsTrackerModule } from "./components/QuestionsTrackerModule";
import { Modal } from "./components/ui/WorkspaceUI";

import { dateKey } from "./utils/dates";
import { pacDurations, studyContentKey, type PacAction } from "./utils/pac";
import { masteryEvidence } from "./utils/retention";
import {
  initialWorkspaceHistory,
  workspaceHistory,
  type PillarsPanel,
} from "./utils/workspaceHistory";
import { AuthGate } from "./components/AuthGate";
import { supabase } from "./lib/supabase";
import type {
  ActiveTab,
  StudyTopic,
  StudyArea,
  FiveStepSession,
} from "./types";
const SubjectTracker = lazy(() =>
  import("./components/SubjectTracker").then((m) => ({
    default: m.SubjectTracker,
  })),
);
const PillarsView = lazy(() =>
  import("./components/PillarsView").then((m) => ({ default: m.PillarsView })),
);
const AnalyticsView = lazy(() =>
  import("./components/AnalyticsView").then((m) => ({
    default: m.AnalyticsView,
  })),
);
const ErrorBankView = lazy(() =>
  import("./components/ErrorBankView").then((m) => ({
    default: m.ErrorBankView,
  })),
);
const RewardsView = lazy(() =>
  import("./components/RewardsView").then((m) => ({
    default: m.RewardsView,
  })),
);
const ControlPanel = lazy(() =>
  import("./components/ControlPanel").then((m) => ({
    default: m.ControlPanel,
  })),
);
const moduleTitles: Partial<Record<ActiveTab, { title: string; description: string }>> = {
  calendar: { title: "Calendário", description: "Organize o ritmo da sua jornada." },
  questions: { title: "Questões", description: "Registre prática e acertos." },
  essays: { title: "Redações", description: "Treine e acompanhe sua escrita." },
  mocks: { title: "Simulados", description: "Meça sua evolução em prova." },
  reviews: { title: "Revisões", description: "Mantenha o conteúdo vivo." },
  admin: { title: "Administrador", description: "Gerencie acesso e módulos." },
  subjects: { title: "Conteúdos", description: "Organize sua base de estudo." },
};

function masteredContent(data: StudyData) {
  const evidence = masteryEvidence(data);
  return new Set(data.topics.filter((topic) => evidence.get(topic.id))
    .map((topic) => studyContentKey(topic.subjectName, topic.name)));
}

function AppContent({
  userId,
  onReady,
}: {
  userId: string;
  onReady: (userId: string) => void;
}) {
  const {
    account,
    setDraft,
    selectEverest,
    createEverest,
    completeEverestSetup,
    editEverestSetup,
    update,
    updatePac,
    save,
    replace,
    isSaving,
    conflict,
    loadError,
    saveError,
    retryLoad,
  } = useStudyData();
  const [choosing, setChoosing] = useState(true);
  const [backupOpen, setBackupOpen] = useState(false);
  const active = account?.everests.find(({ id }) => id === account.activeId);
  const ready = !!account || !!loadError;
  useEffect(() => {
    if (ready) onReady(userId);
  }, [ready, onReady, userId]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [choosing, active?.id]);
  if (loadError)
    return (
      <div className="page-loading">
        <h1>Vamos tentar de novo?</h1>
        <p role="alert">{loadError}</p>
        <div className="button-row">
          <button className="button-primary" onClick={retryLoad}>
            Tentar novamente
          </button>
          <button
            className="button-secondary"
            onClick={() => void supabase?.auth.signOut()}
          >
            Sair e entrar novamente
          </button>
        </div>
      </div>
    );
  if (!account)
    return <div className="page-loading" role="status">Carregando seus estudos…</div>;
  const notice =
    !saveError && isSaving ? (
      <small className="save-working" role="status">
        Salvando…
      </small>
    ) : (
      saveError && (
        <div className="save-error" role="alert">
          <span>{saveError}</span>
          {!conflict && (
            <button onClick={save} disabled={isSaving}>
              Tentar salvar novamente
            </button>
          )}
        </div>
      )
    );
  if (choosing || !active)
    return (
      <main className="everest-portal">
        {notice}
        <JourneyPortal
          name={account.profileName}
          draft={account.draft}
          setupExisting={!!account.draftEverestId}
          journeys={account.everests}
          onDraft={setDraft}
          onSelect={(id) => {
            selectEverest(id);
            setChoosing(false);
          }}
          onCreate={(...args) => {
            if (account.draftEverestId)
              completeEverestSetup(account.draftEverestId, ...args);
            else createEverest(...args);
            setChoosing(false);
          }}
          onEdit={(id) => editEverestSetup(id)}
          onBackup={() => setBackupOpen(true)}
          onSignOut={() => void supabase?.auth.signOut()}
        />
        {backupOpen && active && (
          <Modal
            title={`Backup · ${active.objective}`}
            onClose={() => setBackupOpen(false)}
          >
            <Suspense fallback={null}>
              <ControlPanel
                section="backup"
                data={active.data}
                onUpdate={(change) => update(active.id, change)}
                onImport={(raw) => replace(active.id, raw)}
              />
            </Suspense>
          </Modal>
        )}
      </main>
    );
  return (
    <StudyWorkspace
      key={active.id}
      journeyId={active.id}
      name={account.profileName}
      objective={active.objective}
      data={active.data}
      update={(change) => update(active.id, change)}
      updatePac={(action) => updatePac(active.id, action)}
      replace={(raw) => replace(active.id, raw)}
      onChooseEverest={() => setChoosing(true)}
      onSignOut={() => void supabase?.auth.signOut()}
      notice={notice}
    />
  );
}

function StudyWorkspace({
  journeyId,
  name,
  objective,
  data,
  update,
  updatePac,
  replace,
  onChooseEverest,
  onSignOut,
  notice,
}: {
  journeyId: string;
  name?: string;
  objective: string;
  data: StudyData;
  update: (change: (current: StudyData) => StudyData) => void;
  updatePac: (action: PacAction) => void;
  replace: (raw: Record<string, unknown>) => void;
  onChooseEverest: () => void;
  onSignOut: () => void;
  notice: React.ReactNode;
}) {
  const [history, navigate] = useReducer(
    workspaceHistory,
    initialWorkspaceHistory,
  );
  const [calendarPlanningOpen, setCalendarPlanningOpen] = useState(false);
  const { tab: activeTab, topicId, panel } = history[history.length - 1];
  const togglePillarsPanel = (next: PillarsPanel) => {
    if (panel === next) navigate({ type: "back" });
    else navigate({ type: "open-pillar-panel", panel: next });
  };
  const setTab = (tab: ActiveTab) => {
    navigate({ type: "open", tab });
  };
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeTab]);
  const startTopic = (id: string) => {
    navigate({ type: "open", tab: "method", topicId: id });
  };
  const startSublevel = (
    name: string,
    subjectName: string,
    level: number,
    area: StudyArea,
  ) => {
    const existing = data.topics.find(
      (t) => studyContentKey(t.subjectName, t.name) === studyContentKey(subjectName, name),
    );
    if (existing) return startTopic(existing.id);
    const topic: StudyTopic = {
      id: crypto.randomUUID(),
      name,
      subjectName,
      level,
      area,
      status: "Pendente",
      incidence: "Alta",
      notes: "",
    };
    update((current) => ({ ...current, topics: [...current.topics, topic] }));
    startTopic(topic.id);
  };
  const access = useJourneyAccess(journeyId);
  const settings = access.settings;
  data = {
    ...data,
    stepDurations: pacDurations,
    threshold: 0.8,
    expectedCycles: settings.expectedCycles ?? 1,
    calendarDaysRequired: settings.calendarDaysRequired ?? false,
    reviewIntervals: settings.reviewIntervals ?? [7, 30],
    portraits: settings.portraits,
  };
  return (
    <ApplicationShell
      owner={access.owner}
      activeTab={activeTab}
      onNavigate={setTab}
      canGoBack={history.length > 1}
      onBack={() => navigate({ type: "back" })}
      objective={objective}
      onChooseEverest={onChooseEverest}
      onSignOut={onSignOut}
    >
      <main
        id="main-content"
        className={`app-main page-${activeTab}`}
        tabIndex={-1}
      >
        {notice}
        {moduleTitles[activeTab] && (
          <header className="workspace-page-title">
            <span>EVERESTY · {objective}</span>
            <div className="workspace-page-title-row">
              <h1>{moduleTitles[activeTab].title}</h1>
              {activeTab === "calendar" && (
                <button
                  type="button"
                  className="workspace-calendar-edit"
                  onClick={() => setCalendarPlanningOpen((open) => !open)}
                >
                  Editar planejamento
                </button>
              )}
            </div>
            <p>{moduleTitles[activeTab].description}</p>
          </header>
        )}
        <Suspense fallback={null}>
          <div className="page-content" key={activeTab}>
            {activeTab === "dashboard" && (
              <Overview
                data={data}
                update={update}
                objective={objective}
                name={name}
                openCalendar={() => setTab("calendar")}
                start={startTopic}
              />
            )}
            {activeTab === "calendar" && (
              <>
                <CalendarPlanner
                  data={data}
                  update={update}
                  planningOpen={calendarPlanningOpen}
                  onPlanningOpenChange={setCalendarPlanningOpen}
                />
              </>
            )}
            {activeTab === "essays" && (
              access.essays ? (
                <Essays data={data} update={update} />
              ) : (
                <section className="v1-panel">
                  {access.checking ? (
                    <p role="status">Carregando Redações…</p>
                  ) : access.loadError ? (
                    <p role="alert">{access.loadError}</p>
                  ) : (
                    <>
                      <h2>Módulo desativado nesta jornada</h2>
                      <p>O administrador pode ativar Redações nas configurações da jornada.</p>
                      {access.owner && <button type="button" onClick={() => setTab("admin")}>Abrir Administrador</button>}
                    </>
                  )}
                </section>
              )
            )}
            {activeTab === "mocks" && (
              <Assessments data={data} update={update} />
            )}
            {activeTab === "reviews" && <Reviews data={data} update={update} />}
            {activeTab === "questions" && (
              <>
                <span className="section-eyebrow workspace-module-eyebrow">
                  EVERWESTY · {objective}
                </span>
                <h1>Prática e desempenho</h1>
                <QuestionsTrackerModule
                  topics={data.topics}
                  entries={questionEntries(data)}
                  onChange={(rows) =>
                    update((c) => ({
                      ...c,
                      questionHistory: rows.filter((r) => !r.method),
                    }))
                  }
                />
              </>
            )}
            {activeTab === "admin" && access.owner && (
              <section className="v1-panel">
                <span className="section-eyebrow">EVERESTY · {objective}</span>
                <h1>Gestão da jornada</h1>
                <AdminUsers />
                <MethodParameters
                  settings={settings}
                  save={access.saveSettings}
                />
                <h2>Módulos de {objective}</h2>
                <button onClick={access.toggle}>
                  {access.essays ? "Desativar" : "Ativar"} redações
                </button>
                <p role="status">{access.message}</p>
              </section>
            )}
            {activeTab === "pillars" && (
              <PillarsView
                subjects={data.pillarsData}
                seen={data.seenSublevels}
                mastered={masteredContent(data)}
                onUpdateSeen={(seen) =>
                  update((c) => ({ ...c, seenSublevels: seen }))
                }
                onUpdateSubjects={(subjects) =>
                  update((c) => ({ ...c, pillarsData: subjects }))
                }
                onStartTopic={startSublevel}
                onManageContents={() => setTab("subjects")}
                importOpen={panel === "import"}
                onToggleImport={() => togglePillarsPanel("import")}
                importPanel={
                  <ImportCurriculum data={data} update={update} onClose={() => navigate({ type: "back" })} />
                }
                showChart={panel === "chart"}
                onToggleChart={() => togglePillarsPanel("chart")}
              />
            )}
            {activeTab === "subjects" && (
              <SubjectTracker
                topics={data.topics}
                onUpdateTopic={(topic) =>
                  update((c) => ({
                    ...c,
                    topics: c.topics.map((t) =>
                      t.id === topic.id ? topic : t,
                    ),
                  }))
                }
                onAddTopic={(topic) =>
                  update((c) => ({
                    ...c,
                    topics: [
                      ...c.topics,
                      { ...topic, id: crypto.randomUUID() },
                    ],
                  }))
                }
                onDeleteTopic={(id) =>
                  update((c) => ({
                    ...c,
                    topics: c.topics.filter((t) => t.id !== id),
                  }))
                }
              />
            )}
            {activeTab === "method" && (
              <Protocol key={topicId} data={data} objective={objective} selected={topicId} dispatch={updatePac} />
            )}
            {activeTab === "analytics" && (
              <AnalyticsView data={data} objective={objective} />
            )}
            {activeTab === "errors" && (
              <ErrorBankView
                errors={data.errorBank}
                topics={data.topics}
                onAddError={(entry) =>
                  update((c) => ({
                    ...c,
                    errorBank: [
                      entry,
                      ...c.errorBank.filter((e) => e.id !== entry.id),
                    ],
                  }))
                }
                onToggleResolveError={(id) =>
                  update((c) => ({
                    ...c,
                    errorBank: c.errorBank.map((e) =>
                      e.id === id ? { ...e, resolved: !e.resolved } : e,
                    ),
                  }))
                }
                onDeleteError={(id) =>
                  update((c) => ({
                    ...c,
                    errorBank: c.errorBank.filter((e) => e.id !== id),
                  }))
                }
              />
            )}
            {activeTab === "achievements" && (
              <RewardsView
                mode="achievements"
                streakDays={data.streakDays}
                completedSessions={data.fiveStepSessions.length}
                masteredTopics={
                  data.topics.filter((topic) => topic.status === "Dominado")
                    .length
                }
                rewards={data.rewards}
                onUpdateRewards={(rewards) =>
                  update((current) => ({ ...current, rewards }))
                }
              />
            )}
            {activeTab === "rewards" && (
              <RewardsView
                mode="rewards"
                streakDays={data.streakDays}
                completedSessions={data.fiveStepSessions.length}
                masteredTopics={
                  data.topics.filter((topic) => topic.status === "Dominado")
                    .length
                }
                rewards={data.rewards}
                onUpdateRewards={(rewards) =>
                  update((current) => ({ ...current, rewards }))
                }
              />
            )}
          </div>
        </Suspense>
      </main>
    </ApplicationShell>
  );
}

export default function App() {
  return (
    <AuthGate>
      {(userId, onReady) => <AppContent userId={userId} onReady={onReady} />}
    </AuthGate>
  );
}
