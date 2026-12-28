"use client";

import { motion } from "motion/react";
import type { CareerTrait } from "@/types/career";

interface RadarChartSvgProps {
  traits: CareerTrait[];
  /** Điểm 0–100 theo traitId. */
  scores: Record<string, number>;
}

const CX = 180;
const CY = 152;
const RADIUS = 98;

function pointAt(index: number, total: number, ratio: number): [number, number] {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return [CX + Math.cos(angle) * RADIUS * ratio, CY + Math.sin(angle) * RADIUS * ratio];
}

function polygonPoints(total: number, ratio: number): string {
  return Array.from({ length: total }, (_, i) => {
    const [x, y] = pointAt(i, total, ratio);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

/** Biểu đồ Radar 5 trục vẽ bằng SVG thuần, nét mảnh đúng tinh thần editorial. */
export function RadarChartSvg({ traits, scores }: RadarChartSvgProps) {
  const dataPoints = traits
    .map((trait, i) => {
      const ratio = Math.max(0, Math.min(1, (scores[trait.id] ?? 0) / 100));
      return pointAt(i, traits.length, ratio);
    })
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  return (
    <svg
      viewBox="0 0 360 310"
      className="mx-auto h-auto w-full max-w-[380px]"
      role="img"
      aria-label={`Biểu đồ radar 5 tố chất: ${traits
        .map((t) => `${t.label} ${scores[t.id] ?? 0} trên 100`)
        .join(", ")}`}
    >
      {/* Lưới 4 vòng */}
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <polygon
          key={ratio}
          points={polygonPoints(traits.length, ratio)}
          fill="none"
          stroke="#E6DDD0"
          strokeWidth="1"
        />
      ))}
      {/* Trục */}
      {traits.map((trait, i) => {
        const [x, y] = pointAt(i, traits.length, 1);
        return (
          <line key={trait.id} x1={CX} y1={CY} x2={x} y2={y} stroke="#E6DDD0" strokeWidth="1" />
        );
      })}
      {/* Vùng dữ liệu */}
      <motion.polygon
        points={dataPoints}
        fill="rgba(194,65,12,0.14)"
        stroke="#C2410C"
        strokeWidth="1.8"
        strokeLinejoin="round"
        initial={{ scale: 0.55, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, margin: "-10% 0px" }}
        transition={{ type: "spring", stiffness: 360, damping: 24 }}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
      {/* Chấm đỉnh + nhãn */}
      {traits.map((trait, i) => {
        const ratio = Math.max(0, Math.min(1, (scores[trait.id] ?? 0) / 100));
        const [x, y] = pointAt(i, traits.length, ratio);
        const [lx, ly] = pointAt(i, traits.length, 1.18);
        const anchor = lx < CX - 8 ? "end" : lx > CX + 8 ? "start" : "middle";
        return (
          <g key={trait.id}>
            <circle cx={x} cy={y} r="3.2" fill="#3F6212" stroke="#FAF7F2" strokeWidth="1.4" />
            <text
              x={lx}
              y={ly}
              textAnchor={anchor}
              dominantBaseline="middle"
              fontSize="11"
              fill="#1C1917"
              style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.08em" }}
            >
              {trait.label.toUpperCase()}
            </text>
            <text
              x={lx}
              y={ly + 15}
              textAnchor={anchor}
              dominantBaseline="middle"
              fontSize="10"
              fill="#57534E"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {scores[trait.id] ?? 0}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
