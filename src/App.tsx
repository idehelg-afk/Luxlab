import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { loadQuestionsByIds } from '@/data/contentLoader';
import { useLenis } from '@/hooks/useLenis';
import { splitIntoLessons } from '@/lib/lessonEngine';
import { renamePlayer, syncPlayerProgress } from '@/lib/playerDatabase';
import {
  buyStreakFreeze,
  claimDailyQuest,
  clearActiveSessionState,
  createRegisteredUserState,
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
import { RegistrationScreen } from '@/components/auth/RegistrationScreen';
import { CourseMapScreen, type ActiveLessonRequest } from '@/components/courses/CourseMapScreen';
import { GlossaryDrawer } from '@/components/courses/GlossaryDrawer';
import { LessonRunner } from '@/components/courses/LessonRunner';
import { BottomNav } from '@/components/layout/BottomNav';
import { DesktopHeader } from '@/components/layout/DesktopSidebar';
import { TopInstrumentBar } from '@/components/layout/TopInstrumentBar';
import { ProfileScreen } from '@/components/profile/ProfileScreen';
import { ReignsScreen } from '@/components/reigns/ReignsScreen';
import { ScrollProgress } from '@/components/ui/scroll-progress';
import { cn } from '@/lib/utils';
import type {
  ActiveTab,
  DailyQuestId,
  LuxQuestion,
  PlayerRecord,
  ReignsScenario,
  UserState,
} from '@/types/luxlab';

export function App() {
  const [userState, setUserState] = useState<UserState>(() => loadUserState());
  const userStateRef = useRef<UserState>(userState);
  userStateRef.current = userState;

  const [activeTab, setActiveTab] = useState<ActiveTab>('courses');
  const [activeKelvin, setActiveKelvin] = useState<number>(2700);
  const [activeLesson, setActiveLesson] = useState<ActiveLessonRequest | null>(null);
  const [busyMistakes, setBusyMistakes] = useState(false);
  const [pendingScenarioId, setPendingScenarioId] = useState<string | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const syncTimerRef = useRef<number | null>(null);

  const clearPendingSyncTimer = useCallback(() => {
    if (syncTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
  }, []);

  const isRegistered = Boolean(userState.isRegistered);
  const isLessonFocus = Boolean(activeLesson);
  const isReignsTab = !isLessonFocus && activeTab === 'reigns';

  useLenis({ paused: !isRegistered || glossaryOpen || isLessonFocus, resetKey: activeTab });

  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  useEffect(() => {
    clearPendingSyncTimer();
    if (!userState.isRegistered || !userState.playerId) return;
    const playerId = userState.playerId;
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      const latest = userStateRef.current;
      if (!latest.isRegistered || latest.playerId !== playerId) return;
      void syncPlayerProgress(playerId, latest);
    }, 600);
    return () => {
      clearPendingSyncTimer();
    };
  }, [
    clearPendingSyncTimer,
    userState.isRegistered,
    userState.playerId,
    userState.displayName,
    userState.xp,
    userState.lux,
    userState.streak,
    userState.streakFreezes,
    userState.answeredQuestionIds.length,
    userState.completedModules.length,
    userState.completedScenarioIds.length,
    userState.unlockedScenarioIds.length,
    userState.mistakeIds.length,
    userState.completedLessonsCount,
    userState.dailyProgress.claimedQuestIds.length,
  ]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-kelvin', String(activeKelvin));
    }
  }, [activeKelvin]);

  useEffect(() => {
    if (isLessonFocus && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [isLessonFocus]);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveLesson(null);
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleToggleDemoMode = useCallback((enabled: boolean) => {
    setUserState((prev) => setDemoMode(prev, enabled));
  }, []);

  const handleChangeDisplayName = useCallback((name: string) => {
    setUserState((prev) => setDisplayName(prev, name));
  }, []);

  const handleAuthenticated = useCallback((player: PlayerRecord) => {
    const nextState = createRegisteredUserState(player, userStateRef.current);
    userStateRef.current = nextState;
    setUserState(nextState);
    setActiveLesson(null);
    setActiveTab('courses');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleRenamePlayer = useCallback(
    async (name: string): Promise<{ ok: boolean; error?: string }> => {
      const current = userStateRef.current;
      if (!current.playerId) {
        setUserState((prev) => setDisplayName(prev, name));
        return { ok: true };
      }
      const res = await renamePlayer(current.playerId, name);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      setUserState((prev) =>
        prev.playerId === current.playerId ? setDisplayName(prev, res.player.name) : prev,
      );
      return { ok: true };
    },
    [],
  );

  const handleSwitchUser = useCallback(() => {
    clearPendingSyncTimer();
    const current = userStateRef.current;
    if (current.isRegistered && current.playerId) {
      void syncPlayerProgress(current.playerId, current);
    }
    const fresh = clearActiveSessionState();
    userStateRef.current = fresh;
    setUserState(fresh);
    setActiveLesson(null);
    setActiveTab('courses');
    setGlossaryOpen(false);
  }, [clearPendingSyncTimer]);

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

  const handleStartMistakes = useCallback(async () => {
    const ids = userStateRef.current.mistakeIds;
    if (ids.length === 0) return;
    setBusyMistakes(true);
    try {
      const qs = await loadQuestionsByIds(ids);
      if (qs.length === 0) return;
      const chunks = splitIntoLessons(qs);
      const chosen = chunks[0] ?? qs.slice(0, 8);
      setActiveLesson({
        title: 'Работа над ошибками',
        subtitle: `Калибровка сложных заданий (${chosen.length} шт.)`,
        questions: chosen,
      });
    } finally {
      setBusyMistakes(false);
    }
  }, []);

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
    clearPendingSyncTimer();
    const fresh = resetUserState();
    userStateRef.current = fresh;
    setUserState(fresh);
    setActiveLesson(null);
  }, [clearPendingSyncTimer]);

  const handleOpenReignsScenario = useCallback((scenarioId: string) => {
    setActiveLesson(null);
    setPendingScenarioId(scenarioId);
    setActiveTab('reigns');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleClearInitialScenario = useCallback(() => {
    setPendingScenarioId(null);
  }, []);

  if (!isRegistered) {
    return (
      <MotionConfig reducedMotion="user">
        <RegistrationScreen
          initialState={userState}
          onAuthenticated={handleAuthenticated}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-[#F7F6F2] text-[#111317] transition-colors duration-200">
        {!isLessonFocus && <ScrollProgress kelvin={activeKelvin} />}

        {!isLessonFocus && (
          <>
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
              onSelectHome={() => handleSelectTab('courses')}
            />
          </>
        )}

        <main
          className={cn(
            'flex-1 w-full',
            isLessonFocus
              ? 'min-h-[100dvh]'
              : isReignsTab
                ? 'min-h-[calc(100dvh-64px)] pb-[74px] lg:pb-0'
                : 'mx-auto max-w-[1600px] px-5 pt-5 pb-24 sm:px-8 sm:pt-7 lg:px-12 lg:pt-8 lg:pb-16',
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
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className={isReignsTab ? 'w-full min-h-[calc(100dvh-64px)]' : 'w-full'}
              >
                {activeTab === 'courses' && (
                  <CourseMapScreen
                    userState={userState}
                    onStartLesson={setActiveLesson}
                    onOpenReignsScenario={handleOpenReignsScenario}
                    onClaimQuest={handleClaimQuest}
                    onUnlockScenarioWithLux={handleUnlockScenarioWithLux}
                    onOpenProfile={() => handleSelectTab('profile')}
                    activeKelvin={activeKelvin}
                    onKelvinChange={setActiveKelvin}
                    onStartMistakes={() => void handleStartMistakes()}
                    busyMistakes={busyMistakes}
                  />
                )}

                {activeTab === 'reigns' && (
                  <ReignsScreen
                    userState={userState}
                    initialScenarioId={pendingScenarioId}
                    onClearInitialScenario={handleClearInitialScenario}
                    onScenarioWon={handleScenarioWon}
                    onEnableDemoMode={() => handleToggleDemoMode(true)}
                    onToggleDemoMode={handleToggleDemoMode}
                    onUnlockScenarioWithLux={handleUnlockScenarioWithLux}
                  />
                )}

                {activeTab === 'profile' && (
                  <ProfileScreen
                    userState={userState}
                    onChangeDisplayName={handleChangeDisplayName}
                    onRenamePlayer={handleRenamePlayer}
                    onSwitchUser={handleSwitchUser}
                    onToggleDemoMode={handleToggleDemoMode}
                    onBuyFreeze={handleBuyFreeze}
                    onResetProgress={handleResetProgress}
                    onStartMistakes={() => void handleStartMistakes()}
                    busyMistakes={busyMistakes}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>

        {!isLessonFocus && (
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
