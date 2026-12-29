"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Check, Gamepad2, Rotate3d } from "lucide-react";
import type { ChapterStatus } from "@/lib/scoring";
import type { CareerBlueprint } from "@/types/career";
import { MascotSocMo } from "@/components/ui/MascotSocMo";
import { sound } from "@/lib/sound";
import { Island, type IslandTheme } from "./Island";
import { Island3D } from "./Island3D";

interface SkyChapterMapProps {
  blueprint: CareerBlueprint;
  statuses: ChapterStatus[];
}

const THEME_BY_CHAPTER: Record<string, IslandTheme> = {
  "chapter-1": "anh-dao",
  "chapter-2": "quan-an",
  "chapter-3": "mua-thu",
  "chapter-4": "sa-mac",
  "chapter-5": "keo-ngot",
};

const SPARKLES = [
  { left: "12%", top: "20%", delay: 0, size: 10 },
  { left: "26%", top: "8%", delay: 0.7, size: 7 },
  { left: "78%", top: "14%", delay: 0.35, size: 9 },
  { left: "90%", top: "34%", delay: 1.1, size: 12 },
  { left: "8%", top: "56%", delay: 0.9, size: 8 },
  { left: "86%", top: "66%", delay: 0.15, size: 9 },
  { left: "46%", top: "4%", delay: 1.4, size: 8 },
  { left: "64%", top: "78%", delay: 1.7, size: 7 },
];

