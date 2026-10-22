"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrainState, IntersectionCluster } from "@/lib/types";
import { findIntersections } from "@/lib/derive";
import { cn } from "@/lib/utils";

const W = 640;
const H = 420;

const initialPositions = (brain: BrainState) => {
  const cx = W / 2;
  const cy = H / 2 - 10;
  const ringR = Math.min(W, H) * 0.33;
  const pos: Record<string, { x: number; y: number }> = {};
  brain.interests.forEach((interest, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / Math.max(1, brain.interests.length);
    pos[interest.id] = {
      x: cx + Math.cos(angle) * ringR,
      y: cy + Math.sin(angle) * ringR,
    };
  });
  return pos;
};

function nodeRadius(interest: { enthusiasm: number; timeInvestedHrs: number }) {
  const size = 26 + interest.enthusiasm * 1.6 + Math.min(interest.timeInvestedHrs * 0.12, 16);
  return Math.min(Math.max(size, 32), 58);
}

function drawLinkLabel(text: string, color: string, dashed: boolean, mid: { x: number; y: number }, key: string) {
  return (
    <g key={key} transform={`translate(${mid.x}, ${mid.y})`}>
      <rect
        x={-Math.max(24, text.length * 4.4)}
        y={-10}
        width={Math.max(48, text.length * 8.8)}
        height={20}
        rx={10}
        fill="rgba(22,22,29,0.9)"
        stroke={color}
        strokeOpacity={0.4}
        strokeDasharray={dashed ? "3 3" : undefined}
      />
      <text textAnchor="middle" dy="4" fontSize="10" fill={color} fontFamily="var(--font-tajawal)">
        {text}
      </text>
    </g>
  );
}

