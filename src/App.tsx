import { ImportCurriculum } from "./components/ImportCurriculum";
import { ordinal, questionEntries, type Plan } from "./utils/journey";
import React, { lazy, Suspense, useEffect, useReducer, useState } from "react";
import { ApplicationShell } from "./components/ApplicationShell";

import { useStudyData } from "./hooks/useStudyData";
import type { StudyData } from "./hooks/useStudyData";
import { JourneyPortal } from "./components/JourneyPortal";
import { JourneyWelcome } from "./components/JourneyWelcome";
import { useJourneyAccess } from "./components/JourneyAccess";
import { Protocol } from "./components/Protocol";
import { clearPacInput, savedPacInput } from "./components/PacStageForm";
import { Overview } from "./components/AscentOverview";
import { CalendarPlanner } from "./components/CalendarPlanner";
import { requestedEssayDrive, requestedEssaySamples } from "./utils/essays";
import {
  Assessments,
  Reviews,
} from "./components/JourneyRecords";
import { QuestionsTrackerModule } from "./components/QuestionsTrackerModule";
import { Modal } from "./components/ui/WorkspaceUI";

import { dateKey } from "./utils/dates";
import { currentPacDraft, pacDurations, studyContentKey, type PacAction } from "./utils/pac";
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
const UserJourney = lazy(() =>
  import("./components/UserJourney").then((m) => ({ default: m.UserJourney })),
);
const EssayCenter = lazy(() =>
  import("./components/EssayCenter").then((m) => ({ default: m.EssayCenter })),
);
const ControlPanel = lazy(() =>
  import("./components/ControlPanel").then((m) => ({
    default: m.ControlPanel,
  })),
);
const moduleTitles: Partial<Record<ActiveTab, { title: string; description: string }>> = {
  calendar: { title: "Calendário", description: "Organize o ritmo da sua jornada." },
  questions: { title: "Questões", description: "Registre prática e acertos." },
  mocks: { title: "Simulados", description: "Meça sua evolução em prova." },
  reviews: { title: "Revisões", description: "Mantenha o conteúdo vivo." },
  user: { title: "Usuário", description: "Edite seu perfil e visualize o plano da sua jornada." },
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
    createTestEverest,
    completeEverestSetup,
    editEverestSetup,
    saveJourneyProfile,
    deleteEverest,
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
  const [showWelcome, setShowWelcome] = useState(false);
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
            setShowWelcome(true);
            setChoosing(false);
          }}
          onCreate={(...args) => {
            if (account.draftEverestId)
              completeEverestSetup(account.draftEverestId, ...args);
            else createEverest(...args);
            setShowWelcome(true);
            setChoosing(false);
          }}
          onCreateTest={(id) => {
            createTestEverest(id);
            setShowWelcome(true);
            setChoosing(false);
          }}
          onEdit={(id) => editEverestSetup(id)}
          onDelete={(id) => {
            const journey = account.everests.find((item) => item.id === id);
            if (!journey) return;
            const confirmed = window.confirm(
              `Excluir a jornada “${journey.objective}”? Todos os dados dessa jornada serão removidos.`,
            );
            if (confirmed) {
              deleteEverest(id);
              if (id === account.activeId) setChoosing(true);
            }
          }}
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
  if (showWelcome)
    return <JourneyWelcome name={account.profileName} plan={active.data.plan} onContinue={() => setShowWelcome(false)} />;
  return (
    <StudyWorkspace
      key={active.id}
      userId={userId}
      journeyId={active.id}
      saving={isSaving}
      saveFailed={!!saveError}
      name={account.profileName}
      objective={active.objective}
      data={active.data}
      update={(change) => update(active.id, change)}
      updatePac={(action) => updatePac(active.id, action)}
      onSaveProfile={(name, objective, plan) => saveJourneyProfile(active.id, name, objective, plan)}
      replace={(raw) => replace(active.id, raw)}
      onChooseEverest={() => { setShowWelcome(false); setChoosing(true); }}
      onSignOut={() => void supabase?.auth.signOut()}
      notice={notice}
    />
  );
}

