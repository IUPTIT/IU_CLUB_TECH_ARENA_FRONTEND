import { CompanionFigure } from "@/components/CompanionFigure";
import { Reveal } from "@/components/Reveal";
import { CampusMap } from "@/components/landing/CampusMap";
import { Countdown } from "@/components/landing/Countdown";
import { FanDemo } from "@/components/landing/FanDemo";
import { Faq } from "@/components/landing/Faq";
import { Hero } from "@/components/landing/Hero";
import { EntryButton, GuestOnly } from "@/components/landing/EntryLinks";
import { Net3D } from "@/components/Net3D";
import { PointerFx } from "@/components/PointerFx";
import { Scene3D, type SceneStage } from "@/components/Scene3D";
import { SectionRail } from "@/components/landing/SectionRail";
import { PrizeStats } from "@/components/landing/PrizeStats";
import { RoundRoute } from "@/components/landing/RoundRoute";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { StorySentence } from "@/components/landing/StorySentence";
import { StructuredData } from "@/components/landing/StructuredData";
import {
  ARENA,
  COMPANIONS,
  ROUND_PRIZES,
  ROUNDS,
  SEASON_PRIZES,
  TIERS,
  formatVnd,
  type Prize,
} from "@/lib/arena";

// Mỗi phần của trang có một cảnh 3D riêng. Cuộn từ phần này sang phần kia thì đám điểm bay thành hình mới.
const SECTIONS: (SceneStage & { at: string; label: string })[] = [
  { at: "hero", label: "Mở đầu", shape: "field", scale: 1.25 },
  { at: "thu", label: "Làm thử", shape: "ico", x: 0.62, y: -0.1, scale: 0.9 },
  { at: "lich", label: "Lịch thi", shape: "helix", x: 0.1, y: 0.08, scale: 0.8, color: "45, 212, 191" },
  { at: "vong", label: "Ba vòng thi", shape: "globe", x: 0.6, y: 0.05, scale: 1.05 },
  { at: "giai", label: "Giải thưởng", shape: "octa", x: 0.66, y: 0.1, scale: 0.8, color: "255, 194, 51" },
  { at: "linh", label: "Bạn đồng hành", shape: "ring", x: -0.6, y: 0.1, scale: 1.05, color: "45, 212, 191" },
  { at: "hoi", label: "Hỏi đáp", shape: "cube", x: -0.64, y: 0.05, scale: 0.8 },
  { at: "cta", label: "Đăng ký", shape: "wave", x: 0, y: 0.35, scale: 1.5 },
];

const wrap = "mx-auto w-full max-w-[1320px] px-5 sm:px-10 lg:px-16";
const h2 = "text-[clamp(1.6rem,2.6vw,2.75rem)] leading-[1.18] font-bold tracking-[-0.02em] text-balance";
const lead = "mt-4 max-w-[52ch] text-[17px] leading-relaxed text-muted";

const TIER_FILL = ["#2DD4BF", "#6EA8FF", "#FF6B81"];
const TIER_TEXT = ["#070B1F", "#070B1F", "#070B1F"];