/** Bản đồ 5 hòn đảo nối nhau bằng đường mây + thanh "Chặng tiếp theo". */
export function SkyChapterMap({ blueprint, statuses }: SkyChapterMapProps) {
  const nextChapter = statuses.find((s) => !s.done);
  const continueRoute =
    nextChapter?.route ?? blueprint.chapters[blueprint.chapters.length - 1]?.route ?? "/muc-05-hanh-dong";

  const [activeId, setActiveId] = useState<string | null>(null);
  const pointerDown = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  const handleTilt = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--ry", `${(px * 10).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-py * 8).toFixed(2)}deg`);
  };

  const resetCard = (el: HTMLAnchorElement, id: string) => {
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
    pointerDown.current = null;
    dragged.current = false;
    setActiveId((cur) => (cur === id ? null : cur));
  };

  return (
    <section className="sky-map" id="ban-do" aria-labelledby="sky-map-title">
      <div className="sky-map-inner">
        <header className="sky-map-heading">
          <span className="sky-map-kicker">Bản đồ hành trình · 5 hòn đảo</span>
          <h2 id="sky-map-title" className="sky-map-title">
            Chọn một hòn đảo để bắt đầu khám phá
          </h2>
          <p className="sky-map-lead">
            Mỗi chặng là một hòn đảo riêng: đi lần lượt hoặc nhảy sang đảo nào cũng được.
            Rê chuột lên đảo để xem bản 3D — kéo để xoay quanh đảo.
            Tiến độ tự lưu trên máy này — Sóc Mơ sẽ đứng đợi bạn ở đảo tiếp theo.
          </p>
        </header>

        <div className="sky-island-grid">
          {/* Đường nối các đảo */}
          <svg className="sky-island-path" viewBox="0 0 1200 70" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M40 48 C180 8 260 8 330 44 C420 82 490 8 600 38 C700 66 770 8 880 40 C980 70 1060 12 1160 44"
              stroke="#4ea9e8"
              strokeWidth="4.5"
              strokeDasharray="9 11"
              strokeLinecap="round"
              fill="none"
            />
          </svg>

          {statuses.map((chapter) => {
            const theme = THEME_BY_CHAPTER[chapter.id] ?? "quan-an";
            const isActive = activeId === chapter.id;
            return (
              <Link
                key={chapter.id}
                href={chapter.route}
                onMouseEnter={() => setActiveId(chapter.id)}
                onMouseLeave={(e) => resetCard(e.currentTarget, chapter.id)}
                onMouseMove={(e) => {
                  handleTilt(e);
                  if (pointerDown.current) {
                    const dx = e.clientX - pointerDown.current.x;
                    const dy = e.clientY - pointerDown.current.y;
                    if (Math.hypot(dx, dy) > 7) dragged.current = true;
                  }
                }}
                onPointerDown={(e) => {
                  pointerDown.current = { x: e.clientX, y: e.clientY };
                  dragged.current = false;
                }}
                onPointerUp={() => {
                  pointerDown.current = null;
                }}
                onFocus={() => setActiveId(chapter.id)}
                onBlur={(e) => resetCard(e.currentTarget, chapter.id)}
                onClick={(e) => {
                  if (dragged.current) {
                    e.preventDefault();
                    dragged.current = false;
                    return;
                  }
                  sound.paperRustle();
                }}
                className={`sky-island-card${isActive ? " is-3d-active" : ""}`}
              >
                <div className={`sky-island-scene${isActive ? " is-3d-live" : ""}`}>
                  <span className="sky-island-no" aria-hidden="true">{chapter.no}</span>
                  {chapter.done ? (
                    <span className="sky-island-flag"><Check size={11} strokeWidth={3} aria-hidden="true" /> Đã xong</span>
                  ) : null}
                  <Island
                    theme={theme}
                    label={`Hòn đảo chặng ${chapter.no}: ${chapter.label}`}
                  />
                  {isActive ? (
                    <>
                      <span className="sky-island-aura" aria-hidden="true" />
                      <span className="sky-island-halo" aria-hidden="true" />
                      <div className="sky-island-3d">
                        <Island3D
                          theme={theme}
                          enableZoom={false}
                          zoom={0.82}
                          spin={1.15}
                          label={`Hòn đảo 3D chặng ${chapter.no}: ${chapter.label} — kéo để xoay`}
                        />
                      </div>
                      <span className="sky-island-sparkles" aria-hidden="true">
                        {SPARKLES.map((s, i) => (
                          <i
                            key={i}
                            style={{
                              left: s.left,
                              top: s.top,
                              width: s.size,
                              height: s.size,
                              animationDelay: `${s.delay}s`,
                            }}
                          />
                        ))}
                      </span>
                      <span className="sky-island-3d-hint" aria-hidden="true">
                        <Rotate3d size={12} /> Kéo để xoay 3D
                      </span>
                    </>
                  ) : null}
                </div>
                <div className="sky-island-info">
                  <h3 className="sky-island-title">{chapter.label}</h3>
                  <p className="sky-island-desc">{chapter.description}</p>
                  {chapter.id === "chapter-2" ? (
                    <span className="sky-island-minigame">
                      <Gamepad2 size={13} aria-hidden="true" /> Có mini-game · chơi để hoàn thành chặng
                    </span>
                  ) : null}
                  <span className="sky-island-go">
                    Vào đảo <ArrowRight size={15} aria-hidden="true" />
                  </span>
                  <span className="sr-only">
                    {`Chặng ${chapter.no}: ${chapter.label}${chapter.done ? ", đã hoàn thành" : ""}`}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="sky-next-bar">
          <div className="sky-next-left">
            <span className="sky-next-mascot" aria-hidden="true">
              <MascotSocMo variant="chef" size={48} title="" />
            </span>
            <div>
              <p className="sky-next-kicker">{nextChapter ? "Đảo tiếp theo" : "Hoàn tất hành trình"}</p>
              <p className="sky-next-title">
                {nextChapter ? `${nextChapter.no} · ${nextChapter.label}` : "Em đã đi hết cả năm hòn đảo!"}
              </p>
              <p className="sky-next-sub">
                {nextChapter
                  ? "Làm tiếp lúc nào cũng được, dữ liệu của em tự lưu trên máy này."
                  : "Quay lại Mục 05 để mở Hồ sơ ước mơ, hoặc chơi lại trạm kiểm duyệt."}
              </p>
            </div>
          </div>
          <Link href={continueRoute} className="sky-cta" style={{ marginTop: 0, minHeight: 50, padding: "0 26px", fontSize: "15px" }}>
            {nextChapter ? "Đi tiếp hành trình" : "Về Mục 05"}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