function StudyWorkspace({
  userId,
  journeyId,
  saving,
  saveFailed,
  name,
  objective,
  data,
  update,
  updatePac,
  onSaveProfile,
  replace,
  onChooseEverest,
  onSignOut,
  notice,
}: {
  userId: string;
  journeyId: string;
  saving: boolean;
  saveFailed: boolean;
  name?: string;
  objective: string;
  data: StudyData;
  update: (change: (current: StudyData) => StudyData) => void;
  updatePac: (action: PacAction) => void;
  onSaveProfile: (name: string, objective: string, plan?: Plan) => void;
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
    navigate({ type: "open", tab, topicId: tab === "method" ? null : undefined });
  };
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeTab, topicId]);
  const startTopic = (id: string) => {
    navigate({ type: "open", tab: "method", topicId: id });
  };
  const startSublevel = (
    name: string,
    subjectName: string,
    level: number,
    area: StudyArea,
  ) => {
    const draft = currentPacDraft(data);
    if (draft) {
      const step = draft.records.length;
      updatePac({
        type: "interrupt",
        id: draft.id,
        step,
        at: Date.now(),
        reason: "Nova tentativa aberta em Pilares.",
        input: savedPacInput(draft.id, step) ?? draft.pendingInput,
      });
      clearPacInput(draft.id, step);
    }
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
  useEffect(() => {
    if (!access.essays) return;
    const openRequestedModule = () => {
      const hash = window.location.hash;
      if (requestedEssayDrive(hash) || requestedEssaySamples(hash)) navigate({ type: "open", tab: "essays" });
    };
    openRequestedModule();
    window.addEventListener("hashchange", openRequestedModule);
    return () => window.removeEventListener("hashchange", openRequestedModule);
  }, [access.essays]);
  const settings = access.settings;
  data = {
    ...data,
    stepDurations: pacDurations,
    threshold: 0.8,
    expectedCycles: settings.expectedCycles ?? 1,
    calendarDaysRequired: settings.calendarDaysRequired ?? false,
    reviewIntervals: settings.reviewIntervals ?? [7, 30],
    portraits: settings.portraits,
    essayModuleEnabled: access.essays,
  };
  const calendarDaysLeft = data.plan?.end
    ? Math.max(0, ordinal(data.plan.end) - ordinal(dateKey()))
    : null;
  return (
    <ApplicationShell
      essaysEnabled={access.essays}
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
                <div className="workspace-calendar-actions">
                  <div className="workspace-calendar-deadline">
                    {calendarDaysLeft === null ? (
                      <span>Defina a data da prova</span>
                    ) : (
                      <><span>CONTAGEM REGRESSIVA</span><strong>{calendarDaysLeft} <small>dias</small></strong><small>até a prova · {data.plan?.end ? new Date(`${data.plan.end}T12:00:00`).toLocaleDateString("pt-BR") : ""}</small></>
                    )}
                  </div>
                  <button
                    type="button"
                    className="workspace-calendar-edit"
                    onClick={() => setCalendarPlanningOpen((open) => !open)}
                  >
                    Editar planejamento
                  </button>
                </div>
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
                <EssayCenter data={data} update={update} userId={userId} journeyId={journeyId} objective={objective} saving={saving} saveFailed={saveFailed} />
              ) : (
                <section className="v1-panel">
                  {access.checking ? (
                    <p role="status">Carregando Redações…</p>
                  ) : access.loadError ? (
                    <p role="alert">{access.loadError}</p>
                  ) : (
                    <h2>Redações indisponíveis nesta jornada</h2>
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
            {activeTab === "user" && (
              <>
                <UserJourney name={name} objective={objective} data={data} onSave={onSaveProfile} update={update} saving={saving} saveFailed={saveFailed} />
              </>
            )}
            {activeTab === "pillars" && (
              <PillarsView
                subjects={data.pillarsData}
                seen={data.seenSublevels}
                deadline={data.plan?.end}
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
            {(activeTab === "achievements" || activeTab === "rewards") && (
              <RewardsView mode={activeTab} objective={objective} data={data} update={update} />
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