function PrizeTable({ caption, rows }: { caption: string; rows: Prize[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className="w-full min-w-[560px] text-left text-base">
        <caption className="px-5 pt-5 pb-4 text-left text-xl font-bold">{caption}</caption>
        <thead className="bg-[#1b1b20] text-sm text-white">
          <tr>
            <th className="px-5 py-2.5 font-semibold">Giải</th>
            <th className="px-3 py-2 text-right font-semibold">Số giải</th>
            <th className="px-3 py-2 text-right font-semibold">Đồng/giải</th>
            <th className="px-5 py-2 font-semibold">Cách xét</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.name} className="border-t border-line">
              <th scope="row" className="px-5 py-3 font-semibold">
                {p.name}
              </th>
              <td className="num px-3 py-3 text-right">{p.count}</td>
              <td className="num px-3 py-3 text-right font-bold text-sun">{formatVnd(p.each)}</td>
              <td className="px-5 py-3 text-muted">{p.rule}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="landing">
      <StructuredData />
      <PointerFx />
      <Scene3D stages={SECTIONS} className="fx-backdrop" />
      <SectionRail items={SECTIONS.map(({ at, label }) => ({ at, label }))} />
      <SiteHeader />
      <main>
        <div data-scene="hero">
          <Hero />
        </div>
        <StorySentence />

        {/* Làm thử một bài */}
        <section id="thu" data-scene="thu" className={`${wrap} relative isolate py-24 lg:py-32`}>
          <Reveal>
            <h2 className={h2}>Sửa thử chiếc quạt lớp 10A1</h2>
            <p className={lead}>
              Chương trình dưới đây còn một lỗi. Đổi khối lệnh, kéo thanh nhiệt độ để xem quạt phản
              ứng, rồi bấm chấm. Đây là bài minh họa, không tính điểm.
            </p>
          </Reveal>
          <Reveal className="mt-10" delay={120}>
            <FanDemo />
          </Reveal>
        </section>

        <CampusMap />

        {/* Lịch thi */}
        <section id="lich" data-scene="lich" className={`${wrap} relative isolate py-24 lg:py-32`}>
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className={h2}>Năm mốc từ nay đến tháng tư</h2>
              <p className={lead}>
                Ba đêm thi đều vào tối Chủ nhật, từ 20:00 đến 21:30, thi tại nhà trên máy tính.
                Không ai bị loại sau mỗi vòng. Lỡ đợt đăng ký đầu, bạn vẫn đăng ký bổ sung được
                trước 12:00 ngày thi của các vòng sau.
              </p>
            </div>
            <RoundRoute />
          </div>

          <Reveal className="mt-20">
            <h3 className="text-xl font-bold tracking-[-0.01em]">Ba vòng, khó dần</h3>
            <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-surface">
              <table className="w-full min-w-[720px] table-fixed text-left text-base">
                <thead>
                  <tr>
                    <td className="w-[17%]" />
                    {ROUNDS.map((r, i) => (
                      <th key={r.name} scope="col" className="px-5 pt-5 pb-3 align-bottom">
                        <span className="block text-sm font-bold text-crimson">Vòng {i + 1}</span>
                        <span className="text-xl font-bold">{r.name}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(
                    [
                      ["Mở đầu", "opening"],
                      ["Cách thi", "format"],
                      ["Phòng Lab mở", "lab"],
                      ["Đêm thi", "night"],
                      ["Kết quả chính thức", "result"],
                    ] as const
                  ).map(([label, key]) => (
                    <tr key={key} className="border-t border-line">
                      <th scope="row" className="px-5 py-3 text-sm font-semibold text-muted">
                        {label}
                      </th>
                      {ROUNDS.map((r) => (
                        <td key={r.name} className="px-5 py-3">
                          {r[key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </section>

        {/* Một đêm thi */}
        <section data-scene="vong" className="bg-tint relative isolate overflow-hidden">
          <div className={`${wrap} py-24 lg:py-32`}>
            <Reveal>
              <h2 className={h2}>Một đêm thi: 10 bài, 90 phút, 100 điểm</h2>
              <p className={lead}>
                Mỗi ô là một bài, rộng theo số điểm. Bài nào qua hết bộ kiểm thử mới được tính điểm.
              </p>
            </Reveal>
            <Reveal className="mt-10" delay={120}>
              <div className="flex gap-1.5" role="img" aria-label="Mười bài thi: 4 bài 6 điểm, 4 bài 10 điểm, 2 bài 18 điểm">
                {TIERS.flatMap((t, ti) =>
                  Array.from({ length: t.count }, (_, k) => (
                    <div
                      key={`${t.name}-${k}`}
                      className="num flex h-20 items-center justify-center rounded-md text-lg font-bold sm:h-28 sm:text-2xl"
                      style={{ flexGrow: t.points, flexBasis: 0, background: TIER_FILL[ti], color: TIER_TEXT[ti] }}
                    >
                      {t.points}
                    </div>
                  )),
                )}
              </div>
              <ul className="mt-5 grid gap-3 text-base sm:grid-cols-3">
                {TIERS.map((t, ti) => (
                  <li key={t.name} className="flex items-center gap-3">
                    <span className="h-4 w-4 shrink-0 rounded-sm" style={{ background: TIER_FILL[ti] }} />
                    <span>
                      <strong>{t.count} bài {t.name}</strong>
                      <span className="text-muted"> · {t.points} điểm mỗi bài</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>

            <div className="mt-16 grid gap-10 md:grid-cols-2 lg:gap-16">
              <Reveal>
                <h3 className="text-xl font-bold tracking-[-0.01em]">Bảng Vòng</h3>
                <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed text-muted">
                  Điểm code của đêm thi (tối đa 100) cộng điểm chia sẻ bài viết (tối đa 10). Bảng
                  này xét 26 giải của vòng rồi đặt lại từ đầu ở vòng sau.
                </p>
              </Reveal>
              <Reveal delay={120}>
                <h3 className="text-xl font-bold tracking-[-0.01em]">Bảng Toàn mùa</h3>
                <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed text-muted">
                  Tổng điểm code của ba đêm (tối đa 300), không cộng điểm chia sẻ. Dự từ hai đêm trở
                  lên thì được xét giải cuối mùa.
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Giải thưởng */}
        <section id="giai-thuong" data-scene="giai" className={`${wrap} relative isolate py-24 lg:py-32`}>
          <div className="grid items-end gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal>
              <h2 className={h2}>92 giải, trao sau từng vòng và cuối mùa</h2>
              <p className={lead}>
                Người đạt giải nhận tiền thưởng qua chuyển khoản và giấy chứng nhận của Viện RIPT.
                Mỗi vòng một bạn nhận tối đa một giải; vẫn có thể nhận thêm giải toàn mùa.
              </p>
            </Reveal>
            <Reveal delay={120}>
              <PrizeStats />
            </Reveal>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Reveal className="min-w-0">
              <PrizeTable caption="Sau mỗi đêm thi · 26 giải mỗi vòng" rows={ROUND_PRIZES} />
            </Reveal>
            <Reveal className="min-w-0" delay={120}>
              <PrizeTable caption="Cuối mùa · 14 giải" rows={SEASON_PRIZES} />
            </Reveal>
          </div>
        </section>

        {/* Nhân vật đồng hành */}
        <section data-scene="linh" className="bg-tint relative isolate overflow-hidden">
          <div className={`${wrap} py-24 lg:py-32`}>
            <Reveal>
              <h2 className={h2}>Chọn một bạn đồng hành</h2>
              <p className={lead}>
                Nhân vật đi cùng bạn suốt ba chương. Bạn nào cũng như nhau về điểm số: nhân vật chỉ
                thể hiện cá tính, không cộng sức mạnh.
              </p>
            </Reveal>
            <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {COMPANIONS.map((c, i) => (
                <li key={c.id}>
                  <Reveal
                    delay={i * 90}
                    className="flex h-full flex-col items-center rounded-2xl border border-line bg-surface px-4 py-7 text-center"
                  >
                    <div className="grid h-28 w-28 place-items-center rounded-full bg-[#eaf0ff] sm:h-32 sm:w-32">
                      <CompanionFigure id={c.id} size={96} className="h-20 w-20 sm:h-24 sm:w-24" />
                    </div>
                    <p className="mt-5 text-xl font-bold tracking-[-0.01em]">{c.name}</p>
                    <p className="mt-1 text-base text-muted">{c.role}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Hỏi đáp */}
        <section id="hoi-dap" data-scene="hoi" className={`${wrap} relative isolate py-24 lg:py-32`}>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
            <Reveal>
              <h2 className={h2}>Hỏi trước khi đăng ký</h2>
            </Reveal>
            <Reveal delay={120}>
              <Faq />
            </Reveal>
          </div>
        </section>

        {/* Kêu gọi đăng ký */}
        <section data-scene="cta" className="cta-night relative isolate overflow-hidden text-white">
          <Net3D variant="ring" count={260} className="cta-net" />
          <div className={`${wrap} flex flex-col items-center py-24 text-center lg:py-36`}>
            <Reveal>
              <h2 className="text-[clamp(1.9rem,3.6vw,3.5rem)] leading-[1.15] font-bold tracking-[-0.01em] text-balance">
                Ngôi trường đang chờ bạn <span className="grad-text">bật đèn</span>
              </h2>
            </Reveal>
            <Reveal className="mt-12" delay={120}>
              <Countdown />
            </Reveal>
            <Reveal className="mt-12" delay={200}>
              <EntryButton />
              <GuestOnly>
                <p className="mt-4 text-base text-white/85">
                  Miễn phí. Cần họ tên, ngày sinh, trường, lớp và số điện thoại Zalo.
                </p>
              </GuestOnly>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-night text-white">
        <div className={`${wrap} grid gap-6 py-12 text-base md:grid-cols-[2fr_3fr]`}>
          <p className="text-xl font-bold tracking-[-0.01em]">
            {ARENA.name} <span className="num font-semibold text-sun">{ARENA.season}</span>
          </p>
          <div className="text-[#c7d4ea]">
            <p>
              <strong className="text-white">Đơn vị chủ trì:</strong> {ARENA.host}.
            </p>
            <p className="mt-1">
              <strong className="text-white">Đơn vị tổ chức:</strong> {ARENA.organizers}.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
