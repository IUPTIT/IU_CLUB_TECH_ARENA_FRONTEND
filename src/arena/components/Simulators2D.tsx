'use client';

import React, { useMemo, useState } from 'react';
import {
  Bus,
  CreditCard,
  Droplets,
  Fan,
  Thermometer,
  Users,
  Volume2,
} from 'lucide-react';
import { executeCodeOnInput } from '../engines/judge/codeJudge';
import type { CodeLanguage } from '../types';

interface IftttSimulatorProps {
  mode: 'ifttt_classroom' | 'ifttt_garden';
  code: string;
  language?: CodeLanguage;
}

export const IftttSensorSimulator: React.FC<IftttSimulatorProps> = ({
  mode,
  code,
  language = 'python',
}) => {
  const [temp, setTemp] = useState(32);
  const [humidity, setHumidity] = useState(34);
  const [noise, setNoise] = useState(64);

  const evalOutput = useMemo(() => {
    const input = mode === 'ifttt_classroom' ? String(temp) : String(humidity);
    const res = executeCodeOnInput(language, code, input);
    return res.error ? 'Mã đang lỗi' : res.output || 'Chưa có lệnh';
  }, [mode, code, language, temp, humidity]);

  const isFanOn = evalOutput.includes('BAT_QUAT') || evalOutput.includes('BAT_DIEU_HOA');
  const isPumpOn = evalOutput.includes('BAT_BOM');
  const isNoisy = noise > 70;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#0F2942]">
            {mode === 'ifttt_classroom' ? 'Mô phỏng lớp học' : 'Mô phỏng vườn trường'}
          </h3>
          <p className="text-xs text-slate-500">
            Kéo thanh cảm biến để xem thiết bị phản hồi theo mã của bạn
          </p>
        </div>
        <span className="inline-flex min-h-6 items-center rounded-md bg-teal-50 px-2 font-mono text-xs font-semibold text-[#0F766E] break-all">
          Lệnh: {evalOutput}
        </span>
      </div>

      {/* 2D Visual Blueprint Stage */}
      <div className="rounded-xl bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
        {mode === 'ifttt_classroom' ? (
          <>
            <div className="flex items-center gap-3">
              <div
                className={`w-14 h-14 shrink-0 rounded-xl border flex items-center justify-center ${
                  isFanOn
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : 'bg-white border-slate-300 text-slate-400'
                }`}
              >
                <Fan
                  className={`w-7 h-7 ${isFanOn ? 'animate-spin' : ''}`}
                  strokeWidth={1.75}
                />
              </div>
              <div>
                <div className="text-xs text-slate-500">Quạt trần lớp 10A1</div>
                <div className="text-sm font-bold text-[#0F2942]">
                  {isFanOn ? 'Đang bật (BAT_QUAT)' : 'Đang tắt (TAT_QUAT)'}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                  Nhiệt độ đo: {temp}°C · Tiếng ồn: {noise} dB{' '}
                  {isNoisy ? '(quá ồn)' : '(ổn định)'}
                </div>
              </div>
            </div>
            <div className="text-right font-mono text-xs tabular-nums">
              <div className="text-slate-500">Ngưỡng bật</div>
              <div className="font-semibold text-[#0F2942]">t ≥ 30°C</div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div
                className={`w-14 h-14 shrink-0 rounded-xl border flex items-center justify-center ${
                  isPumpOn
                    ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                    : 'bg-white border-slate-300 text-slate-400'
                }`}
              >
                <Droplets className="w-7 h-7" strokeWidth={1.75} />
              </div>
              <div>
                <div className="text-xs text-slate-500">Máy bơm khu thực nghiệm</div>
                <div className="text-sm font-bold text-[#0F2942]">
                  {isPumpOn ? 'Đang tưới (BAT_BOM)' : 'Đang nghỉ (TAT_BOM)'}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                  Độ ẩm đất: {humidity}% ({humidity < 40 ? 'Đất khô' : 'Đủ ẩm'})
                </div>
              </div>
            </div>
            <div className="text-right font-mono text-xs tabular-nums">
              <div className="text-slate-500">Ngưỡng bật</div>
              <div className="font-semibold text-[#0F2942]">h &lt; 40%</div>
            </div>
          </>
        )}
      </div>

      {/* Sliders with explicit numeric values and units */}
      <div className="space-y-3">
        {mode === 'ifttt_classroom' ? (
          <>
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="sim-temp-slider" className="font-medium text-slate-700 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-[#0F766E]" strokeWidth={1.75} />
                  Cảm biến nhiệt độ phòng
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#0F2942]">{temp} °C</span>
              </div>
              <input
                id="sim-temp-slider"
                type="range"
                min={20}
                max={42}
                value={temp}
                onChange={(e) => setTemp(Number(e.target.value))}
                className="w-full accent-[#0F766E]"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>20°C</span>
                <span>30°C (ngưỡng)</span>
                <span>42°C</span>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="sim-noise-slider" className="font-medium text-slate-700 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-[#0F2942]" strokeWidth={1.75} />
                  Cảm biến tiếng ồn
                </label>
                <span className="font-mono font-semibold tabular-nums text-[#0F2942]">{noise} dB</span>
              </div>
              <input
                id="sim-noise-slider"
                type="range"
                min={45}
                max={90}
                value={noise}
                onChange={(e) => setNoise(Number(e.target.value))}
                className="w-full accent-[#0F2942]"
              />
            </div>
          </>
        ) : (
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="sim-hum-slider" className="font-medium text-slate-700 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-[#0F766E]" strokeWidth={1.75} />
                Cảm biến độ ẩm đất
              </label>
              <span className="font-mono font-semibold tabular-nums text-[#0F2942]">{humidity} %</span>
            </div>
            <input
              id="sim-hum-slider"
              type="range"
              min={20}
              max={80}
              value={humidity}
              onChange={(e) => setHumidity(Number(e.target.value))}
              className="w-full accent-[#0F766E]"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400">
              <span>20%</span>
              <span>40% (ngưỡng)</span>
              <span>80%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface UduPreviewProps {
  mode: 'udu_card' | 'udu_bus' | 'udu_canteen' | 'udu_schedule';
  code: string;
  language?: CodeLanguage;
}

export const UduAppPreview: React.FC<UduPreviewProps> = ({
  mode,
  code,
  language = 'python',
}) => {
  const [cardInput, setCardInput] = useState('HS123456');
  const [busKm, setBusKm] = useState(8);
  const [queueSeq, setQueueSeq] = useState('3 2 -6 4 -1');

  const liveOutput = useMemo(() => {
    let stdin = '';
    if (mode === 'udu_card') stdin = cardInput;
    else if (mode === 'udu_bus') stdin = String(busKm);
    else if (mode === 'udu_canteen') {
      const nums = queueSeq.trim().split(/\s+/).filter(Boolean);
      stdin = `${nums.length}\n${queueSeq}`;
    } else {
      stdin = '4\n06:55\n07:00\n07:05\n07:20';
    }
    const res = executeCodeOnInput(language, code, stdin);
    return res.error ? `Lỗi: ${res.error}` : res.output || '(chưa có đầu ra)';
  }, [mode, code, language, cardInput, busKm, queueSeq]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#0F2942]">Xem trước ứng dụng Trường Thông Minh</h3>
          <p className="text-xs text-slate-500">Màn hình mô phỏng chạy ngay mã của bạn</p>
        </div>
        <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-blue-50 px-2 text-xs font-semibold text-[#1D4ED8]">
          UDU
        </span>
      </div>

      {/* Simulated Mobile/Kiosk Screen */}
      <div className="rounded-xl bg-slate-50 p-3.5 space-y-3">
        {mode === 'udu_card' && (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
              <CreditCard className="w-4 h-4" strokeWidth={1.75} />
              <span>Cổng soát thẻ học sinh điện tử</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={cardInput}
                onChange={(e) => setCardInput(e.target.value)}
                aria-label="Nhập thử mã thẻ học sinh"
                className="min-w-0 flex-1 h-10 px-3 rounded-xl border border-slate-200 bg-white font-mono text-sm text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/10"
                placeholder="VD: HS123456"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2 border-t border-slate-200 text-xs">
              <span className="text-slate-600">Kết quả cổng đọc thẻ:</span>
              <span
                className={`font-mono font-bold ${
                  liveOutput === 'HOP LE' ? 'text-[#0F766E]' : 'text-[#C8102E]'
                }`}
              >
                {liveOutput}
              </span>
            </div>
          </>
        )}

        {mode === 'udu_bus' && (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
              <Bus className="w-4 h-4" strokeWidth={1.75} />
              <span>Trạm tính cước xe buýt học đường</span>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="udu-bus-km" className="text-slate-600">Quãng đường di chuyển</label>
                <span className="font-mono font-semibold tabular-nums">{busKm} km</span>
              </div>
              <input
                id="udu-bus-km"
                type="range"
                min={1}
                max={20}
                value={busKm}
                onChange={(e) => setBusKm(Number(e.target.value))}
                className="w-full accent-[#1D4ED8]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2 border-t border-slate-200 text-xs">
              <span className="text-slate-600">Tiền cước hiện trên ứng dụng:</span>
              <span className="font-mono font-bold text-[#0F2942] tabular-nums">
                {Number.isNaN(Number(liveOutput))
                  ? liveOutput
                  : `${Number(liveOutput).toLocaleString('vi-VN')} VNĐ`}
              </span>
            </div>
          </>
        )}

        {mode === 'udu_canteen' && (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
              <Users className="w-4 h-4" strokeWidth={1.75} />
              <span>Bảng điện tử hàng chờ căng tin</span>
            </div>
            <div>
              <label htmlFor="udu-queue-seq" className="block text-xs text-slate-600 mb-1">
                Biến động từng phút (cách nhau dấu cách):
              </label>
              <input
                id="udu-queue-seq"
                type="text"
                value={queueSeq}
                onChange={(e) => setQueueSeq(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-mono text-xs text-[#0F2942] focus:border-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F2942]/10"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-2 border-t border-slate-200 text-xs">
              <span className="text-slate-600">Số người đang xếp hàng:</span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  Number(liveOutput) < 0 ? 'text-[#C8102E]' : 'text-[#0F766E]'
                }`}
              >
                {liveOutput} người {Number(liveOutput) < 0 ? '(số âm là sai)' : ''}
              </span>
            </div>
          </>
        )}

        {mode === 'udu_schedule' && (
          <div className="text-xs space-y-1.5">
            <div className="font-semibold text-[#1D4ED8]">Kiểm tra lịch học đường</div>
            <p className="text-slate-600">
              Mã của bạn đối chiếu các khung giờ vào/ra và báo khi có lịch trùng nhau.
            </p>
            <div className="pt-1 font-mono text-[#0F2942]">
              Đầu ra với dữ liệu mẫu: <span className="font-bold">{liveOutput}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
