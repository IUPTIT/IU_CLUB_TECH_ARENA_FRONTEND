'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, SearchX } from 'lucide-react';
import { useArena } from '../../context/ArenaContext';
import { HIGH_SCHOOLS, PROVINCES } from '../../data/schools';
import type { RoundNumber } from '../../types';
import { apiEnabled, type BoardScope } from '../../api/client';
import { Badge, Button, Card, EmptyState, Segmented, cx, inputClass } from '../../ui';
import {
  REGION_LABEL,
  SampleNote,
  TableCard,
  TableScroll,
  numClass,
  rowClass,
  tdClass,
  thClass,
} from './parts';
import { Select } from '@/components/Select';

type BoardKind = 'round' | 'season' | 'school';

// Ngày công bố chính thức theo lịch cuộc thi. Trạng thái "đã công bố" hiện chưa có trong
// dữ liệu dùng chung nên mọi bảng đang ở trạng thái tạm thời.
const OFFICIAL_DATE: Record<'r1' | 'r2' | 'r3' | 'season' | 'school', string> = {
  r1: '24/01/2027',
  r2: '04/02/2027',
  r3: '07/03/2027',
  season: '07/03/2027',
  school: '07/03/2027',
};
const IS_OFFICIAL: Record<keyof typeof OFFICIAL_DATE, boolean> = {
  r1: false,
  r2: false,
  r3: false,
  season: false,
  school: false,
};

const SCOPE_OF: Record<keyof typeof OFFICIAL_DATE, BoardScope> = {
  r1: 'ROUND_1',
  r2: 'ROUND_2',
  r3: 'ROUND_3',
  season: 'SEASON',
  school: 'SCHOOL',
};
const dayMonth = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

function BoardStatus({ board }: { board: keyof typeof OFFICIAL_DATE }) {
  const { publication } = useArena();
  if (apiEnabled) {
    // Có máy chủ: trạng thái theo đúng lần công bố của Ban Tổ chức.
    const pub = publication[SCOPE_OF[board]];
    if (!pub) {
      return (
        <>
          <Badge>Chưa công bố</Badge>
          <span>Điểm đang cập nhật theo bài nộp; dự kiến công bố chính thức {OFFICIAL_DATE[board]}</span>
        </>
      );
    }
    return pub.status === 'OFFICIAL' ? (
      <>
        <Badge tone="success">Chính thức</Badge>
        <span>Công bố lúc {dayMonth(pub.publishedAt)}</span>
      </>
    ) : (
      <>
        <Badge tone="warn">Tạm thời</Badge>
        <span>{pub.appealDeadlineAt ? `Nhận khiếu nại tới ${dayMonth(pub.appealDeadlineAt)}` : 'Đang nhận khiếu nại'}</span>
      </>
    );
  }
  const official = IS_OFFICIAL[board];
  return (
    <>
      <Badge tone={official ? 'success' : 'warn'}>{official ? 'Chính thức' : 'Tạm thời'}</Badge>
      <span>
        {official ? `Công bố ngày ${OFFICIAL_DATE[board]}` : `Công bố chính thức ${OFFICIAL_DATE[board]}`}
      </span>
    </>
  );
}

const YouBadge = () => (
  <Badge tone="udu" className="ml-1.5 align-middle">
    Bạn
  </Badge>
);

const Dash = () => <span className="text-slate-400">—</span>;

