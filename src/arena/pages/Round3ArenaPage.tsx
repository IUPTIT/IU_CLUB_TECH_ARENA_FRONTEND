'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { FlaskConical, PenTool, RotateCcw, Swords } from 'lucide-react';
import { SubmissionHistory } from '../components/SubmissionHistory';
import { apiEnabled } from '../api/client';
import { useArena } from '../context/ArenaContext';
import { useConsentLocked, useNow } from '../hooks/session';
import { roundInfo } from '../data/schedule';
import {
  CONTEST_PROBLEMS,
  getLabProblemsByRound,
  getProblemByRoundAndZone,
  getProblemsByRound,
} from '../data/problems';
import { runTestCases, type JudgeRunResult } from '../engines/judge/codeJudge';
import {
  evaluateTurtleAgainstPreset,
  TURTLE_PRESETS,
  type TurtleExecutionResult,
  type TurtlePresetId,
} from '../engines/turtle/turtleEngine';
import {
  CodeEditorBox,
  ContestStats,
  DraftStatusLine,
  LockedPanel,
  OfflineBanner,
  ProblemRail,
  ProblemStatement,
  ResultColumnCard,
  SampleStateCard,
  ScoringRulesCard,
  TimeUpNotice,
  Under16Panel,
} from '../components/CodeEditorBox';
import { TurtleStage } from '../components/CanvasStages';
import type { CodeLanguage, ContestWindowState } from '../types';
import { Button, Card, CardTitle, Page, PageHeader, Segmented, Stat } from '../ui';

const CONTEST_DATE = 'Chủ Nhật 28/02/2027';

type ViewTab = 'contest' | 'lab' | 'turtle';

