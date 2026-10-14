'use client';

import { useAdminTranslation } from '@/components/admin/useAdminTranslation';

/**
 * Hand-authored SVG charts. No charting library — the repo intentionally adds no
 * dependencies, and these only need to plot small static demo series.
 *
 * Every chart takes plain numbers and draws in a fixed `viewBox` scaled by CSS,
 * so they stay crisp and reflow with their container without measuring the DOM.
 */

import React, { useId } from 'react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------- helpers ---- */

/** Maps values into `viewBox` coordinates with a little headroom at the top. */
function scale(values: number[], height: number, pad = 0.12) {
  const max = Math.max(...values, 1) * (1 + pad);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  return (value: number) => height - ((value - min) / span) * height;
}

/** Catmull-Rom-ish smoothing: quadratic midpoints, so no cusps at the vertices. */
function smoothPath(points: { x: number; y: number }[]) {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const midX = (previous.x + current.x) / 2;
    d += ` Q ${midX} ${previous.y} ${midX} ${(previous.y + current.y) / 2}`;
    d += ` Q ${midX} ${current.y} ${current.x} ${current.y}`;
  }
  return d;
}

/* ------------------------------------------------------------ Sparkline --- */

export function Sparkline({
  values,
  className,
  stroke = '#7c3aed',
}: {
  values: number[];
  className?: string;
  stroke?: string;
}) {
  const width = 100;
  const height = 28;
  const y = scale(values, height, 0.2);
  const step = width / Math.max(values.length - 1, 1);
  const points = values.map((value, index) => ({ x: index * step, y: y(value) }));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn('h-7 w-full', className)}
      aria-hidden="true"
    >
      <path d={smoothPath(points)} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------ AreaChart --- */

export interface AreaSeries {
  label: string;
  values: number[];
  color: string;
}

export function AreaChart({
  labels,
  series,
  height = 220,
  format = (value: number) => String(value),
}: {
  labels: string[];
  series: AreaSeries[];
  height?: number;
  format?: (value: number) => string;
}) {
  const at = useAdminTranslation();
  const gradientId = useId();
  const width = 640;
  const plotHeight = height - 28; // leave room for the x-axis labels
  const all = series.flatMap((entry) => entry.values);
  const y = scale(all, plotHeight);
  const step = width / Math.max(labels.length - 1, 1);

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ratio * plotHeight);

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="h-[220px] w-full"
        role="img"
        aria-label={`${series.map((s) => s.label).join(' and ')} over the selected period`}
      >
        <defs>
          {series.map((entry, index) => (
            <linearGradient
              key={entry.label}
              id={`${gradientId}-${index}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={entry.color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={entry.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {gridLines.map((line, index) => (
          <line
            key={index}
            x1="0"
            x2={width}
            y1={line}
            y2={line}
            stroke="#e2e8f0"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
        ))}

        {series.map((entry, index) => {
          const points = entry.values.map((value, i) => ({ x: i * step, y: y(value) }));
          const line = smoothPath(points);
          return (
            <g key={entry.label}>
              <path
                d={`${line} L ${width} ${plotHeight} L 0 ${plotHeight} Z`}
                fill={`url(#${gradientId}-${index})`}
              />
              <path d={line} fill="none" stroke={entry.color} strokeWidth="2.5" strokeLinecap="round" />
              {points.map((point, i) => (
                <circle key={i} cx={point.x} cy={point.y} r="3" fill="#fff" stroke={entry.color} strokeWidth="2" />
              ))}
            </g>
          );
        })}
      </svg>

      <div className="mt-1 flex justify-between px-0.5">
        {labels.filter((_, index) => index % Math.max(1, Math.ceil(labels.length / 7)) === 0 || index === labels.length - 1).map((label) => (
          <span key={label} className="text-[10px] font-bold text-slate-400">
            {at(label)}
          </span>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {series.map((entry) => (
          <span key={entry.label} className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.label}
            <span className="text-slate-400">
              {format(entry.values[entry.values.length - 1])}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- BarChart --- */

export function BarChart({
  labels,
  values,
  color = '#7c3aed',
  height = 200,
  format = (value: number) => String(value),
}: {
  labels: string[];
  values: number[];
  color?: string;
  height?: number;
  format?: (value: number) => string;
}) {
  const at = useAdminTranslation();
  const max = Math.max(...values, 1);

  return (
    <div>
      <div className="flex items-end gap-1.5 sm:gap-2" style={{ height }}>
        {values.map((value, index) => (
          <div key={labels[index]} className="group flex h-full flex-1 flex-col justify-end">
            <span className="mb-1 text-center text-[9.5px] font-black text-slate-400 opacity-0 transition-opacity group-hover:opacity-100">
              {format(value)}
            </span>
            <div
              className="rounded-t-lg transition-opacity group-hover:opacity-80"
              style={{
                height: `${Math.max((value / max) * 100, 2)}%`,
                backgroundColor: color,
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2">
        {labels.filter((_, index) => index % Math.max(1, Math.ceil(labels.length / 7)) === 0 || index === labels.length - 1).map((label) => (
          <span key={label} className="flex-1 text-center text-[9.5px] font-bold text-slate-400">
            {at(label)}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- DonutChart --- */

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({
  slices,
  centerLabel,
  centerValue,
  size = 168,
}: {
  slices: DonutSlice[];
  centerLabel?: string;
  centerValue?: string;
  size?: number;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = 60;
  const circumference = 2 * Math.PI * radius;

  // `strokeDasharray` + rotation beats hand-computed arc paths: no trig, and
  // the gaps between segments come for free from a 1.5-unit dash inset.
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="18" />
          {slices.map((slice) => {
            const length = (slice.value / total) * circumference;
            const dash = `${Math.max(length - 1.5, 0)} ${circumference - Math.max(length - 1.5, 0)}`;
            const element = (
              <circle
                key={slice.label}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="18"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            );
            offset += length;
            return element;
          })}
        </svg>
        {(centerValue || centerLabel) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {centerValue && (
              <span className="text-lg font-black tracking-tight text-slate-900">{centerValue}</span>
            )}
            {centerLabel && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {centerLabel}
              </span>
            )}
          </div>
        )}
      </div>

      <ul className="w-full space-y-2">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
            <span className="flex-1 truncate text-[12.5px] font-bold text-slate-600">{slice.label}</span>
            <span className="text-[12.5px] font-black text-slate-900">
              {Math.round((slice.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
