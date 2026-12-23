'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { FlaskConical, Search, Swords } from 'lucide-react';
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
import { CAMPUS_ZONES } from '../data/schools';
import { runTestCases, type JudgeRunResult } from '../engines/judge/codeJudge';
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
import { IftttSensorSimulator, UduAppPreview } from '../components/Simulators2D';
import type { CodeLanguage, ContestWindowState } from '../types';
import { Card, CardTitle, Page, PageHeader, Segmented, Stat } from '../ui';

const CONTEST_DATE = 'Chủ Nhật 31/01/2027';
const SUBMIT_GAP_SECONDS = 15;

export const Round2DebugPage: React.FC = () => {
  const {
    state,
    currentUserCodeScoreByRound,
    labCountByRound,
    setRound2Selection,
    recordContestSubmission,
    reportLabAttempt,
    saveCodeDraft,
    setArenaWindowState,
    toggleNetworkOffline,
    setActiveTab,
  } = useArena();

  const round2Problems = useMemo(() => getProblemsByRound(2), []);
  const round2Labs = useMemo(() => getLabProblemsByRound(2), []);
  const mode = state.selectedRound2Mode;

  const [selectedLabId, setSelectedLabId] = useState(round2Labs[0].id);
  const activeLab = useMemo(
    () => round2Labs.find((l) => l.id === selectedLabId) ?? round2Labs[0],
    [round2Labs, selectedLabId]
  );

  const activeProblem = useMemo(() => {
    if (mode === 'lab' && activeLab.linkedContestProblemId) {
      return (
        CONTEST_PROBLEMS.find((p) => p.id === activeLab.linkedContestProblemId) ??
        round2Problems[0]
      );
    }
    return getProblemByRoundAndZone(2, state.selectedRound2Zone) ?? round2Problems[0];
  }, [mode, activeLab, state.selectedRound2Zone, round2Problems]);

  const [language, setLanguage] = useState<CodeLanguage>('python');
  const [code, setCode] = useState(activeProblem.starterCode.python);
  const [judgeResult, setJudgeResult] = useState<JudgeRunResult | null>(null);
  const [lastAutoSaveTime, setLastAutoSaveTime] = useState('vừa xong');
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  // Đồng hồ 90 phút và 5 giây nhận bài sau khi hết giờ (giữ tại màn, giống Vòng 3)
  const [remainingSeconds, setRemainingSeconds] = useState(89 * 60 + 42);
  const [graceSeconds, setGraceSeconds] = useState(5);
  const [storyIntroSkipped, setStoryIntroSkipped] = useState(false);

  // Mỗi bài chỉ nộp 1 lần trong 15 giây: nhớ lần nộp gần nhất của từng bài
  const [lastSubmitAt, setLastSubmitAt] = useState<Record<string, number>>({});
  const [nowMs, setNowMs] = useState(0);

  const draftKey = `${activeProblem.id}:${language}`;

  // Đổi bài hoặc đổi ngôn ngữ: nạp lại bản nháp đã lưu (nếu có) và xóa kết quả cũ.
  const [loadedDraftKey, setLoadedDraftKey] = useState<string | null>(null);
  if (loadedDraftKey !== draftKey) {
    setLoadedDraftKey(draftKey);
    setCode(state.codeDrafts[draftKey] ?? activeProblem.starterCode[language]);
    setJudgeResult(null);
  }

  // Nhịp 1 giây cho đồng hồ thi và thời gian chờ nộp lại
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (state.arenaWindowState === 'ACTIVE') {
        setRemainingSeconds((s) => Math.max(0, s - 1));
      } else if (state.arenaWindowState === 'GRACE_5S') {
        setGraceSeconds((g) => Math.max(0, g - 1));
      }
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state.arenaWindowState]);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setOfflineNotice('Đã có mạng trở lại. Bản nháp của bạn được giữ nguyên, bạn nộp bài được rồi.');
    }
  };

  // Nối máy chủ: đồng hồ đếm theo giờ đóng thật của vòng (đã gồm bù giờ). Trước giờ mở thì hiện trọn thời lượng.
  const clockNow = useNow();
  const roundClock = roundInfo(2);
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

  const lastSubmitForProblem = lastSubmitAt[activeProblem.id] ?? 0;
  const rateLimitWait =
    lastSubmitForProblem > 0
      ? Math.min(
          SUBMIT_GAP_SECONDS,
          Math.max(0, SUBMIT_GAP_SECONDS - Math.floor((nowMs - lastSubmitForProblem) / 1000))
        )
      : 0;

  const handleRun = () => {
    if (state.networkOfflineSimulated) {
      setOfflineNotice('Bạn đang mất kết nối nên chưa nộp được. Hãy kết nối lại rồi nộp bài.');
      return;
    }
    if (submitClosed) return;
    if (mode === 'contest' && rateLimitWait > 0) return;

    const res = runTestCases(language, code, activeProblem.testCases);
    setJudgeResult(res);
    if (mode === 'lab') {
      reportLabAttempt(activeLab.id, res.allPassed, language, { code });
    } else {
      recordContestSubmission(activeProblem.id, res.allPassed, language, undefined, { code, compileError: Boolean(res.compileError) });
      const now = Date.now();
      setLastSubmitAt((prev) => ({ ...prev, [activeProblem.id]: now }));
      setNowMs(now);
    }
  };

  const consentLocked = useConsentLocked();
  const isUnder16Locked = mode === 'contest' && consentLocked;

  const totalWrongR2 = round2Problems.reduce(
    (sum, p) => sum + (state.contestProgress[p.id]?.wrongAttempts ?? 0),
    0
  );
  const totalPenaltyR2 = round2Problems.reduce(
    (sum, p) => sum + (state.contestProgress[p.id]?.penaltyMinutes ?? 0),
    0
  );
  const solvedR2 = round2Problems.filter((p) => state.contestProgress[p.id]?.accepted).length;

  const practice = mode === 'lab';
  const zoneInfo = CAMPUS_ZONES.find((z) => z.id === activeProblem.zoneId);
  const buggyLine = activeProblem.buggyLine?.[language];

  return (
    <Page>
      <PageHeader
        title="Vòng 2 · Săn Bóng Ma 0 Giờ"
        description={`Mỗi bài cho sẵn một chương trình bị lỗi hoặc còn thiếu bằng Python 3, C hoặc C++17. Bạn sửa cho chạy đúng rồi nộp. Đêm thi diễn ra 20:00–21:30 ${CONTEST_DATE}, 90 phút, một đồng hồ chung cả nước.`}
        actions={
          <>
            <Segmented
              label="Chế độ làm bài"
              value={mode}
              onChange={(next) => setRound2Selection(state.selectedRound2Zone, next)}
              options={[
                {
                  value: 'contest',
                  testId: 'r2-mode-contest',
                  label: (
                    <>
                      <Swords className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Đêm thi
                    </>
                  ),
                },
                {
                  value: 'lab',
                  testId: 'r2-mode-lab',
                  label: (
                    <>
                      <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Phòng Lab
                    </>
                  ),
                },
              ]}
            />
            <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm">
              <span className="text-slate-500">Điểm vòng 2</span>
              <span className="font-mono font-bold tabular-nums text-[#0F2942]">
                {currentUserCodeScoreByRound[2]}/100
              </span>
            </div>
          </>
        }
      />

      {practice ? (
        <div className="grid grid-cols-2 gap-3">
          <Stat
            label="Bài luyện đã đúng"
            value={`${labCountByRound[2]}/${round2Labs.length}`}
            hint="Không tính điểm thi, không tính phạt"
          />
          <Stat
            label="Mốc xét giải Chuyên cần"
            value={`${Math.min(labCountByRound[2], 5)}/5`}
            hint="Cần đúng từ 5 bài luyện của vòng"
          />
        </div>
      ) : (
        <ContestStats
          windowState={state.arenaWindowState}
          remainingSeconds={displayTotalSeconds}
          graceSeconds={graceSeconds}
          extraMinutes={state.arenaExtraMinutes}
          contestDateLabel={CONTEST_DATE}
          solvedCount={solvedR2}
          problemCount={round2Problems.length}
          wrongCount={totalWrongR2}
          penaltyMinutes={totalPenaltyR2}
        />
      )}

      {offlineNotice && (
        <OfflineBanner
          message={offlineNotice}
          offline={state.networkOfflineSimulated}
          onClose={() => setOfflineNotice(null)}
        />
      )}

      {mode === 'contest' && !isUnder16Locked && state.arenaWindowState === 'GRACE_5S' && (
        <TimeUpNotice graceSeconds={graceSeconds} onBackToActive={() => handleWindowSwitch('ACTIVE')} />
      )}
      {mode === 'contest' && !isUnder16Locked && timeUp && <TimeUpNotice graceSeconds={0} />}

      {isUnder16Locked ? (
        <Under16Panel
          fullName={state.profile.fullName}
          age={state.profile.age}
          onGoLab={() => setRound2Selection(state.selectedRound2Zone, 'lab')}
          onGoRegister={() => setActiveTab('home')}
        />
      ) : mode === 'contest' && state.arenaWindowState === 'LOCKED' ? (
        <LockedPanel
          contestDateLabel={CONTEST_DATE}
          storyTitle="Chương 2: Săn Bóng Ma 0 Giờ"
          storyText={
            <>
              Có thứ gì đó đang làm xáo trộn hệ thống của Trường Thông Minh. Trong 90 phút sắp tới, bạn
              nhận 10 chương trình bị lỗi hoặc còn thiếu ở 10 khu vực (5 UDU + 5 AIoT = 100 điểm) và sửa
              cho chúng chạy đúng trở lại.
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
            problems={round2Problems}
            labs={round2Labs}
            activeZoneId={activeProblem.zoneId}
            activeLabId={activeLab.id}
            contestProgress={state.contestProgress}
            labAcceptedIds={state.labAcceptedIds}
            labCount={labCountByRound[2]}
            zoneTestIdPrefix="r2-zone-btn"
            onSelectProblem={(prob) => setRound2Selection(prob.zoneId, 'contest')}
            onSelectLab={(lab) => {
              setSelectedLabId(lab.id);
              setRound2Selection(lab.zoneId, 'lab');
            }}
          />

          <div className="min-w-0 space-y-4">
            <ProblemStatement
              problem={activeProblem}
              practice={practice}
              lab={practice ? activeLab : undefined}
              kindLabel={activeProblem.engineType === 'code_fill' ? 'Điền chỗ trống' : 'Sửa lỗi'}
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
              onRunJudge={handleRun}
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

            {activeProblem.previewType === 'ifttt_classroom' ||
            activeProblem.previewType === 'ifttt_garden' ? (
              <IftttSensorSimulator
                mode={activeProblem.previewType}
                code={code}
                language={language}
              />
            ) : activeProblem.previewType === 'udu_canteen' ||
              activeProblem.previewType === 'udu_card' ||
              activeProblem.previewType === 'udu_bus' ||
              activeProblem.previewType === 'udu_schedule' ? (
              <UduAppPreview
                mode={activeProblem.previewType}
                code={code}
                language={language}
              />
            ) : (
              <Card>
                <CardTitle icon={<Search className="h-4 w-4 text-slate-500" strokeWidth={1.75} />}>
                  Manh mối
                </CardTitle>
                <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-slate-600 marker:text-slate-300">
                  <li>
                    Chương trình ở khu{' '}
                    <strong className="text-[#0F2942]">{zoneInfo?.name}</strong>{' '}
                    {activeProblem.engineType === 'code_fill'
                      ? 'còn thiếu một đoạn mã. Đọc kỹ đề để biết đoạn đó phải làm gì.'
                      : 'đang chạy sai ở một điều kiện biên hoặc một phép so sánh.'}
                  </li>
                  {buggyLine && (
                    <li>
                      Hãy xem kỹ dòng{' '}
                      <span className="font-mono font-semibold tabular-nums text-[#0F2942]">{buggyLine}</span>,
                      dòng được tô vàng trong khung soạn mã.
                    </li>
                  )}
                  <li>
                    Bản Python 3, C và C++17 có cùng một lỗi và được chấm trên cùng bộ kiểm thử, nên
                    bạn chọn ngôn ngữ nào cũng như nhau.
                  </li>
                </ul>
              </Card>
            )}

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
      />
    </Page>
  );
};