export const Round3ArenaPage: React.FC = () => {
  const {
    state,
    currentUserCodeScoreByRound,
    labCountByRound,
    setRound3Selection,
    recordContestSubmission,
    reportLabAttempt,
    saveCodeDraft,
    setArenaWindowState,
    toggleNetworkOffline,
    triggerSingleSessionDemo,
    setActiveTab,
  } = useArena();

  const round3Problems = useMemo(() => getProblemsByRound(3), []);
  const round3Labs = useMemo(() => getLabProblemsByRound(3), []);

  const mode = state.selectedRound3Mode;
  const [subView, setSubView] = useState<'code' | 'turtle_py'>('code');
  const [selectedLabId, setSelectedLabId] = useState(round3Labs[0].id);

  const activeLab = useMemo(
    () => round3Labs.find((l) => l.id === selectedLabId) ?? round3Labs[0],
    [round3Labs, selectedLabId]
  );

  const activeProblem = useMemo(() => {
    if (mode === 'lab' && activeLab.linkedContestProblemId) {
      return (
        CONTEST_PROBLEMS.find((p) => p.id === activeLab.linkedContestProblemId) ??
        round3Problems[0]
      );
    }
    return getProblemByRoundAndZone(3, state.selectedRound3Zone) ?? round3Problems[0];
  }, [mode, activeLab, state.selectedRound3Zone, round3Problems]);

  // Code Editor state
  const [language, setLanguage] = useState<CodeLanguage>('python');
  const [code, setCode] = useState(activeProblem.starterCode.python);
  const [judgeResult, setJudgeResult] = useState<JudgeRunResult | null>(null);
  const [lastAutoSaveTime, setLastAutoSaveTime] = useState('vừa xong');
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  // NTP Countdown (90 minutes + Admin Extra Time) & Grace 5s
  const [remainingSeconds, setRemainingSeconds] = useState(89 * 60 + 42);
  const [graceSeconds, setGraceSeconds] = useState(5);
  const [storyIntroSkipped, setStoryIntroSkipped] = useState(false);

  // Rate limit 15s live counter
  const [rateLimitWait, setRateLimitWait] = useState(0);

  // Direct Python Turtle sub-tab state
  const [turtlePreset, setTurtlePreset] = useState<TurtlePresetId>('star');
  const [turtleCode, setTurtleCode] = useState(
    `# Vẽ ngôi sao 5 cánh bằng lệnh Python Turtle trực tiếp\nfor i in range(5):\n    forward(120)\n    right(144)\n`
  );
  const [turtleResult, setTurtleResult] = useState<TurtleExecutionResult | null>(null);

  const draftKey = `${activeProblem.id}:${language}`;

  // Đổi bài hoặc đổi ngôn ngữ: nạp lại bản nháp đã lưu (nếu có) và xóa kết quả cũ.
  const [loadedDraftKey, setLoadedDraftKey] = useState<string | null>(null);
  if (loadedDraftKey !== draftKey) {
    setLoadedDraftKey(draftKey);
    setCode(state.codeDrafts[draftKey] ?? activeProblem.starterCode[language]);
    setJudgeResult(null);
  }

  // NTP tick every 1 second
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (state.arenaWindowState === 'ACTIVE') {
        setRemainingSeconds((s) => Math.max(0, s - 1));
      } else if (state.arenaWindowState === 'GRACE_5S') {
        setGraceSeconds((g) => Math.max(0, g - 1));
      }

      if (state.lastSubmitTimestamp > 0) {
        const diff = Math.floor((Date.now() - state.lastSubmitTimestamp) / 1000);
        setRateLimitWait(diff < 15 ? 15 - diff : 0);
      } else {
        setRateLimitWait(0);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state.arenaWindowState, state.lastSubmitTimestamp]);

  // Tự lưu bản nháp mỗi 30 giây
  useEffect(() => {
    const t = window.setInterval(() => {
      saveCodeDraft(draftKey, code);
      const d = new Date();
      setLastAutoSaveTime(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
      );
    }, 30000);
    return () => window.clearInterval(t);
  }, [draftKey, code]);

  const handleWindowSwitch = (next: ContestWindowState) => {
    setArenaWindowState(next);
    if (next === 'GRACE_5S') setGraceSeconds(5);
    if (next === 'LOCKED') setStoryIntroSkipped(false);
  };

  const handleToggleOffline = () => {
    if (!state.networkOfflineSimulated) {
      saveCodeDraft(draftKey, code);
      toggleNetworkOffline();
      setOfflineNotice(
        'Bạn đang mất kết nối. Bản nháp đã được lưu trên máy này nên bạn cứ viết tiếp. Đồng hồ thi vẫn chạy; khi có mạng lại, bạn làm tiếp trong thời gian còn lại đến 21:30.'
      );
    } else {
      toggleNetworkOffline();
      const restored = state.codeDrafts[draftKey];
      if (restored) setCode(restored);
      setOfflineNotice(
        'Đã có mạng trở lại. Bản nháp của bạn được giữ nguyên, bạn nộp bài được rồi.'
      );
    }
  };

  // Nối máy chủ: đồng hồ đếm theo giờ đóng thật của vòng (đã gồm bù giờ). Trước giờ mở thì hiện trọn thời lượng.
  const clockNow = useNow();
  const roundClock = roundInfo(3);
  const serverSeconds =
    apiEnabled && clockNow > 0
      ? Math.max(0, Math.floor((roundClock.endMs - Math.max(clockNow, roundClock.startMs)) / 1000))
      : null;
  const displayTotalSeconds = serverSeconds ?? remainingSeconds + state.arenaExtraMinutes * 60;
  // Hết 90 phút (kể cả phút bù giờ) hoặc hết 5 giây nhận bài: khóa nút nộp.
  const timeUp = state.arenaWindowState === 'ACTIVE' && displayTotalSeconds === 0;
  const submitClosed =
    mode === 'contest' &&
    (timeUp || (state.arenaWindowState === 'GRACE_5S' && graceSeconds === 0));

  const handleRunJudge = () => {
    if (state.networkOfflineSimulated) {
      setOfflineNotice('Bạn đang mất kết nối nên chưa nộp được. Hãy kết nối lại rồi nộp bài.');
      return;
    }
    if (submitClosed) {
      return;
    }

    const res = runTestCases(language, code, activeProblem.testCases);
    if (mode === 'lab') {
      setJudgeResult(res);
      reportLabAttempt(activeLab.id, res.allPassed, language, { code });
      return;
    }

    const submitInfo = recordContestSubmission(activeProblem.id, res.allPassed, language, undefined, { code, compileError: Boolean(res.compileError) });
    if (submitInfo.rateLimited) {
      setRateLimitWait(submitInfo.waitSeconds);
      return;
    }
    setJudgeResult(res);
  };

  const consentLocked = useConsentLocked();
  const isUnder16Locked = mode === 'contest' && consentLocked;

  const totalWrongR3 = round3Problems.reduce(
    (sum, p) => sum + (state.contestProgress[p.id]?.wrongAttempts ?? 0),
    0
  );
  const totalPenaltyR3 = round3Problems.reduce(
    (sum, p) => sum + (state.contestProgress[p.id]?.penaltyMinutes ?? 0),
    0
  );

  const solvedR3 = round3Problems.filter((p) => state.contestProgress[p.id]?.accepted).length;
  const practice = mode === 'lab';
  const viewTab: ViewTab = subView === 'turtle_py' ? 'turtle' : mode;

  const handleViewTab = (next: ViewTab) => {
    if (next === 'turtle') {
      setSubView('turtle_py');
      return;
    }
    setSubView('code');
    setRound3Selection(state.selectedRound3Zone, next);
  };

  return (
    <Page>
      <PageHeader
        title="Vòng 3 · Đại Chiến Bộ Não"
        description={`Bạn tự viết cả chương trình cho từng bài bằng Python 3, C hoặc C++17. Đêm thi diễn ra 20:00–21:30 ${CONTEST_DATE}, 90 phút, một đồng hồ chung cả nước.`}
        actions={
          <>
            <Segmented<ViewTab>
              label="Chế độ làm bài"
              value={viewTab}
              onChange={handleViewTab}
              options={[
                {
                  value: 'contest',
                  label: (
                    <>
                      <Swords className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Đêm thi
                    </>
                  ),
                },
                {
                  value: 'lab',
                  label: (
                    <>
                      <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Phòng Lab
                    </>
                  ),
                },
                {
                  value: 'turtle',
                  testId: 'r3-turtle-tab',
                  label: (
                    <>
                      <PenTool className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Vẽ bằng Turtle
                    </>
                  ),
                },
              ]}
            />
            <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm">
              <span className="text-slate-500">Điểm vòng 3</span>
              <span className="font-mono font-bold tabular-nums text-[#0F2942]">
                {currentUserCodeScoreByRound[3]}/100
              </span>
            </div>
          </>
        }
      />

      {subView === 'code' && !practice && (
        <ContestStats
          windowState={state.arenaWindowState}
          remainingSeconds={displayTotalSeconds}
          graceSeconds={graceSeconds}
          extraMinutes={state.arenaExtraMinutes}
          contestDateLabel={CONTEST_DATE}
          solvedCount={solvedR3}
          problemCount={round3Problems.length}
          wrongCount={totalWrongR3}
          penaltyMinutes={totalPenaltyR3}
        />
      )}

      {subView === 'code' && practice && (
        <div className="grid grid-cols-2 gap-3">
          <Stat
            label="Bài luyện đã đúng"
            value={`${labCountByRound[3]}/${round3Labs.length}`}
            hint="Không tính điểm thi, không tính phạt"
          />
          <Stat
            label="Mốc xét giải Chuyên cần"
            value={`${Math.min(labCountByRound[3], 5)}/5`}
            hint="Cần đúng từ 5 bài luyện của vòng"
          />
        </div>
      )}

      {offlineNotice && (
        <OfflineBanner
          message={offlineNotice}
          offline={state.networkOfflineSimulated}
          onClose={() => setOfflineNotice(null)}
        />
      )}

      {subView === 'code' && mode === 'contest' && !isUnder16Locked && state.arenaWindowState === 'GRACE_5S' && (
        <TimeUpNotice graceSeconds={graceSeconds} onBackToActive={() => handleWindowSwitch('ACTIVE')} />
      )}
      {subView === 'code' && mode === 'contest' && !isUnder16Locked && timeUp && <TimeUpNotice graceSeconds={0} />}

      {subView === 'turtle_py' ? (
        /* Vẽ hình bằng Python Turtle: gõ lệnh trực tiếp */
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <Card className="min-w-0 space-y-3">
            <CardTitle
              icon={<PenTool className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}
              hint={
                <Button
                  size="sm"
                  onClick={() => setTurtleCode(TURTLE_PRESETS[turtlePreset].referencePython)}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Nạp mã mẫu
                </Button>
              }
            >
              Vẽ hình bằng Python Turtle
            </CardTitle>
            <p className="text-[13px] leading-relaxed text-slate-600">
              Bạn gõ lệnh rồi bấm chạy ở khung bên cạnh để xem rùa vẽ. Dùng được{' '}
              <code className="font-mono text-xs">forward()</code>,{' '}
              <code className="font-mono text-xs">backward()</code>,{' '}
              <code className="font-mono text-xs">right()</code>,{' '}
              <code className="font-mono text-xs">left()</code>,{' '}
              <code className="font-mono text-xs">penup()</code>,{' '}
              <code className="font-mono text-xs">pendown()</code>,{' '}
              <code className="font-mono text-xs">color()</code> và vòng lặp{' '}
              <code className="font-mono text-xs">for i in range(n):</code>
            </p>
            <textarea
              aria-label="Mã Python Turtle trực tiếp"
              value={turtleCode}
              onChange={(e) => setTurtleCode(e.target.value)}
              rows={11}
              spellCheck={false}
              className="w-full rounded-xl border border-slate-800 bg-[#111827] p-3.5 font-mono text-[13px] leading-6 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F2942]/20"
            />
          </Card>
          <div className="min-w-0">
            <TurtleStage
              presetId={turtlePreset}
              showPresetSwitcher
              onPresetChange={(p) => {
                setTurtlePreset(p);
                setTurtleResult(null);
              }}
              result={turtleResult}
              onRun={() => setTurtleResult(evaluateTurtleAgainstPreset(turtleCode, turtlePreset))}
              onReset={() => setTurtleResult(null)}
            />
          </div>
        </div>
      ) : isUnder16Locked ? (
        <Under16Panel
          fullName={state.profile.fullName}
          age={state.profile.age}
          onGoLab={() => setRound3Selection(state.selectedRound3Zone, 'lab')}
          onGoRegister={() => setActiveTab('home')}
        />
      ) : mode === 'contest' && state.arenaWindowState === 'LOCKED' ? (
        <LockedPanel
          contestDateLabel={CONTEST_DATE}
          storyTitle="Chương 3: Đại Chiến Bộ Não"
          storyText={
            <>
              Hệ thống điều khiển cũ của Trường Thông Minh đã ngừng phản hồi. Trong 90 phút sắp tới, bạn
              sẽ tự tay viết lại bộ não thuật toán cho 10 khu vực (5 UDU + 5 AIoT = 100 điểm): từ tách
              bản tin cảm biến KEY:VALUE, bộ điều khiển bơm hysteresis đến xếp lịch Hội trường và tối ưu
              công suất Trạm điện 3 cảm biến.
            </>
          }
          storySkipped={storyIntroSkipped}
          onSkipStory={() => setStoryIntroSkipped(true)}
          onOpenRoom={() => handleWindowSwitch('ACTIVE')}
        />
      ) : (
        /* Khung làm bài: danh sách bài, đề và trình soạn mã, kết quả */
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_330px]">
          <ProblemRail
            mode={mode}
            problems={round3Problems}
            labs={round3Labs}
            activeZoneId={activeProblem.zoneId}
            activeLabId={activeLab.id}
            contestProgress={state.contestProgress}
            labAcceptedIds={state.labAcceptedIds}
            labCount={labCountByRound[3]}
            zoneTestIdPrefix="r3-zone-btn"
            onSelectProblem={(prob) => setRound3Selection(prob.zoneId, 'contest')}
            onSelectLab={(lab) => {
              setSelectedLabId(lab.id);
              setRound3Selection(lab.zoneId, 'lab');
            }}
          />

          <div className="min-w-0 space-y-4">
            <ProblemStatement
              problem={activeProblem}
              practice={practice}
              lab={practice ? activeLab : undefined}
              solved={
                practice
                  ? state.labAcceptedIds.includes(activeLab.id)
                  : !!state.contestProgress[activeProblem.id]?.accepted
              }
            />

            <DraftStatusLine lastSaved={lastAutoSaveTime} offline={state.networkOfflineSimulated} />

            <CodeEditorBox
              problem={activeProblem}
              language={language}
              onLanguageChange={setLanguage}
              code={code}
              onCodeChange={(val) => {
                setCode(val);
                saveCodeDraft(draftKey, val);
              }}
              onRunJudge={handleRunJudge}
              allowSolution={!apiEnabled || mode === 'lab'}
              onLoadSolution={() => {
                const sol = activeProblem.solutionCode[language];
                setCode(sol);
                saveCodeDraft(draftKey, sol);
              }}
              onResetStarter={() => {
                const st = activeProblem.starterCode[language];
                setCode(st);
                saveCodeDraft(draftKey, st);
              }}
              judgeResult={judgeResult}
              disabled={submitClosed}
              rateLimitSeconds={mode === 'contest' ? rateLimitWait : 0}
              runButtonLabel={mode === 'contest' ? 'Nộp bài' : 'Chạy thử và chấm'}
              hideResult
              practice={practice}
            />
          </div>

          <div className="min-w-0 space-y-4 lg:col-start-2 xl:col-start-3">
            <ResultColumnCard
              result={judgeResult}
              problem={activeProblem}
              language={language}
              practice={practice}
            />
            <ScoringRulesCard practice={practice} />
          </div>
        </div>
      )}

      <SubmissionHistory problemId={mode === 'lab' ? activeLab.id : activeProblem.id} mode={mode === 'lab' ? 'LAB' : 'CONTEST'} />

      <SampleStateCard
        windowState={state.arenaWindowState}
        onWindowChange={handleWindowSwitch}
        offline={state.networkOfflineSimulated}
        onToggleOffline={handleToggleOffline}
        onSecondDevice={triggerSingleSessionDemo}
      />
    </Page>
  );
};
