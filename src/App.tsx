import { ImportCurriculum } from "./components/ImportCurriculum";
import { ordinal, questionEntries, type Plan } from "./utils/journey";
import React, { lazy, Suspense, useEffect, useReducer, useRef, useState } from "react";
import { ApplicationShell } from "./components/ApplicationShell";

import { useStudyData } from "./hooks/useStudyData";
import type { StudyData } from "./hooks/useStudyData";
import { JourneyPortal } from "./components/JourneyPortal";
import { LearningGoalWizard } from "./components/LearningGoalWizard";
import { LearningManagement } from "./components/LearningManagement";
import { ConfiguredMetrics, UniversalDashboard, UniversalRecords } from "./components/UniversalLearningViews";
import { HoursLog } from "./components/HoursLog";
import { legacyGoalConfig, moduleEnabled, moduleLabel, templateCatalog, type LearningGoalConfig, type ModuleId } from "./utils/learningGoals";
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
import { AnimatedValue } from "./components/ui/AnimatedValue";

import { dateKey, displayDate } from "./utils/dates";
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
const moduleTitles: Partial<Record<ActiveTab, { accent: string; description: string }>> = {
  calendar: { accent: "da jornada", description: "Veja seus estudos planejados, registre atividades e acompanhe o prazo da conquista." },
  questions: { accent: "e acertos", description: "Registre exercícios resolvidos e acompanhe seu volume e sua taxa de acerto." },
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
    createLearningGoal,
    updateLearningGoal,
    saveCustomTemplate,
    createTestEverest,
    completeEverestSetup,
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
  const [portalWizard, setPortalWizard] = useState(false);
  const [openUser, setOpenUser] = useState(false);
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
        {(portalWizard || !account.everests.length) ? <LearningGoalWizard
          templates={[...templateCatalog, ...(account.customTemplates ?? [])]}
          profileName={account.profileName}
          onCancel={() => setPortalWizard(false)}
          onCreate={(config, plan, pillars, topics) => {
            createLearningGoal(config, plan, pillars, topics);
            setPortalWizard(false);
            setShowWelcome(true);
            setChoosing(false);
          }}
        /> : <JourneyPortal
          name={account.profileName}
          draft={account.draft}
          setupExisting={!!account.draftEverestId}
          journeys={account.everests}
          onDraft={setDraft}
          onSelect={(id) => {
            selectEverest(id);
            setShowWelcome(true);
            setOpenUser(false);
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
          onNewGoal={() => setPortalWizard(true)}
          onEdit={(id) => { selectEverest(id); setShowWelcome(false); setOpenUser(true); setChoosing(false); }}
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
        />}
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
      initialTab={openUser ? "user" : "dashboard"}
      userId={userId}
      journeyId={active.id}
      saving={isSaving}
      saveFailed={!!saveError}
      saveError={saveError}
      onRetrySave={() => void save()}
      name={account.profileName}
      objective={active.objective}
      data={active.data}
      config={active.data.learningGoal ?? legacyGoalConfig(active.id, active.objective, active.data)}
      objectives={account.everests}
      customTemplates={account.customTemplates ?? []}
      update={(change) => update(active.id, change)}
      onSaveConfig={(config, pillars, topics) => updateLearningGoal(active.id, config, pillars, topics)}
      onCreateGoal={(config, plan, pillars, topics) => { createLearningGoal(config, plan, pillars, topics); setShowWelcome(true); }}
      onSelectGoal={selectEverest}
      onSaveTemplate={saveCustomTemplate}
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
  initialTab,
  userId,
  journeyId,
  saving,
  saveFailed,
  saveError,
  onRetrySave,
  name,
  objective,
  data,
  config,
  objectives,
  customTemplates,
  update,
  onSaveConfig,
  onCreateGoal,
  onSelectGoal,
  onSaveTemplate,
  updatePac,
  onSaveProfile,
  replace,
  onChooseEverest,
  onSignOut,
  notice,
}: {
  initialTab: ActiveTab;
  userId: string;
  journeyId: string;
  saving: boolean;
  saveFailed: boolean;
  saveError: string;
  onRetrySave: () => void;
  name?: string;
  objective: string;
  data: StudyData;
  config: LearningGoalConfig;
  objectives: { id: string; objective: string; data: StudyData }[];
  customTemplates: import("./utils/learningGoals").LearningTemplate[];
  update: (change: (current: StudyData) => StudyData) => void;
  onSaveConfig: (config: LearningGoalConfig, pillars: import("./data/subjectPillarsData").SubjectInfo[], topics: StudyTopic[]) => void;
  onCreateGoal: (config: LearningGoalConfig, plan: Plan, pillars: import("./data/subjectPillarsData").SubjectInfo[], topics: StudyTopic[]) => void;
  onSelectGoal: (id: string) => void;
  onSaveTemplate: (template: import("./utils/learningGoals").LearningTemplate) => void;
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
  useEffect(() => { if (initialTab !== "dashboard") navigate({ type: "open", tab: initialTab }); }, [initialTab]);
  const { tab: activeTab, topicId, panel } = history[history.length - 1];
  const togglePillarsPanel = (next: PillarsPanel) => {
    if (panel === next) navigate({ type: "back" });
    else navigate({ type: "open-pillar-panel", panel: next });
  };
  const setTab = (tab: ActiveTab) => {
    if (tab !== "user" && !moduleEnabled(config, tab as ModuleId)) return;
    navigate({ type: "open", tab, topicId: tab === "method" ? null : undefined });
  };
  useEffect(() => {
    if (activeTab !== "user" && !moduleEnabled(config, activeTab as ModuleId))
      navigate({ type: "open", tab: "user" });
  }, [activeTab, config]);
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
        reason: "Nova tentativa de estudo aberta.",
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
  const access = useJourneyAccess(journeyId, config.mode === "prova" && !config.modules.essays.manuallyDisabled);
  const essayReportAvailable = moduleEnabled(config, "essays") && (access.essays || (!!data.testSourceId && !access.settings.essaysManuallyDisabled));
  const retriedEssaySave = useRef(false);
  useEffect(() => {
    if (!saveFailed) retriedEssaySave.current = false;
    if (access.essays && saveFailed && saveError.includes("Redações não estão habilitadas") && !retriedEssaySave.current) {
      retriedEssaySave.current = true;
      onRetrySave();
    }
  }, [access.essays, saveFailed, saveError, onRetrySave]);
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
    essayModuleEnabled: essayReportAvailable,
  };
  const calendarDaysLeft = data.plan?.end
    ? Math.max(0, ordinal(data.plan.end) - ordinal(dateKey()))
    : null;
  return (
    <ApplicationShell
      config={config}
      essaysEnabled={essayReportAvailable || (moduleEnabled(config, "essays") && access.checking)}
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
        {(activeTab !== "questions" && (moduleTitles[activeTab] || activeTab === "mocks" && config.templateId === "enem")) && (
          <header className="workspace-page-title">
            <div className="workspace-page-title-row">
              <div className="workspace-page-title-copy">
                <span>EVERESTY · {objective}</span>
                {activeTab === "calendar" && <time className="workspace-calendar-today" dateTime={dateKey()}>{displayDate(dateKey(), { weekday: "long" })} · {displayDate(dateKey(), { day: "2-digit", month: "2-digit", year: "2-digit" })}</time>}
                <h1>{moduleLabel(config, activeTab as ModuleId)} <em>{moduleTitles[activeTab]?.accent ?? "da jornada"}</em></h1>
                <p>{moduleTitles[activeTab]?.description ?? "Registre seus simulados e compare os resultados com a meta da jornada."}</p>
              </div>
              {activeTab === "calendar" && (
                <div className="workspace-calendar-actions">
                  <div className="workspace-calendar-deadline">
                    {calendarDaysLeft === null ? (
                      <span>Defina {config.mode === "prova" ? "a data da prova" : "o prazo da jornada"}</span>
                    ) : (
                      <><span>FALTAM</span><strong><AnimatedValue value={calendarDaysLeft} /></strong><b>dias {config.mode === "prova" ? "até a prova" : "até o objetivo"}</b><small>{data.plan?.end ? displayDate(data.plan.end) : ""}</small></>
                    )}
                  </div>
                </div>
              )}
            </div>
          </header>
        )}
        <Suspense fallback={null}>
          <div className="page-content" key={activeTab}>
            {activeTab === "dashboard" && (<>
              <Overview
                data={data}
                update={update}
                objective={objective}
                name={name}
                config={config}
              />
              <ConfiguredMetrics data={data} config={config} />
              {config.templateId !== "enem" && <UniversalDashboard data={data} config={config} objective={objective} embedded />}
            </>)}
            {activeTab === "calendar" && (
              <>
                <CalendarPlanner
                  data={data}
                  update={update}
                  isExam={config.mode === "prova"}
                  onStartContent={startSublevel}
                />
              </>
            )}
            {activeTab === "essays" && (
              essayReportAvailable ? (config.templateId === "enem" || data.testSourceId ? (
                <EssayCenter data={data} update={update} userId={userId} journeyId={journeyId} objective={objective} saving={saving} saveFailed={saveFailed} />
              ) : <UniversalRecords data={data} config={config} update={update} kind="essays" objective={objective} />) : (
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
            {activeTab === "mocks" && (config.templateId === "enem" ? <Assessments data={data} update={update} /> : <UniversalRecords data={data} config={config} update={update} kind="mocks" objective={objective} />)}
            {activeTab === "evaluations" && <UniversalRecords data={data} config={config} update={update} kind="evaluations" objective={objective} />}
            {activeTab === "projects" && <UniversalRecords data={data} config={config} update={update} kind="projects" objective={objective} />}
            {activeTab === "hours" && <HoursLog data={data} update={update} />}
            {activeTab === "reviews" && <Reviews data={data} update={update} objective={objective} />}
            {activeTab === "questions" && (
              <>
                <QuestionsTrackerModule
                  label={moduleLabel(config, "questions")}
                  objective={objective}
                  accent={moduleTitles.questions?.accent ?? "e acertos"}
                  description={moduleTitles.questions?.description ?? "Acompanhe suas questões resolvidas."}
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
                <LearningManagement key={journeyId} config={config} data={data} objectives={objectives} customTemplates={customTemplates} onSaveConfig={onSaveConfig} onCreate={onCreateGoal} onSelect={onSelectGoal} onSaveTemplate={onSaveTemplate} onImport={replace} profileName={name} saving={saving} saveError={saveError} onRetrySave={onRetrySave} />
                <details className="user-settings-fold"><summary>Perfil e planejamento <small>Nome, prazo e disponibilidade semanal</small></summary><UserJourney section="plan" name={name} objective={objective} data={data} config={config} onSave={onSaveProfile} update={update} saving={saving} saveFailed={saveFailed} /></details>
                <details className="user-settings-fold"><summary>Metas existentes e projeção <small>{config.templateId === "enem" ? "Simulados, redações e indicadores do ENEM" : "Projeção de aprendizagem"}</small></summary><UserJourney section="metrics" name={name} objective={objective} data={data} config={config} onSave={onSaveProfile} update={update} saving={saving} saveFailed={saveFailed} /></details>
              </>
            )}
            {activeTab === "pillars" && (
              <PillarsView
                objective={objective}
                subjects={data.pillarsData}
                seen={data.seenSublevels}
                deadline={data.plan?.end}
                mastered={masteredContent(data)}
                activities={data.activities}
                topics={data.topics}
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
                objective={objective}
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
            {activeTab === "analytics" && (config.templateId === "enem" ?
              <AnalyticsView data={data} objective={objective} config={config} /> :
              <UniversalDashboard data={data} config={config} objective={objective} />
            )}
            {(activeTab === "errors" || activeTab === "flashcards") && (
              <ErrorBankView
                objective={objective}
                initialFlashOnly={activeTab === "flashcards"}
                areaOptions={config.areas.map((area) => area.label)}
                errors={data.errorBank}
                topics={data.topics}
                pillarsData={data.pillarsData}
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
