import React, { lazy, Suspense, useEffect, useState } from "react";
import { ApplicationShell } from "./components/ApplicationShell";
import { WelcomeHome } from "./components/WelcomeHome";
import { useStudyData } from "./hooks/useStudyData";
import type { StudyData } from "./hooks/useStudyData";
import { EverestChooser } from "./components/EverestChooser";
import { Modal } from "./components/ui/WorkspaceUI";
import { ArrowLeft } from "lucide-react";
import { dateKey } from "./utils/dates";
import { AuthGate } from "./components/AuthGate";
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
const StudyMethodView = lazy(() =>
  import("./components/StudyMethodView").then((m) => ({
    default: m.StudyMethodView,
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
const ControlPanel = lazy(() =>
  import("./components/ControlPanel").then((m) => ({
    default: m.ControlPanel,
  })),
);
const RewardsView = lazy(() =>
  import("./components/RewardsView").then((m) => ({ default: m.RewardsView })),
);
function Loading() {
  return (
    <div className="page-loading" role="status">
      <span />
      Carregando seus estudos…
    </div>
  );
}
function AppContent() {
  const {
    account,
    selectEverest,
    createEverest,
    update,
    save,
    replace,
    isSaving,
    conflict,
    loadError,
    saveError,
    retryLoad,
  } = useStudyData();
  const [choosing, setChoosing] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const active = account?.everests.find(({ id }) => id === account.activeId);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [choosing, active?.id]);
  if (loadError)
    return (
      <div className="page-loading">
        <h1>Vamos tentar de novo?</h1>
        <p role="alert">{loadError}</p>
        <button className="button-primary" onClick={retryLoad}>
          Tentar novamente
        </button>
      </div>
    );
  if (!account) return <Loading />;
  const notice = saveError && (
    <div className="save-error" role="alert">
      <span>{saveError}</span>
      {!conflict && (
        <button onClick={save} disabled={isSaving}>
          Tentar salvar novamente
        </button>
      )}
    </div>
  );
  if (choosing || !active)
    return (
      <main className="everest-portal">
        {notice}
        <EverestChooser
          everests={account.everests}
          activeId={account.activeId}
          onSelect={(id) => {
            selectEverest(id);
            setChoosing(false);
          }}
          onCreate={(...fields) => {
            createEverest(...fields);
            setChoosing(false);
          }}
          onBack={() => setChoosing(false)}
          onBackup={() => setBackupOpen(true)}
        />
        {backupOpen && active && (
          <Modal
            title={`Backup · ${active.objective}`}
            onClose={() => setBackupOpen(false)}
          >
            <Suspense fallback={<Loading />}>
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
      objective={active.objective}
      data={active.data}
      update={(change) => update(active.id, change)}
      replace={(raw) => replace(active.id, raw)}
      onChooseEverest={() => setChoosing(true)}
      notice={notice}
    />
  );
}

function StudyWorkspace({
  objective,
  data,
  update,
  replace,
  onChooseEverest,
  notice,
}: {
  objective: string;
  data: StudyData;
  update: (change: (current: StudyData) => StudyData) => void;
  replace: (raw: Record<string, unknown>) => void;
  onChooseEverest: () => void;
  notice: React.ReactNode;
}) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [planning, setPlanning] = useState(false);
  const [preferences, setPreferences] = useState(false);
  const [topicId, setTopicId] = useState<string | null>(null);
  const setTab = (tab: ActiveTab) => {
    setPlanning(false);
    setActiveTab(tab);
  };
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeTab, planning]);
  const startTopic = (id: string) => {
    setTopicId(id);
    setTab("method");
  };
  const checkIn = () => {
    update((current) => {
      const today = dateKey();
      if (current.attendanceHistory[today] === "present") return current;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const history = { ...current.attendanceHistory, [today]: "present" };
      const hasOlderRecords = Object.keys(current.attendanceHistory).length > 0;
      const streakDays =
        current.attendanceHistory[dateKey(yesterday)] === "present" ||
        !hasOlderRecords
          ? current.streakDays + 1
          : 1;
      return { ...current, attendanceHistory: history, streakDays };
    });
  };
  const startSublevel = (
    name: string,
    subjectName: string,
    level: number,
    area: StudyArea,
  ) => {
    const existing = data.topics.find(
      (t) =>
        t.name.toLowerCase() === name.toLowerCase() &&
        t.subjectName.toLowerCase() === subjectName.toLowerCase(),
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
  const completeSession = (topic: StudyTopic, session: FiveStepSession) =>
    update((current) => {
      const existing = current.questionHistory.find(
        (entry) => entry.date === session.date,
      );
      const correct =
        session.step3Correct + session.step4Correct + session.step5Correct;
      const entry = existing
        ? {
            ...existing,
            count: existing.count + 40,
            correct: (existing.correct || 0) + correct,
          }
        : {
            id: crypto.randomUUID(),
            date: session.date,
            count: 40,
            correct,
            notes: "Sessão de foco",
          };
      return {
        ...current,
        topics: current.topics.map((t) => (t.id === topic.id ? topic : t)),
        fiveStepSessions: [session, ...current.fiveStepSessions],
        questionHistory: [
          entry,
          ...current.questionHistory.filter((e) => e.id !== entry.id),
        ],
      };
    });
  return (
    <ApplicationShell
      activeTab={activeTab}
      onNavigate={setTab}
      objective={objective}
      onChooseEverest={onChooseEverest}
    >
      <main
        id="main-content"
        className={`app-main page-${activeTab}`}
        tabIndex={-1}
      >
        {notice}
        <Suspense fallback={<Loading />}>
          <div className="page-content" key={activeTab}>
            {activeTab === "dashboard" && planning && (
              <div className="screen-stack">
                <div className="weekly-heading">
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => setPlanning(false)}
                  >
                    <ArrowLeft size={16} /> Voltar ao início
                  </button>
                  <h1>Plano semanal</h1>
                </div>
                <ControlPanel
                  section="schedule"
                  data={data}
                  onUpdate={update}
                  onImport={replace}
                />
              </div>
            )}
            {activeTab === "dashboard" && !planning && (
              <WelcomeHome
                objective={objective}
                topics={data.topics}
                streakDays={data.streakDays}
                weeklySchedule={data.weeklySchedule}
                onNavigate={setTab}
                onStartTopic={startTopic}
                onOpenPlanner={() => setPlanning(true)}
                onUpdateSchedule={(schedule) =>
                  update((c) => ({ ...c, weeklySchedule: schedule }))
                }
                checkedIn={data.attendanceHistory[dateKey()] === "present"}
                onCheckIn={checkIn}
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
              <StudyMethodView
                topics={data.topics}
                preselectedTopicId={topicId}
                onCompleteSession={completeSession}
                stepDurations={data.stepDurations}
                onOpenPreferences={() => setPreferences(true)}
                onOpenSubjects={() => setTab("subjects")}
              />
            )}
            {activeTab === "pillars" && (
              <PillarsView
                subjects={data.pillarsData}
                seen={data.seenSublevels}
                onUpdateSeen={(seen) =>
                  update((c) => ({ ...c, seenSublevels: seen }))
                }
                onUpdateSubjects={(subjects) =>
                  update((c) => ({ ...c, pillarsData: subjects }))
                }
                onStartTopic={startSublevel}
              />
            )}
            {activeTab === "analytics" && (
              <AnalyticsView
                topics={data.topics}
                errorBank={data.errorBank}
                fiveStepSessions={data.fiveStepSessions}
                questionHistory={data.questionHistory}
                onUpdateQuestions={(history) =>
                  update((c) => ({ ...c, questionHistory: history }))
                }
              />
            )}
            {activeTab === "errors" && (
              <ErrorBankView
                errors={data.errorBank}
                topics={data.topics}
                onAddError={(entry) =>
                  update((c) => ({ ...c, errorBank: [entry, ...c.errorBank] }))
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
            {activeTab === "rewards" && (
              <RewardsView
                streakDays={data.streakDays}
                completedSessions={data.fiveStepSessions.length}
                masteredTopics={
                  data.topics.filter((t) => t.status === "Dominado").length
                }
                rewards={data.rewards}
                onUpdateRewards={(rewards) =>
                  update((c) => ({ ...c, rewards }))
                }
              />
            )}
          </div>
        </Suspense>
      </main>
      {preferences && (
        <Modal
          title="Tempos da sessão de foco"
          onClose={() => setPreferences(false)}
        >
          <Suspense fallback={<Loading />}>
            <ControlPanel
              section="preferences"
              data={data}
              onUpdate={update}
              onImport={replace}
            />
          </Suspense>
        </Modal>
      )}
    </ApplicationShell>
  );
}

export default function App() {
  return (
    <AuthGate>
      <AppContent />
    </AuthGate>
  );
}