export function InterestMap({
  brain,
  onToggleLink,
  drawMode,
}: {
  brain: BrainState;
  onToggleLink?: (a: string, b: string) => void;
  drawMode?: boolean;
}) {
  const router = useRouter();
  const interests = brain.interests;
  const skillsById = new Map(brain.skills.map((s) => [s.id, s]));

  const [view, setView] = useState({ tx: 0, ty: 0, s: 1 });
  const [nodes, setNodes] = useState<Record<string, { x: number; y: number }>>(() =>
    initialPositions(brain)
  );
  const [drawSel, setDrawSel] = useState<string | null>(null);

  const panState = useRef<{ mode: "pan" | "node"; id?: string; sx: number; sy: number; nx: number; ny: number } | null>(null);
  const moved = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const sharedPairs = useMemo(() => {
    const pairs: { a: string; b: string; skills: string[] }[] = [];
    for (let i = 0; i < interests.length; i++) {
      for (let j = i + 1; j < interests.length; j++) {
        const shared = interests[i].relatedSkillIds.filter((id) =>
          interests[j].relatedSkillIds.includes(id)
        );
        if (shared.length) pairs.push({ a: interests[i].id, b: interests[j].id, skills: shared });
      }
    }
    return pairs;
  }, [interests]);

  const manualPairs = useMemo(() => {
    const seen = new Set<string>();
    const pairs: { a: string; b: string }[] = [];
    for (const interest of interests) {
      for (const otherId of interest.manualLinkedIds ?? []) {
        const key = [interest.id, otherId].sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        if (interests.some((i) => i.id === otherId)) {
          pairs.push({ a: interest.id, b: otherId });
        }
      }
    }
    return pairs;
  }, [interests]);

  const effectivePositions = useMemo(() => {
    const merged: Record<string, { x: number; y: number }> = { ...nodes };
    const valid = new Set(interests.map((i) => i.id));
    const fresh = initialPositions(brain);
    for (const id of valid) {
      if (!merged[id]) merged[id] = fresh[id] ?? { x: W / 2, y: H / 2 };
    }
    for (const id in merged) {
      if (!valid.has(id)) delete merged[id];
    }
    return merged;
  }, [nodes, brain, interests]);

  if (!interests.length) return null;

  const clusters = findIntersections(brain);
  const promoted = new Set<string>();
  for (const c of clusters) {
    for (const id of c.interestIds) promoted.add(id);
  }

  const effectivePos = (id: string) =>
    effectivePositions[id] ?? { x: W / 2, y: H / 2 };

  const toLocal = (e: React.PointerEvent) => {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * W) / rect.width,
      y: ((e.clientY - rect.top) * H) / rect.height,
    };
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setView((v) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return v;
      const px = ((e.clientX - rect.left) * W) / rect.width;
      const py = ((e.clientY - rect.top) * H) / rect.height;
      const s = Math.min(2.2, Math.max(0.5, v.s * (1 - e.deltaY * 0.0012)));
      const k = s / v.s;
      return {
        s,
        tx: px - (px - v.tx) * k,
        ty: py - (py - v.ty) * k,
      };
    });
  };

  const onBgDown = (e: React.PointerEvent) => {
    if (drawMode) return;
    moved.current = false;
    const p = toLocal(e);
    panState.current = { mode: "pan", sx: p.x, sy: p.y, nx: view.tx, ny: view.ty };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent) => {
    const st = panState.current;
    if (!st) return;
    const p = toLocal(e);
    if (st.mode === "pan") {
      const dx = p.x - st.sx;
      const dy = p.y - st.sy;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved.current = true;
      setView((v) => ({ ...v, tx: st.nx + dx, ty: st.ny + dy }));
    } else if (st.mode === "node" && st.id) {
      const dx = p.x - st.sx;
      const dy = p.y - st.sy;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved.current = true;
      setNodes((n) => ({
        ...n,
        [st.id!]: { x: st.nx + dx, y: st.ny + dy },
      }));
    }
  };

  const onUp = () => {
    panState.current = null;
    window.setTimeout(() => {
      moved.current = false;
    }, 0);
  };

  const onNodeDown = (e: React.PointerEvent, id: string) => {
    if (drawMode) return;
    moved.current = false;
    const p = toLocal(e);
    const pos = effectivePos(id);
    panState.current = { mode: "node", id, sx: p.x, sy: p.y, nx: pos.x, ny: pos.y };
    svgRef.current?.setPointerCapture(e.pointerId);
    e.stopPropagation();
  };

  const onNodeClick = (id: string) => {
    if (moved.current) return;
    if (drawMode && onToggleLink) {
      if (drawSel === null) {
        setDrawSel(id);
      } else {
        onToggleLink(drawSel, id);
        setDrawSel(null);
      }
    } else {
      router.push(`/passion/${id}`);
    }
  };

  return (
    <div className="relative">
      <div className="absolute left-4 top-4 z-10 flex flex-col gap-2">
        <button
          onClick={() => {
            setView({ tx: 0, ty: 0, s: 1 });
            setNodes(initialPositions(brain));
          }}
          className="grid size-8 place-items-center rounded-full bg-zinc-800/80 text-zinc-400 shadow backdrop-blur transition hover:bg-zinc-700 hover:text-zinc-100"
          title="استعادة حجم الخريطة وأماكن الدوائر"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9V6a2 2 0 0 1 2-2h3"/><path d="M16 4h3a2 2 0 0 1 2 2v3"/><path d="M16 20h3a2 2 0 0 0 2-2v-3"/><path d="M3 15v3a2 2 0 0 0 2 2h3"/><path d="M9 12h6"/><path d="M12 9v6"/></svg>
        </button>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none cursor-grab active:cursor-grabbing select-none"
        role="img"
        aria-label="خريطة الاهتمامات"
        onWheel={onWheel}
        onPointerDown={onBgDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
      >
        <g transform={`translate(${view.tx}, ${view.ty}) scale(${view.s})`}>
          {sharedPairs.map((pair, idx) => {
            const p1 = effectivePos(pair.a);
            const p2 = effectivePos(pair.b);
            const skillNames = pair.skills
              .map((id) => skillsById.get(id)?.name)
              .filter(Boolean)
              .join("، ");
            return (
              <g key={`shared-${idx}`}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="url(#edgeGrad)"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  className="animate-pulse-glow"
                />
                {drawLinkLabel(skillNames, "#e9d5ff", false, { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }, `lb-${idx}`)}
              </g>
            );
          })}

          {manualPairs.map((pair, idx) => {
            const p1 = effectivePos(pair.a);
            const p2 = effectivePos(pair.b);
            return (
              <g
                key={`manual-${idx}`}
                className={cn(drawMode && "cursor-pointer")}
                onClick={() => {
                  if (drawMode && onToggleLink) onToggleLink(pair.a, pair.b);
                }}
              >
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#22d3ee" strokeWidth={2.5} />
                <circle cx={(p1.x + p2.x) / 2} cy={(p1.y + p2.y) / 2} r={4} fill="#22d3ee" />
                {drawLinkLabel("رابطة يدوية", "#67e8f9", false, { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 - 12 }, `ml-${idx}`)}
              </g>
            );
          })}

          {interests.map((interest) => {
            const pos = effectivePos(interest.id);
            const r = nodeRadius(interest);
            const isPromoted = promoted.has(interest.id);
            const isSel = drawSel === interest.id;

            const words = interest.name.trim().split(/\s+/);
            let line1 = interest.name;
            let line2 = "";
            if (interest.name.length > 12 && words.length > 1) {
              const mid = Math.ceil(words.length / 2);
              line1 = words.slice(0, mid).join(" ");
              line2 = words.slice(mid).join(" ");
              if (line2.length > 14) line2 = line2.slice(0, 13) + "…";
            } else if (interest.name.length > 14) {
              line1 = interest.name.slice(0, 13) + "…";
            }

            return (
              <g
                key={interest.id}
                className={cn("cursor-pointer", `node-${interest.id}`)}
                onPointerDown={(e) => onNodeDown(e, interest.id)}
                onClick={() => onNodeClick(interest.id)}
                style={drawMode ? undefined : { pointerEvents: "auto" }}
              >
                <title>{`${interest.name} (${interest.relatedSkillIds.length} مهارة)`}</title>
                <circle cx={pos.x} cy={pos.y} r={r + 12} fill={interest.color} opacity={0.14} className="animate-pulse-glow" />
                <circle cx={pos.x} cy={pos.y} r={r} fill={interest.color} opacity={0.22} />
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={r}
                  fill="none"
                  stroke={isSel ? "#ffffff" : interest.color}
                  strokeWidth={isSel ? 3 : 2}
                  strokeOpacity={0.9}
                />
                {isPromoted && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r + 4}
                    fill="none"
                    stroke="url(#edgeGrad)"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                  />
                )}
                {line2 ? (
                  <>
                    <text
                      x={pos.x}
                      y={pos.y - 10}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={11}
                      fontWeight={700}
                      fill="#ffffff"
                      fontFamily="var(--font-tajawal)"
                      style={{ pointerEvents: "none" }}
                    >
                      {line1}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 3}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={11}
                      fontWeight={700}
                      fill="#ffffff"
                      fontFamily="var(--font-tajawal)"
                      style={{ pointerEvents: "none" }}
                    >
                      {line2}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 16}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={9}
                      fill="rgba(255,255,255,0.75)"
                      fontFamily="var(--font-inter)"
                      style={{ pointerEvents: "none" }}
                    >
                      {interest.relatedSkillIds.length} مهارة
                    </text>
                  </>
                ) : (
                  <>
                    <text
                      x={pos.x}
                      y={pos.y - 3}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={r > 36 ? 13 : 11.5}
                      fontWeight={700}
                      fill="#ffffff"
                      fontFamily="var(--font-tajawal)"
                      style={{ pointerEvents: "none" }}
                    >
                      {line1}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 13}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={9.5}
                      fill="rgba(255,255,255,0.75)"
                      fontFamily="var(--font-inter)"
                      style={{ pointerEvents: "none" }}
                    >
                      {interest.relatedSkillIds.length} مهارة
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>

        <defs>
          <linearGradient id="edgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#d946ef" />
          </linearGradient>
        </defs>
      </svg>

      <div className="pointer-events-none absolute left-2 top-2 flex flex-col gap-1 text-[0.6rem] font-bold text-zinc-500">
        <span className="rounded-md bg-black/40 px-2 py-1 backdrop-blur">🖐 سحب للتحريك · 🖱 عجلة = تقريب</span>
        {drawMode && (
          <span className="rounded-md bg-cyan-500/20 px-2 py-1 text-cyan-200">
            {drawSel ? "اختار اهتمام تاني لربطه (أو الرابط نفسه للمسح)" : "اضغط على أول اهتمام عشان ترسم رابطة"}
          </span>
        )}
      </div>
    </div>
  );
}

export function VennView({
  brain,
  clusters,
}: {
  brain: BrainState;
  clusters: IntersectionCluster[];
}) {
  const interests = [...brain.interests]
    .sort((a, b) => b.enthusiasm + b.timeInvestedHrs * 0.1 - (a.enthusiasm + a.timeInvestedHrs * 0.1))
    .slice(0, 3);
  if (interests.length < 2) return null;

  const w = 520;
  const h = 360;
  const r = 108;
  const centers = [
    { x: w / 2 - r * 0.55, y: h / 2 - r * 0.28 },
    { x: w / 2 + r * 0.55, y: h / 2 - r * 0.28 },
    { x: w / 2, y: h / 2 + r * 0.62 },
  ];
  const colors = ["#8b5cf6", "#d946ef", "#fbbf24"];

  const pairShared = (a: string, b: string) =>
    clusters.filter(
      (c) =>
        c.interestIds.includes(a) && c.interestIds.includes(b) && c.interestIds.length === 2
    ).length;
  const tripleShared = clusters.find(
    (c) =>
      interests.length === 3 &&
      c.interestIds.reduce(
        (acc, id) => acc && interests.some((i) => i.id === id),
        true
      ) &&
      c.interestIds.length === 3
  );

  const labelPos = [
    { x: centers[0].x, y: centers[0].y - r - 16 },
    { x: centers[1].x, y: centers[1].y - r - 16 },
    { x: centers[2].x, y: centers[2].y + r + 22 },
  ];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="مخطط فين لأهم 3 اهتمامات">
      {centers.map((c, i) => (
        <circle
          key={i}
          cx={c.x}
          cy={c.y}
          r={r}
          fill={colors[i]}
          opacity={0.13}
          stroke={colors[i]}
          strokeWidth={2}
          strokeOpacity={0.85}
        />
      ))}
      {interests.map((item, i) => (
        <text
          key={item.id}
          textAnchor="middle"
          x={labelPos[i].x}
          y={labelPos[i].y}
          fontSize={14}
          fontWeight={700}
          fill="#fff"
          fontFamily="var(--font-tajawal)"
        >
          {item.name}
        </text>
      ))}
      {interests.length === 3 && (
        <>
          {pairShared(interests[0].id, interests[1].id) > 0 && (
            <text textAnchor="middle" x={(centers[0].x + centers[1].x) / 2} y={centers[0].y - r * 0.25} fontSize={11} fill="#c4b5fd" fontFamily="var(--font-inter)">
              {pairShared(interests[0].id, interests[1].id)}
            </text>
          )}
          {pairShared(interests[0].id, interests[2].id) > 0 && (
            <text textAnchor="middle" x={centers[0].x + 8} y={centers[0].y + r * 0.42} fontSize={11} fill="#c4b5fd" fontFamily="var(--font-inter)">
              {pairShared(interests[0].id, interests[2].id)}
            </text>
          )}
          {pairShared(interests[1].id, interests[2].id) > 0 && (
            <text textAnchor="middle" x={centers[1].x - 8} y={centers[1].y + r * 0.42} fontSize={11} fill="#c4b5fd" fontFamily="var(--font-inter)">
              {pairShared(interests[1].id, interests[2].id)}
            </text>
          )}
          {tripleShared && (
            <text textAnchor="middle" x={w / 2} y={h / 2 + r * 0.14} fontSize={13} fontWeight={800} fill="#f0abfc" fontFamily="var(--font-inter)">
              {tripleShared.skillIds.length}
            </text>
          )}
        </>
      )}
      <text x={w / 2 + r * 0.72} y={h - 12} fontSize={9} fill="#a8a29e" textAnchor="end" fontFamily="var(--font-tajawal)">
        الأرقام = عدد المهارات المشتركة
      </text>
    </svg>
  );
}
