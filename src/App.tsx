import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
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
import { DesktopHeader } from '@/components/layout/DesktopSidebar';
import { TopInstrumentBar } from '@/components/layout/TopInstrumentBar';
import { ProfileScreen } from '@/components/profile/ProfileScreen';
import { ReignsScreen } from '@/components/reigns/ReignsScreen';
import { cn } from '@/lib/utils';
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

  const isReignsTab = !activeLesson && activeTab === 'reigns';

  return (
    <MotionConfig reducedMotion="user">
      <div className="editorial-canvas flex min-h-dvh flex-col bg-[#0E1012] text-[var(--text-primary)]">
      <DesktopHeader
        userState={userState}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenGlossary={() => setGlossaryOpen(true)}
      />

      <TopInstrumentBar
        xp={userState.xp}
        streak={userState.streak}
        lux={userState.lux}
        onOpenGlossary={() => setGlossaryOpen(true)}
      />

      <main
        className={cn(
          'flex-1 w-full pb-24 lg:pb-12',
          isReignsTab
            ? 'mx-auto max-w-[1440px] px-3 pt-3 sm:px-6 lg:px-8 lg:pt-5'
            : 'mx-auto max-w-[1320px] px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8',
        )}
      >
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

      {!activeLesson && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          mistakeCount={userState.mistakeIds.length}
        />
      )}

      <GlossaryDrawer open={glossaryOpen} onOpenChange={setGlossaryOpen} />
      </div>
    </MotionConfig>
  );
}

export default App;
