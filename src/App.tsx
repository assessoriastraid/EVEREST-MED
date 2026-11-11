import React, { lazy, Suspense, useEffect, useState } from "react";
import { ApplicationShell } from "./components/ApplicationShell";
import { WelcomeHome } from "./components/WelcomeHome";
import { useStudyData } from "./hooks/useStudyData";
import { dateKey } from "./utils/dates";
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
const MockTestTracker = lazy(() =>
  import("./components/MockTestTracker").then((m) => ({
    default: m.MockTestTracker,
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
export default function App() {
  const {
    data,
    update,
    save,
    replace,
    isSaving,
    lastSavedAt,
    loadError,
    saveError,
    retryLoad,
  } = useStudyData();
  const [activeTab, setTab] = useState<ActiveTab>("dashboard");
  const [editorSection, setEditorSection] = useState<
    "schedule" | "preferences" | "backup"
  >("schedule");
  const [topicId, setTopicId] = useState<string | null>(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeTab]);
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
  if (!data) return <Loading />;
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
  const openPlanner = () => {
    setEditorSection("schedule");
    setTab("editor");
  };
  return (
    <ApplicationShell
      activeTab={activeTab}
      onNavigate={setTab}
      onSave={save}
      isSaving={isSaving}
      lastSavedAt={lastSavedAt}
      saveError={saveError}
    >
      <main
        id="main-content"
        className={`app-main page-${activeTab}`}
        tabIndex={-1}
      >
        {saveError && (
          <div className="save-error" role="alert">
            <span>{saveError}</span>
            <button onClick={save} disabled={isSaving}>
              Tentar salvar novamente
            </button>
          </div>
        )}
        <Suspense fallback={<Loading />}>
          <div className="page-content" key={activeTab}>
            {activeTab === "dashboard" && (
              <WelcomeHome
                topics={data.topics}
                streakDays={data.streakDays}
                weeklySchedule={data.weeklySchedule}
                onNavigate={setTab}
                onStartTopic={startTopic}
                onOpenPlanner={openPlanner}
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
                onOpenPreferences={() => {
                  setEditorSection("preferences");
                  setTab("editor");
                }}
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
            {activeTab === "mock-tests" && (
              <MockTestTracker
                mockTests={data.mockTests}
                onAddMockTest={(test) =>
                  update((c) => ({
                    ...c,
                    mockTests: [
                      { ...test, id: crypto.randomUUID() },
                      ...c.mockTests,
                    ],
                  }))
                }
                onDeleteMockTest={(id) =>
                  update((c) => ({
                    ...c,
                    mockTests: c.mockTests.filter((t) => t.id !== id),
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
            {activeTab === "editor" && (
              <ControlPanel
                initialSection={editorSection}
                data={data}
                onUpdate={update}
                onImport={replace}
              />
            )}
          </div>
        </Suspense>
      </main>
    </ApplicationShell>
  );
}
