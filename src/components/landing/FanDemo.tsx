"use client";

import type React from "react";

import { useState } from "react";
import { Select } from "@/components/Select";

type Op = ">" | ">=" | "<" | "<=";
type Cmd = "BAT_QUAT" | "TAT_QUAT";

const OPS: { value: Op; label: string }[] = [
  { value: ">", label: ">" },
  { value: ">=", label: "≥" },
  { value: "<", label: "<" },
  { value: "<=", label: "≤" },
];
const CMDS: Cmd[] = ["BAT_QUAT", "TAT_QUAT"];
const LIMIT = 30;
// Đề: từ 30 độ trở lên thì bật quạt.
const TESTS = [24, 29, 30, 36];

function compare(t: number, op: Op): boolean {
  if (op === ">") return t > LIMIT;
  if (op === ">=") return t >= LIMIT;
  if (op === "<") return t < LIMIT;
  return t <= LIMIT;
}

function expected(t: number): Cmd {
  return t >= LIMIT ? "BAT_QUAT" : "TAT_QUAT";
}

const selectClass =
  "h-9 rounded-lg border border-white/15 bg-[#1f2026] px-2.5 font-mono text-sm font-semibold text-white hover:border-white/30";

export function FanDemo() {
  const [op, setOp] = useState<Op>(">");
  const [thenCmd, setThenCmd] = useState<Cmd>("BAT_QUAT");
  const [elseCmd, setElseCmd] = useState<Cmd>("TAT_QUAT");
  const [temp, setTemp] = useState(30);
  const [ran, setRan] = useState(false);

  const run = (t: number): Cmd => (compare(t, op) ? thenCmd : elseCmd);
  const fanOn = run(temp) === "BAT_QUAT";
  const results = TESTS.map((t) => ({ t, want: expected(t), got: run(t) }));
  const passed = results.filter((r) => r.got === r.want).length;
  const allPassed = passed === TESTS.length;

  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setRan(false);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10">
      {/* Chương trình ghép bằng khối lệnh */}
      <div className="rounded-xl border border-line bg-surface p-5 sm:p-7">
        <p className="text-base font-semibold">
          Đọc nhiệt độ phòng <span className="num">t</span> (°C). Từ{" "}
          <span className="num">30</span> độ trở lên thì bật quạt, còn lại thì tắt.
        </p>
        <div className="mt-6 flex flex-col items-start text-[15px] font-semibold text-white">
          <div className="fan-block rounded-t-2xl rounded-br-md px-4 py-2.5" style={{ "--blk": "255, 194, 51" } as React.CSSProperties}>
            Khi chương trình chạy
          </div>
          <div className="fan-block rounded-r-md px-4 py-2.5" style={{ "--blk": "255, 107, 129" } as React.CSSProperties}>
            cho <span className="num">t</span> bằng{" "}
            <span className="rounded bg-white/10 px-2 py-1">đọc cảm biến nhiệt độ</span>
          </div>
          <div className="fan-block w-full max-w-md rounded-r-md rounded-bl-md" style={{ "--blk": "92, 200, 255" } as React.CSSProperties}>
            <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
              <label htmlFor="fan-op">
                nếu <span className="num">t</span>
              </label>
              <Select
                id="fan-op"
                aria-label="Phép so sánh"
                className={selectClass}
                value={op}
                onChange={(e) => edit(setOp)(e.target.value as Op)}
              >
                {OPS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
              <span className="num rounded bg-white/10 px-2 py-1">{LIMIT}</span>
              <span>thì</span>
            </div>
            <div className="fan-block ml-5 flex flex-wrap items-center gap-2 rounded-l-md px-4 py-2.5" style={{ "--blk": "45, 212, 191" } as React.CSSProperties}>
              <label htmlFor="fan-then">xuất lệnh</label>
              <Select
                id="fan-then"
                className={selectClass}
                value={thenCmd}
                onChange={(e) => edit(setThenCmd)(e.target.value as Cmd)}
              >
                {CMDS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div className="px-4 py-2">nếu không</div>
            <div className="fan-block ml-5 flex flex-wrap items-center gap-2 rounded-l-md px-4 py-2.5" style={{ "--blk": "45, 212, 191" } as React.CSSProperties}>
              <label htmlFor="fan-else">xuất lệnh</label>
              <Select
                id="fan-else"
                className={selectClass}
                value={elseCmd}
                onChange={(e) => edit(setElseCmd)(e.target.value as Cmd)}
              >
                {CMDS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div className="h-3" />
          </div>
        </div>

        <pre className="mt-6 overflow-x-auto rounded-lg bg-code p-4 font-mono text-sm leading-6 text-slate-100">
          <code>{`t = int(input())
if t ${op} ${LIMIT}:
    print("${thenCmd}")
else:
    print("${elseCmd}")`}</code>
        </pre>
        <p className="mt-2 text-sm text-muted">Mã Python 3 sinh ra từ các khối lệnh ở trên.</p>
      </div>

      {/* Kết quả */}
      <div className="flex flex-col gap-5">
        <div className="rounded-xl border border-line bg-surface p-5 sm:p-7">
          <div className="flex items-center gap-4">
            <svg
              viewBox="0 0 64 64"
              className={`h-16 w-16 shrink-0 ${fanOn ? "motion-safe:animate-[spin_0.9s_linear_infinite]" : ""}`}
              aria-hidden="true"
            >
              <g fill={fanOn ? "#2DD4BF" : "#7C89B5"}>
                <path d="M32 30C26 18 30 6 38 6s8 12-2 24z" />
                <path d="M34 32c12-6 24-2 24 6s-12 8-24-2z" />
                <path d="M32 34c6 12 2 24-6 24s-8-12 2-24z" />
                <path d="M30 32C18 38 6 34 6 26s12-8 24 2z" />
              </g>
              <circle cx="32" cy="32" r="5" fill="#F3F6FF" />
            </svg>
            <div>
              <p className="text-lg font-bold">Quạt lớp 10A1 {fanOn ? "đang chạy" : "đang tắt"}</p>
              <p className="num text-sm text-muted">
                t = {temp} °C → {run(temp)}
              </p>
            </div>
          </div>
          <label htmlFor="fan-temp" className="mt-5 block text-sm font-semibold">
            Kéo để đổi nhiệt độ phòng
          </label>
          <input
            id="fan-temp"
            type="range"
            min={20}
            max={42}
            value={temp}
            onChange={(e) => setTemp(Number(e.target.value))}
            className="mt-2 w-full accent-[#2DD4BF]"
          />
          <div className="num flex justify-between text-xs text-muted">
            <span>20°C</span>
            <span>30°C</span>
            <span>42°C</span>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 sm:p-7">
          <button type="button" className="ts-button is-navy" onClick={() => setRan(true)}>
            Chấm 4 bộ kiểm thử
          </button>
          <div aria-live="polite" className="mt-5">
            {ran && (
              <>
                <table className="w-full text-left text-sm">
                  <thead className="text-muted">
                    <tr>
                      <th className="py-1.5 font-semibold">t</th>
                      <th className="py-1.5 font-semibold">Cần xuất</th>
                      <th className="py-1.5 font-semibold">Bạn xuất</th>
                      <th className="py-1.5 font-semibold">Kết quả</th>
                    </tr>
                  </thead>
                  <tbody className="num">
                    {results.map((r) => (
                      <tr key={r.t} className="border-t border-line">
                        <td className="py-2">{r.t}</td>
                        <td className="py-2">{r.want}</td>
                        <td className="py-2">{r.got}</td>
                        <td
                          className={`py-2 font-sans font-bold ${r.got === r.want ? "text-aiot" : "text-crimson"}`}
                        >
                          {r.got === r.want ? "Đúng" : "Sai"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-4 text-base leading-relaxed">
                  {allPassed ? (
                    <>
                      <strong>Qua cả 4 bộ.</strong> Bạn vừa viết một câu lệnh điều kiện. Bốn bài
                      Khởi động của Vòng 1 cũng là kéo thả khối lệnh như thế này.
                    </>
                  ) : (
                    <>
                      <strong>
                        Qua {passed}/{TESTS.length} bộ.
                      </strong>{" "}
                      Xem dòng bị sai: đề nói “từ 30 độ trở lên”, nên đúng 30 độ quạt cũng phải bật.
                      Sửa khối lệnh rồi chấm lại.
                    </>
                  )}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