export const LeaderboardsSection: React.FC = () => {
  const { state, roundRankings, seasonRankings, schoolRankings } = useArena();

  const [boardKind, setBoardKind] = useState<BoardKind>('round');
  const [selectedRound, setSelectedRound] = useState<RoundNumber>(1);

  // Public Leaderboard Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProvince, setFilterProvince] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [filterGrade, setFilterGrade] = useState<'' | '10' | '11' | '12'>('');

  const currentRoundRows = roundRankings[selectedRound];

  const schoolProvinceByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of HIGH_SCHOOLS) {
      map.set(s.name, s.province);
    }
    if (state.profile.schoolName && state.profile.province) {
      map.set(state.profile.schoolName, state.profile.province);
    }
    return map;
  }, [state.profile.schoolName, state.profile.province]);

  const availableSchoolsForFilter = useMemo(() => {
    const base = filterProvince
      ? HIGH_SCHOOLS.filter((s) => s.province === filterProvince)
      : HIGH_SCHOOLS;
    const names = new Set(base.map((s) => s.name));
    if (
      state.profile.schoolName &&
      (!filterProvince || state.profile.province === filterProvince)
    ) {
      names.add(state.profile.schoolName);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [filterProvince, state.profile.schoolName, state.profile.province]);

  const matchesGrade = (gradeClass: string, grade: '' | '10' | '11' | '12') => {
    if (!grade) return true;
    return gradeClass.includes(`Khối ${grade}`) || new RegExp(`\\b${grade}`).test(gradeClass);
  };

  const filteredRoundRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentRoundRows.filter((row) => {
      const prov = row.isCurrentUser
        ? state.profile.province
        : (schoolProvinceByName.get(row.schoolName) ?? '');
      if (filterProvince && prov !== filterProvince) return false;
      if (filterSchool && row.schoolName !== filterSchool) return false;
      if (!matchesGrade(row.gradeClass, filterGrade)) return false;
      if (
        q &&
        !row.fullName.toLowerCase().includes(q) &&
        !row.nickname.toLowerCase().includes(q) &&
        !row.schoolName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    currentRoundRows,
    searchQuery,
    filterProvince,
    filterSchool,
    filterGrade,
    schoolProvinceByName,
    state.profile.province,
  ]);

  const filteredSeasonRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seasonRankings.filter((row) => {
      const prov = row.isCurrentUser
        ? state.profile.province
        : (schoolProvinceByName.get(row.schoolName) ?? '');
      if (filterProvince && prov !== filterProvince) return false;
      if (filterSchool && row.schoolName !== filterSchool) return false;
      if (!matchesGrade(row.gradeClass, filterGrade)) return false;
      if (
        q &&
        !row.fullName.toLowerCase().includes(q) &&
        !row.nickname.toLowerCase().includes(q) &&
        !row.schoolName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    seasonRankings,
    searchQuery,
    filterProvince,
    filterSchool,
    filterGrade,
    schoolProvinceByName,
    state.profile.province,
  ]);

  const filteredSchoolRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schoolRankings.filter((sc) => {
      if (filterProvince && sc.province !== filterProvince) return false;
      if (filterSchool && sc.schoolName !== filterSchool) return false;
      if (
        q &&
        !sc.schoolName.toLowerCase().includes(q) &&
        !sc.province.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [schoolRankings, searchQuery, filterProvince, filterSchool]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() || filterProvince || filterSchool || filterGrade
  );

  const resetFilters = () => {
    setSearchQuery('');
    setFilterProvince('');
    setFilterSchool('');
    setFilterGrade('');
  };

  const activeTotalCount =
    boardKind === 'round'
      ? currentRoundRows.length
      : boardKind === 'season'
        ? seasonRankings.length
        : schoolRankings.length;

  const activeShownCount =
    boardKind === 'round'
      ? filteredRoundRows.length
      : boardKind === 'season'
        ? filteredSeasonRows.length
        : filteredSchoolRows.length;

  const emptyRow = (colSpan: number, what: string) => (
    <tr className="border-t border-slate-100">
      <td colSpan={colSpan}>
        <EmptyState
          icon={<SearchX className="h-6 w-6" strokeWidth={1.75} />}
          title={hasActiveFilters ? `Không có ${what} nào khớp bộ lọc` : "Chưa có kết quả"}
          description={
            hasActiveFilters
              ? "Thử bỏ bớt điều kiện hoặc tìm bằng từ khóa khác."
              : "Bảng xếp hạng hiện sau khi đêm thi kết thúc và bài đã được chấm. Đêm thi đầu tiên: 20:00 Chủ nhật 17/01/2027."
          }
          action={
            hasActiveFilters ? (
              <Button size="sm" onClick={resetFilters}>
                Xóa bộ lọc
              </Button>
            ) : undefined
          }
        />
      </td>
    </tr>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<BoardKind>
          label="Chọn bảng xếp hạng"
          value={boardKind}
          onChange={setBoardKind}
          options={[
            { value: 'round', label: 'Bảng Vòng', testId: 'board-kind-round' },
            { value: 'season', label: 'Bảng Toàn mùa', testId: 'board-kind-season' },
            { value: 'school', label: 'Bảng Trường', testId: 'board-kind-school' },
          ]}
        />
        {boardKind === 'round' && (
          <Segmented<'1' | '2' | '3'>
            label="Chọn vòng thi"
            value={String(selectedRound) as '1' | '2' | '3'}
            onChange={(v) => setSelectedRound(Number(v) as RoundNumber)}
            options={[
              { value: '1', label: 'Vòng 1' },
              { value: '2', label: 'Vòng 2' },
              { value: '3', label: 'Vòng 3' },
            ]}
          />
        )}
      </div>

      {/* Bộ lọc */}
      <Card as="div" className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          <div className="relative col-span-2 lg:col-span-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              data-testid="leaderboard-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên, biệt danh, trường"
              aria-label="Tìm kiếm trên bảng xếp hạng"
              className={cx(inputClass, 'pl-9')}
            />
          </div>

          <Select
            data-testid="leaderboard-province-filter"
            value={filterProvince}
            onChange={(e) => {
              setFilterProvince(e.target.value);
              setFilterSchool('');
            }}
            aria-label="Lọc theo Tỉnh hoặc Thành phố"
            className={cx(inputClass, 'col-span-2 sm:col-span-1')}
          >
            <option value="">Mọi tỉnh, thành phố</option>
            {PROVINCES.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} ({REGION_LABEL[p.region]})
              </option>
            ))}
          </Select>

          <Select
            data-testid="leaderboard-school-filter"
            value={filterSchool}
            onChange={(e) => setFilterSchool(e.target.value)}
            aria-label="Lọc theo Trường THPT"
            className={cx(inputClass, 'col-span-2 sm:col-span-1')}
          >
            <option value="">Mọi trường THPT</option>
            {availableSchoolsForFilter.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>

          <Select
            data-testid="leaderboard-grade-filter"
            value={filterGrade}
            onChange={(e) => setFilterGrade(e.target.value as '' | '10' | '11' | '12')}
            disabled={boardKind === 'school'}
            aria-label="Lọc theo Khối lớp"
            className={cx(inputClass, 'col-span-2 sm:col-span-1')}
          >
            <option value="">
              {boardKind === 'school' ? 'Khối lớp (chỉ cho bảng cá nhân)' : 'Mọi khối lớp'}
            </option>
            <option value="10">Khối 10</option>
            <option value="11">Khối 11</option>
            <option value="12">Khối 12</option>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span data-testid="leaderboard-filter-count" className="font-mono tabular-nums">
            Hiển thị <strong className="text-[#0F2942]">{activeShownCount}</strong> / {activeTotalCount}
          </span>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              data-testid="leaderboard-reset-filters"
              onClick={resetFilters}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Xóa bộ lọc
            </Button>
          )}
        </div>
      </Card>

      {/* Bảng Vòng */}
      {boardKind === 'round' && (
        <TableCard
          title={`Bảng Vòng ${selectedRound}`}
          hint={
            <>
              <BoardStatus board={`r${selectedRound}` as 'r1' | 'r2' | 'r3'} />
              {state.article4AppliedRounds[selectedRound] && (
                <Badge tone="warn">Đã cộng 6 điểm theo Điều 4 Thể lệ</Badge>
              )}
              <SampleNote />
            </>
          }
          footer={
            <>
              Điểm vòng = điểm Code (tối đa 100) + điểm lan tỏa (tối đa 10), cao nhất 110; về 0 khi
              sang vòng mới. Mỗi vòng xét 26 Giải Tháng. Bằng điểm thì xét lần lượt: điểm Code cao
              hơn, thời gian phạt thấp hơn, giải được nhiều bài Trùm cuối hơn, lần nộp đúng cuối
              cùng sớm hơn.
            </>
          }
        >
          <TableScroll minWidth={820}>
            <thead>
              <tr>
                <th className={thClass}>Hạng</th>
                <th className={thClass}>Thí sinh</th>
                <th className={thClass}>Trường, lớp</th>
                <th className={cx(thClass, 'text-right')}>Code</th>
                <th className={cx(thClass, 'text-right')}>Lan tỏa</th>
                <th className={cx(thClass, 'text-right')}>Tổng</th>
                <th className={cx(thClass, 'text-right')}>Phạt (phút)</th>
                <th className={cx(thClass, 'text-right')}>Bài Lab</th>
                <th className={thClass}>Giải dự kiến</th>
              </tr>
            </thead>
            <tbody>
              {filteredRoundRows.length === 0
                ? emptyRow(9, 'thí sinh')
                : filteredRoundRows.map((row) => (
                    <tr key={row.contestantId} className={rowClass(row.isCurrentUser)}>
                      <td className={cx(tdClass, 'font-mono font-semibold tabular-nums text-[#0F2942]')}>
                        {row.rank}
                      </td>
                      <td className={tdClass}>
                        <div className="font-semibold text-[#0F2942]">
                          {row.fullName}
                          {row.isCurrentUser && <YouBadge />}
                        </div>
                        <div className="text-xs text-slate-500">@{row.nickname}</div>
                      </td>
                      <td className={cx(tdClass, 'text-slate-700')}>
                        <div>{row.schoolName}</div>
                        <div className="text-xs text-slate-500">{row.gradeClass}</div>
                      </td>
                      <td className={cx(tdClass, numClass, 'text-slate-700')}>{row.codeScore}</td>
                      <td className={cx(tdClass, numClass, 'text-slate-700')}>+{row.shareScore}</td>
                      <td className={cx(tdClass, numClass, 'font-bold text-[#0F2942]')}>
                        {row.totalRi}
                      </td>
                      <td className={cx(tdClass, numClass, 'text-slate-500')}>
                        {row.penaltyMinutes}
                      </td>
                      <td className={cx(tdClass, numClass, 'text-slate-500')}>
                        {row.labAccepted}/5
                      </td>
                      <td className={tdClass}>
                        {row.projectedAward ? <Badge>{row.projectedAward}</Badge> : <Dash />}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </TableScroll>
        </TableCard>
      )}

      {/* Bảng Toàn mùa */}
      {boardKind === 'season' && (
        <TableCard
          title="Bảng Toàn mùa"
          hint={
            <>
              <BoardStatus board="season" />
              <SampleNote />
            </>
          }
          footer={
            <>
              Điểm toàn mùa = tổng điểm Code của 3 đêm thi, cao nhất 300; không cộng điểm lan tỏa.
              Phải dự từ 2 đêm thi mới được xét Top 11. Bằng điểm thì xét lần lượt: tổng thời gian
              phạt thấp hơn, giải được nhiều bài Trùm cuối hơn, ưu tiên cân bằng vùng miền và
              trường mới; vẫn hòa thì đồng hạng và chia đều thưởng.
            </>
          }
        >
          <TableScroll minWidth={900}>
            <thead>
              <tr>
                <th className={thClass}>Hạng</th>
                <th className={thClass}>Thí sinh</th>
                <th className={thClass}>Trường, lớp</th>
                <th className={cx(thClass, 'text-right')}>Vòng 1</th>
                <th className={cx(thClass, 'text-right')}>Vòng 2</th>
                <th className={cx(thClass, 'text-right')}>Vòng 3</th>
                <th className={cx(thClass, 'text-right')}>Tổng</th>
                <th className={cx(thClass, 'text-right')}>Phạt (phút)</th>
                <th className={cx(thClass, 'text-right')}>Bài Trùm</th>
                <th className={thClass}>Bậc</th>
                <th className={thClass}>Giải dự kiến</th>
              </tr>
            </thead>
            <tbody>
              {filteredSeasonRows.length === 0
                ? emptyRow(11, 'thí sinh')
                : filteredSeasonRows.map((row) => (
                    <tr key={row.contestantId} className={rowClass(row.isCurrentUser)}>
                      <td className={cx(tdClass, 'font-mono font-semibold tabular-nums text-[#0F2942]')}>
                        {row.rank}
                      </td>
                      <td className={tdClass}>
                        <div className="font-semibold text-[#0F2942]">
                          {row.fullName}
                          {row.isCurrentUser && <YouBadge />}
                        </div>
                        <div className="text-xs text-slate-500">
                          Dự {row.roundsCount}/3 vòng
                          {!row.eligibleForSeason && (
                            <span className="text-rose-700"> · chưa đủ 2 vòng</span>
                          )}
                        </div>
                      </td>
                      <td className={cx(tdClass, 'text-slate-700')}>
                        <div>{row.schoolName}</div>
                        <div className="text-xs text-slate-500">
                          {row.gradeClass} · {REGION_LABEL[row.region]}
                          {row.isNewSchoolRepresentative ? ' · Đại diện trường mới' : ''}
                        </div>
                      </td>
                      <td className={cx(tdClass, numClass, 'text-slate-700')}>{row.r1Code}</td>
                      <td className={cx(tdClass, numClass, 'text-slate-700')}>{row.r2Code}</td>
                      <td className={cx(tdClass, numClass, 'text-slate-700')}>{row.r3Code}</td>
                      <td className={cx(tdClass, numClass, 'font-bold text-[#0F2942]')}>
                        {row.totalT}
                      </td>
                      <td className={cx(tdClass, numClass, 'text-slate-500')}>{row.totalPenalty}</td>
                      <td className={cx(tdClass, numClass, 'text-slate-500')}>
                        {row.totalBossSolved}
                      </td>
                      <td className={cx(tdClass, 'whitespace-nowrap text-slate-700')}>
                        {row.honorRank}
                      </td>
                      <td className={tdClass}>
                        {row.projectedAward ? <Badge>{row.projectedAward}</Badge> : <Dash />}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </TableScroll>
        </TableCard>
      )}

      {/* Bảng Trường */}
      {boardKind === 'school' && (
        <TableCard
          title="Bảng Trường THPT Tiên phong"
          hint={
            <>
              <BoardStatus board="school" />
              <SampleNote />
            </>
          }
          footer={
            <>
              Điểm trường = số lượt dự thi hợp lệ × 1 + số giải cá nhân × 10. Top 3 trường nhận
              giải 1.000.000 đồng mỗi trường. Bằng điểm thì xét trường có giải cá nhân cấp cao hơn.
            </>
          }
        >
          <TableScroll minWidth={680}>
            <thead>
              <tr>
                <th className={thClass}>Hạng</th>
                <th className={thClass}>Trường THPT</th>
                <th className={thClass}>Tỉnh, thành phố</th>
                <th className={cx(thClass, 'text-right')}>Lượt dự hợp lệ</th>
                <th className={cx(thClass, 'text-right')}>Giải cá nhân</th>
                <th className={cx(thClass, 'text-right')}>Điểm trường</th>
                <th className={thClass}>Xét giải</th>
              </tr>
            </thead>
            <tbody>
              {filteredSchoolRows.length === 0
                ? emptyRow(7, 'trường')
                : filteredSchoolRows.map((sc) => {
                    const mine = sc.schoolName === state.profile.schoolName;
                    return (
                      <tr key={sc.schoolId} className={rowClass(mine)}>
                        <td className={cx(tdClass, 'font-mono font-semibold tabular-nums text-[#0F2942]')}>
                          {sc.rank}
                        </td>
                        <td className={cx(tdClass, 'font-semibold text-[#0F2942]')}>
                          {sc.schoolName}
                          {mine && (
                            <Badge tone="udu" className="ml-1.5 align-middle">
                              Trường bạn
                            </Badge>
                          )}
                        </td>
                        <td className={cx(tdClass, 'text-slate-700')}>
                          {sc.province} · {REGION_LABEL[sc.region]}
                        </td>
                        <td className={cx(tdClass, numClass, 'text-slate-700')}>{sc.validEntries}</td>
                        <td className={cx(tdClass, numClass, 'text-slate-700')}>{sc.awardsCount}</td>
                        <td className={cx(tdClass, numClass, 'font-bold text-[#0F2942]')}>
                          {sc.scoreS}
                        </td>
                        <td className={tdClass}>
                          {sc.rank <= 3 ? <Badge tone="success">Top 3</Badge> : <Dash />}
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </TableScroll>
        </TableCard>
      )}
    </div>
  );
};
