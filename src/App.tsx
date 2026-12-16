import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buyStreakFreeze,
  claimDailyQuest,
  loadUserState,
  recordLessonCompleted,
  recordQuestionOutcome,
  recordScenarioWon,
  resetUserState,
  saveUserState,
  setDemoMode,
  setDisplayName,
  unlockScenarioWithLux,
} from '@/lib/storage';
import { type ActiveLessonRequest, CourseMapScreen } from '@/components/courses/CourseMapScreen';
import { GlossaryDrawer } from '@/components/courses/GlossaryDrawer';
import { LessonRunner } from '@/components/courses/LessonRunner';
import { BottomNav } from '@/components/layout/BottomNav';
import { DesktopSidebar } from '@/components/layout/DesktopSidebar';
import { TopInstrumentBar } from '@/components/layout/TopInstrumentBar';
import { ProfileScreen } from '@/components/profile/ProfileScreen';
import { ReignsScreen } from '@/components/reigns/ReignsScreen';
import type {
  ActiveTab,
  DailyQuestId,
  LuxQuestion,
  ReignsScenario,
  UserState,
} from '@/types/luxlab';

export function App() {
  const [userState, setUserState] = useState<UserState>(() => loadUserState());
  const userStateRef = useRef<UserState>(userState);
  userStateRef.current = userState;

  const [activeTab, setActiveTab] = useState<ActiveTab>('courses');
  const [activeLesson, setActiveLesson] = useState<ActiveLessonRequest | null>(null);
  const [pendingScenarioId, setPendingScenarioId] = useState<string | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-kelvin');
    }
  }, []);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveLesson(null);
    setActiveTab(tab);
  }, []);

  const handleToggleDemoMode = useCallback((enabled: boolean) => {
    setUserState((prev) => setDemoMode(prev, enabled));
  }, []);

  const handleChangeDisplayName = useCallback((name: string) => {
    setUserState((prev) => setDisplayName(prev, name));
  }, []);

  const handleComboAnswer = useCallback(
    (question: LuxQuestion, isCorrect: boolean, comboAfterAnswer: number) => {
      setUserState((prev) =>
        recordQuestionOutcome(prev, {
          questionId: question.id,
          isCorrect,
          comboAfterAnswer,
        }),
      );
    },
    [],
  );

  const handleLessonComplete = useCallback(
    (summary: {
      totalQuestions: number;
      correctFirstTry: number;
      missedIds: string[];
    }) => {
      const isPerfect =
        summary.totalQuestions > 0 &&
        summary.missedIds.length === 0 &&
        summary.correctFirstTry >= summary.totalQuestions;

      setUserState((prev) =>
        recordLessonCompleted(prev, {
          courseId: activeLesson?.courseId,
          moduleNumber: activeLesson?.moduleNumber,
          moduleQuestionCount: activeLesson?.moduleQuestionCount,
          isStageDrill: activeLesson?.isStageDrill,
          isPerfect,
        }),
      );
    },
    [activeLesson],
  );

  const handleScenarioWon = useCallback((scenario: ReignsScenario) => {
    setUserState((prev) => recordScenarioWon(prev, scenario));
  }, []);

  const handleClaimQuest = useCallback((questId: DailyQuestId) => {
    setUserState((prev) => claimDailyQuest(prev, questId).state);
  }, []);

  const handleUnlockScenarioWithLux = useCallback(
    (scenarioId: string): { ok: boolean; error?: string } => {
      const res = unlockScenarioWithLux(userStateRef.current, scenarioId);
      if (res.ok) {
        userStateRef.current = res.state;
        setUserState(res.state);
      }
      return { ok: res.ok, error: res.error };
    },
    [],
  );

  const handleBuyFreeze = useCallback((): { ok: boolean; error?: string } => {
    const purchase = buyStreakFreeze(userStateRef.current);
    if (purchase.ok) {
      userStateRef.current = purchase.state;
      setUserState(purchase.state);
    }
    return { ok: purchase.ok, error: purchase.error };
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = resetUserState();
    userStateRef.current = fresh;
    setUserState(fresh);
    setActiveLesson(null);
  }, []);

  const handleOpenReignsScenario = useCallback((scenarioId: string) => {
    setActiveLesson(null);
    setPendingScenarioId(scenarioId);
    setActiveTab('reigns');
  }, []);

  const handleClearInitialScenario = useCallback(() => {
    setPendingScenarioId(null);
  }, []);

  return (
    <div className="drafting-grid min-h-dvh text-[var(--text-primary)]">
      <div className="mx-auto flex min-h-dvh max-w-[1400px] flex-col lg:flex-row">
        <DesktopSidebar
          userState={userState}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenGlossary={() => setGlossaryOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopInstrumentBar
            xp={userState.xp}
            streak={userState.streak}
            lux={userState.lux}
            onOpenGlossary={() => setGlossaryOpen(true)}
          />

          <main className="flex-1 px-3.5 pt-4 pb-24 sm:px-6 lg:px-7 lg:py-6">
            {activeLesson ? (
              <LessonRunner
                title={activeLesson.title}
                subtitle={activeLesson.subtitle}
                questions={activeLesson.questions}
                onComboAnswer={handleComboAnswer}
                onLessonComplete={handleLessonComplete}
                onExit={() => setActiveLesson(null)}
              />
            ) : (
              <>
                {activeTab === 'courses' && (
                  <CourseMapScreen
                    userState={userState}
                    onStartLesson={setActiveLesson}
                    onOpenReignsScenario={handleOpenReignsScenario}
                    onClaimQuest={handleClaimQuest}
                    onUnlockScenarioWithLux={handleUnlockScenarioWithLux}
                    onOpenProfile={() => setActiveTab('profile')}
                  />
                )}

                {activeTab === 'reigns' && (
                  <ReignsScreen
                    userState={userState}
                    initialScenarioId={pendingScenarioId}
                    onClearInitialScenario={handleClearInitialScenario}
                    onScenarioWon={handleScenarioWon}
                    onEnableDemoMode={() => handleToggleDemoMode(true)}
                    onUnlockScenarioWithLux={handleUnlockScenarioWithLux}
                  />
                )}

                {activeTab === 'profile' && (
                  <ProfileScreen
                    userState={userState}
                    onChangeDisplayName={handleChangeDisplayName}
                    onToggleDemoMode={handleToggleDemoMode}
                    onBuyFreeze={handleBuyFreeze}
                    onResetProgress={handleResetProgress}
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {!activeLesson && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          mistakeCount={userState.mistakeIds.length}
        />
      )}

      <GlossaryDrawer open={glossaryOpen} onOpenChange={setGlossaryOpen} />
    </div>
  );
}

export default App;
