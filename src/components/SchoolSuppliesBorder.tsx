import React from 'react';
import type { FlyerThemePalette } from '../data/presets';

interface SchoolSuppliesBorderProps {
  widthPt: number;
  heightPt: number;
  palette: FlyerThemePalette;
  reserveBottomCenter?: boolean;
}

const FONT_SANS = '"Helvetica", Arial, sans-serif';

function renderProtractor(
  p: FlyerThemePalette,
  keyPrefix: string
) {
  const stroke = p.illStroke;
  const sw = p.illStrokeWidth;
  // Semicircle protractor centered at (0, 0), radius 44, flat base along y=0
  const ticks = Array.from({ length: 13 }, (_, i) => {
    const angleDeg = -180 + i * 15;
    const rad = (angleDeg * Math.PI) / 180;
    const rOuter = 44;
    const rInner = i % 3 === 0 ? 35 : 39;
    return {
      x1: Math.cos(rad) * rOuter,
      y1: Math.sin(rad) * rOuter,
      x2: Math.cos(rad) * rInner,
      y2: Math.sin(rad) * rInner,
    };
  });

  const baseTicks = Array.from({ length: 9 }, (_, i) => -32 + i * 8);

  return (
    <g>
      <path
        d="M -44 0 A 44 44 0 0 1 44 0 L 44 8 L -44 8 Z M -25 -2 A 25 25 0 0 1 25 -2 Z"
        fill={p.illYellow}
        fillRule="evenodd"
        stroke={stroke}
        strokeWidth={sw}
      />
      <path
        d="M -25 -2 A 25 25 0 0 1 25 -2 Z"
        fill={p.pageFill}
        stroke={stroke}
        strokeWidth={sw * 0.85}
      />
      {ticks.map((t, idx) => (
        <line
          key={`${keyPrefix}-t-${idx}`}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={stroke}
          strokeWidth={idx % 3 === 0 ? 1 : 0.65}
        />
      ))}
      {baseTicks.map((bx, idx) => (
        <line
          key={`${keyPrefix}-b-${idx}`}
          x1={bx}
          y1={8}
          x2={bx}
          y2={idx % 2 === 0 ? 2.5 : 4.5}
          stroke={stroke}
          strokeWidth={0.7}
        />
      ))}
    </g>
  );
}

function renderRuler(
  fill: string,
  width: number,
  height: number,
  p: FlyerThemePalette,
  keyPrefix: string,
  showNumbers = false
) {
  const tickCount = Math.floor(width / 7);
  const ticks = Array.from({ length: tickCount }, (_, i) => i + 1);
  return (
    <g>
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        rx={2}
        fill={fill}
        stroke={p.illStroke}
        strokeWidth={p.illStrokeWidth}
      />
      {ticks.map((i) => {
        const tx = i * 7;
        const isMajor = i % 3 === 0;
        return (
          <g key={`${keyPrefix}-rt-${i}`}>
            <line
              x1={tx}
              y1={height}
              x2={tx}
              y2={height - (isMajor ? height * 0.48 : height * 0.28)}
              stroke={p.illStroke}
              strokeWidth={isMajor ? 0.9 : 0.6}
            />
            {showNumbers && isMajor && i / 3 <= 5 ? (
              <text
                x={tx}
                y={height * 0.42}
                fill={p.illStroke}
                fontFamily={FONT_SANS}
                fontSize={5.5}
                fontWeight={600}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {String(i / 3)}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

function renderScallopedRosettePath(
  cx: number,
  cy: number,
  petals: number,
  rOuter: number,
  rInner: number
): string {
  const parts: string[] = [];
  const step = (Math.PI * 2) / petals;
  for (let i = 0; i < petals; i++) {
    const a1 = i * step;
    const aMid = a1 + step * 0.5;
    const a2 = a1 + step;
    const x1 = cx + Math.cos(a1) * rInner;
    const y1 = cy + Math.sin(a1) * rInner;
    const xCtrl = cx + Math.cos(aMid) * rOuter;
    const yCtrl = cy + Math.sin(aMid) * rOuter;
    const x2 = cx + Math.cos(a2) * rInner;
    const y2 = cy + Math.sin(a2) * rInner;
    if (i === 0) {
      parts.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)}`);
    }
    parts.push(`Q ${xCtrl.toFixed(1)} ${yCtrl.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

export function SchoolSuppliesBorder({
  widthPt,
  heightPt,
  palette: p,
  reserveBottomCenter = false,
}: SchoolSuppliesBorderProps) {
  const sw = p.illStrokeWidth;
  const stroke = p.illStroke;
  const yScale = heightPt / 792;
  const rosettePath = renderScallopedRosettePath(0, 0, 12, 41, 31);

  // Shift bottom-center books outward slightly when Free Ink Saver watermark sits at bottom center
  const leftBooksX = reserveBottomCenter ? 116 : 142;
  const rightBooksX = reserveBottomCenter ? widthPt - 238 : widthPt - 266;

  return (
    <g aria-hidden="true">
      {/* ===================== TOP EDGE SUPPLIES ===================== */}

      {/* Top-left yellow protractor */}
      <g transform="translate(46, 16) rotate(16)">
        {renderProtractor(p, 'top-pro')}
      </g>

      {/* Top-left green ruler */}
      <g transform="translate(106, -4) rotate(42)">
        {renderRuler(p.illGreen, 52, 20, p, 'top-gruler')}
      </g>

      {/* Top-center-left pink spiral notebook */}
      <g transform="translate(184, 16) rotate(-42)">
        <rect
          x={-30}
          y={-34}
          width={60}
          height={68}
          rx={5}
          fill={p.illPink}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={-16}
          y={-18}
          width={28}
          height={18}
          rx={2}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={sw * 0.75}
        />
        <line x1={-11} y1={-11} x2={7} y2={-11} stroke={stroke} strokeWidth={0.7} />
        <line x1={-11} y1={-6} x2={4} y2={-6} stroke={stroke} strokeWidth={0.7} />
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <g key={`top-nb-ring-${idx}`} transform={`translate(28, ${-26 + idx * 8.5})`}>
            <rect
              x={-5}
              y={-2}
              width={10}
              height={4}
              rx={2}
              fill={p.illPaper}
              stroke={stroke}
              strokeWidth={0.75}
            />
          </g>
        ))}
      </g>

      {/* Top-center watercolor paint palette & angled brush */}
      <g transform={`translate(${widthPt * 0.59}, 10) rotate(-22)`}>
        <rect
          x={-58}
          y={-24}
          width={116}
          height={46}
          rx={10}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={sw}
        />
        {[
          { cx: -38, cy: -8, fill: p.illBlue },
          { cx: -14, cy: -8, fill: p.illYellow },
          { cx: 10, cy: -8, fill: p.illCoral },
          { cx: 34, cy: -8, fill: p.illPink },
          { cx: -26, cy: 10, fill: p.illGreen },
          { cx: -2, cy: 10, fill: p.illOrange },
          { cx: 22, cy: 10, fill: p.illPurple },
        ].map((well, idx) => (
          <circle
            key={`well-${idx}`}
            cx={well.cx}
            cy={well.cy}
            r={8}
            fill={well.fill}
            stroke={stroke}
            strokeWidth={sw * 0.8}
          />
        ))}
        {/* Paint brush resting across palette */}
        <g transform="translate(-8, 12) rotate(-14)">
          <rect
            x={-48}
            y={-2.5}
            width={62}
            height={5}
            rx={2.5}
            fill={p.illWood}
            stroke={stroke}
            strokeWidth={0.75}
          />
          <rect
            x={14}
            y={-3}
            width={9}
            height={6}
            fill={p.illMetal}
            stroke={stroke}
            strokeWidth={0.75}
          />
          <path
            d="M 23 -3 Q 33 -4 37 0 Q 33 4 23 3 Z"
            fill={p.illInk}
            stroke={stroke}
            strokeWidth={0.7}
          />
        </g>
      </g>

      {/* Top-right orange & blue crayons */}
      <g transform={`translate(${widthPt - 92}, 10) rotate(22)`}>
        <rect
          x={-8}
          y={-26}
          width={16}
          height={34}
          rx={2}
          fill={p.illCoral}
          stroke={stroke}
          strokeWidth={sw}
        />
        <polygon
          points="-7,8 7,8 3,20 -3,20"
          fill={p.illCoral}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect x={-8} y={-8} width={16} height={4} fill={p.illInk} />
      </g>
      <g transform={`translate(${widthPt - 46}, 26) rotate(24)`}>
        <rect
          x={-11}
          y={-36}
          width={22}
          height={54}
          rx={3}
          fill={p.illBlue}
          stroke={stroke}
          strokeWidth={sw}
        />
        <polygon
          points="-10,18 10,18 4,34 -4,34"
          fill={p.illBlueDark}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect x={-11} y={-18} width={22} height={4.5} fill={p.illBlueDark} />
        <rect x={-11} y={4} width={22} height={4.5} fill={p.illBlueDark} />
        <ellipse cx={0} cy={-5} rx={5.5} ry={7} fill={p.illBlueDark} />
      </g>

      {/* ===================== LEFT EDGE SUPPLIES ===================== */}

      {/* Upper-left angled white ruler */}
      <g transform={`translate(-10, ${86 * yScale}) rotate(-45)`}>
        {renderRuler(p.illPaper, 78, 22, p, 'left-wruler', true)}
      </g>

      {/* Upper-left eraser */}
      <g transform={`translate(20, ${150 * yScale}) rotate(-18)`}>
        <rect
          x={-28}
          y={-15}
          width={36}
          height={30}
          rx={3}
          fill={p.illBlueLight}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={8}
          y={-15}
          width={24}
          height={30}
          rx={6}
          fill={p.illBlue}
          stroke={stroke}
          strokeWidth={sw}
        />
        <line x1={8} y1={-15} x2={8} y2={15} stroke={stroke} strokeWidth={sw} />
        <text
          x={-10}
          y={1}
          fill={p.illBlueDark}
          fontFamily={FONT_SANS}
          fontSize={7.2}
          fontWeight={700}
          textAnchor="middle"
          dominantBaseline="central"
        >
          ERASER
        </text>
        {/* Subtle motion sparks */}
        <line x1={36} y1={-10} x2={41} y2={-13} stroke={p.illBlueLight} strokeWidth={1.1} />
        <line x1={38} y1={0} x2={44} y2={0} stroke={p.illBlueLight} strokeWidth={1.1} />
        <line x1={36} y1={10} x2={41} y2={13} stroke={p.illBlueLight} strokeWidth={1.1} />
      </g>

      {/* Mid-upper-left glowing lightbulb */}
      <g transform={`translate(22, ${248 * yScale}) rotate(10)`}>
        <path
          d="M -25 -6 A 27 27 0 1 1 25 -6 C 24 8 15 16 14 26 L -14 26 C -15 16 -24 8 -25 -6 Z"
          fill={p.illYellow}
          stroke={stroke}
          strokeWidth={sw}
        />
        {/* Filament curves */}
        <path
          d="M -6 24 L -10 2 C -12 -6 -4 -8 -3 -1 C -2 -8 4 -8 4 -1 C 6 -8 13 -6 10 2 L 6 24"
          fill="none"
          stroke={p.illOrange}
          strokeWidth={1.7}
          strokeLinecap="round"
        />
        {/* Screw base */}
        <rect
          x={-13}
          y={26}
          width={26}
          height={15}
          rx={4}
          fill={p.illMetal}
          stroke={stroke}
          strokeWidth={sw}
        />
        <line x1={-12} y1={31} x2={12} y2={31} stroke={stroke} strokeWidth={1.1} />
        <line x1={-12} y1={36} x2={12} y2={36} stroke={stroke} strokeWidth={1.1} />
        <path
          d="M -8 41 L 8 41 Q 0 47 -8 41 Z"
          fill={p.illInk}
          stroke={stroke}
          strokeWidth={0.8}
        />
      </g>

      {/* Mid-left orange stationery cup */}
      <g transform={`translate(18, ${392 * yScale}) rotate(14)`}>
        {/* Purple paintbrush */}
        <g transform="translate(-14, -42) rotate(-14)">
          <rect
            x={-3.5}
            y={0}
            width={7}
            height={42}
            rx={2}
            fill={p.illPurple}
            stroke={stroke}
            strokeWidth={0.85}
          />
          <rect x={-4} y={-8} width={8} height={8} fill={p.illMetal} stroke={stroke} strokeWidth={0.75} />
          <path d="M -4 -8 Q -6 -18 0 -22 Q 6 -18 4 -8 Z" fill={p.illWood} stroke={stroke} strokeWidth={0.8} />
        </g>
        {/* White ruler */}
        <g transform="translate(-2, -52) rotate(5)">
          <rect
            x={-7}
            y={0}
            width={15}
            height={54}
            rx={1.5}
            fill={p.illPaper}
            stroke={stroke}
            strokeWidth={0.85}
          />
          {[8, 15, 22, 29, 36, 43].map((ry) => (
            <line key={`cup-r-${ry}`} x1={-7} y1={ry} x2={-1} y2={ry} stroke={stroke} strokeWidth={0.75} />
          ))}
        </g>
        {/* Blue pen */}
        <g transform="translate(15, -40) rotate(18)">
          <rect
            x={-4}
            y={0}
            width={8}
            height={44}
            rx={2.5}
            fill={p.illBlue}
            stroke={stroke}
            strokeWidth={0.85}
          />
          <rect x={-3} y={-6} width={6} height={6} rx={1.5} fill={p.illBlueDark} stroke={stroke} strokeWidth={0.75} />
          <line x1={4} y1={4} x2={6} y2={18} stroke={stroke} strokeWidth={1.1} />
        </g>
        {/* Tapered orange cup */}
        <polygon
          points="-26,-4 26,-4 20,44 -20,44"
          fill={p.illOrange}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={-28}
          y={-8}
          width={56}
          height={7}
          rx={3}
          fill={p.illYellow}
          stroke={stroke}
          strokeWidth={sw}
        />
      </g>

      {/* Lower-mid-left scalloped award ribbon rosette */}
      <g transform={`translate(24, ${512 * yScale}) rotate(-6)`}>
        {/* Two notched ribbon tails */}
        <polygon
          points="-16,24 -2,24 -12,72 -18,62 -26,70"
          fill={p.illCoral}
          stroke={stroke}
          strokeWidth={sw}
        />
        <polygon
          points="2,24 16,24 24,70 14,61 6,72"
          fill={p.illCoral}
          stroke={stroke}
          strokeWidth={sw}
        />
        {/* Scalloped outer badge */}
        <path d={rosettePath} fill={p.illOrange} stroke={stroke} strokeWidth={sw} />
        <circle cx={0} cy={0} r={24} fill={p.illPaper} stroke={stroke} strokeWidth={sw * 0.85} />
        <circle cx={0} cy={0} r={19} fill="none" stroke={p.illYellowDark} strokeWidth={1.1} />
      </g>

      {/* Lower-left pink clipboard */}
      <g transform={`translate(8, ${652 * yScale}) rotate(26)`}>
        <rect
          x={-30}
          y={-42}
          width={62}
          height={86}
          rx={6}
          fill={p.illPink}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={-23}
          y={-30}
          width={48}
          height={66}
          rx={2.5}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={sw * 0.8}
        />
        {/* Clipboard clip */}
        <rect
          x={-13}
          y={-47}
          width={28}
          height={15}
          rx={3.5}
          fill={p.illYellow}
          stroke={stroke}
          strokeWidth={sw}
        />
        <circle cx={1} cy={-43} r={3} fill={p.pageFill} stroke={stroke} strokeWidth={0.75} />
        {/* Paper lines */}
        {[-16, -6, 4, 14, 24].map((ly) => (
          <line
            key={`cb-l-${ly}`}
            x1={-16}
            y1={ly}
            x2={18}
            y2={ly}
            stroke={p.illPinkDark}
            strokeWidth={0.9}
          />
        ))}
      </g>

      {/* ===================== RIGHT EDGE SUPPLIES ===================== */}

      {/* Upper-right sharp yellow pencil */}
      <g transform={`translate(${widthPt - 28}, ${112 * yScale}) rotate(42)`}>
        <rect
          x={-4}
          y={-10}
          width={64}
          height={20}
          fill={p.illYellow}
          stroke={stroke}
          strokeWidth={sw}
        />
        <line x1={-4} y1={-3.5} x2={60} y2={-3.5} stroke={p.illYellowDark} strokeWidth={1} />
        <line x1={-4} y1={3.5} x2={60} y2={3.5} stroke={p.illYellowDark} strokeWidth={1} />
        <polygon
          points="-4,-10 -26,0 -4,10"
          fill={p.illWood}
          stroke={stroke}
          strokeWidth={sw}
        />
        <polygon points="-18,-3.6 -26,0 -18,3.6" fill={p.illInk} />
      </g>

      {/* Upper-right green ruler */}
      <g transform={`translate(${widthPt - 34}, ${182 * yScale}) rotate(46)`}>
        {renderRuler(p.illGreen, 58, 20, p, 'right-gruler-1')}
      </g>

      {/* Mid-upper-right yellow protractor */}
      <g transform={`translate(${widthPt - 24}, ${262 * yScale}) rotate(14)`}>
        {renderProtractor(p, 'right-pro-1')}
      </g>

      {/* Mid-right olive & tan backpack */}
      <g transform={`translate(${widthPt - 20}, ${368 * yScale}) rotate(-10)`}>
        {/* Top carry loop */}
        <path
          d="M -10 -46 Q 0 -62 12 -46"
          fill="none"
          stroke={p.illInk}
          strokeWidth={3}
          strokeLinecap="round"
        />
        {/* Side pocket */}
        <rect
          x={-34}
          y={4}
          width={14}
          height={34}
          rx={5}
          fill={p.illOrange}
          stroke={stroke}
          strokeWidth={sw}
        />
        {/* Main olive body */}
        <rect
          x={-26}
          y={-46}
          width={56}
          height={94}
          rx={18}
          fill={p.illOlive}
          stroke={stroke}
          strokeWidth={sw}
        />
        {/* Top flap */}
        <path
          d="M -26 -14 Q 2 2 30 -14 L 30 -32 C 30 -42 20 -46 10 -46 L -10 -46 C -20 -46 -26 -40 -26 -30 Z"
          fill={p.illOlive}
          stroke={stroke}
          strokeWidth={sw}
        />
        {/* Tan accent band on left */}
        <path
          d="M -26 -24 L -12 -24 L -12 46 L -18 46 C -23 46 -26 42 -26 36 Z"
          fill={p.illOrange}
          stroke={stroke}
          strokeWidth={sw * 0.8}
        />
        {/* Center buckle strap */}
        <rect
          x={-2}
          y={-44}
          width={8}
          height={48}
          rx={2}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={0.8}
        />
        <rect
          x={-4}
          y={-12}
          width={12}
          height={9}
          rx={1.5}
          fill={p.illInk}
          stroke={stroke}
          strokeWidth={0.7}
        />
        {/* Front zippered pocket */}
        <rect
          x={-16}
          y={12}
          width={40}
          height={28}
          rx={6}
          fill={p.illYellowDark}
          stroke={stroke}
          strokeWidth={sw}
        />
        <line x1={-12} y1={20} x2={20} y2={20} stroke={stroke} strokeWidth={1.1} />
      </g>

      {/* Mid-lower-right spiral notepad with pens */}
      <g transform={`translate(${widthPt - 20}, ${492 * yScale}) rotate(-14)`}>
        <rect
          x={-34}
          y={-36}
          width={68}
          height={76}
          rx={4}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={sw}
        />
        {[-22, -12, -2, 8, 18, 28].map((ny) => (
          <line
            key={`np-l-${ny}`}
            x1={-24}
            y1={ny}
            x2={26}
            y2={ny}
            stroke={p.illBlueLight}
            strokeWidth={0.85}
          />
        ))}
        {/* Spiral left rings */}
        {[-28, -18, -8, 2, 12, 22, 32].map((ry) => (
          <rect
            key={`np-r-${ry}`}
            x={-39}
            y={ry - 2}
            width={10}
            height={4}
            rx={2}
            fill={p.illMetal}
            stroke={stroke}
            strokeWidth={0.7}
          />
        ))}
        {/* Angled dark pen */}
        <g transform="translate(-14, 4) rotate(-26)">
          <rect x={-3} y={-28} width={6} height={50} rx={2} fill={p.illBlueDark} stroke={stroke} strokeWidth={0.75} />
          <polygon points="-3,22 3,22 0,30" fill={p.illInk} />
        </g>
        {/* Vertical red pen */}
        <g transform="translate(22, 6) rotate(12)">
          <rect x={-3.5} y={-26} width={7} height={52} rx={2} fill={p.illCoral} stroke={stroke} strokeWidth={0.75} />
          <polygon points="-3,26 3,26 0,33" fill={p.illInk} />
        </g>
      </g>

      {/* Lower-right green ruler */}
      <g transform={`translate(${widthPt - 34}, ${588 * yScale}) rotate(44)`}>
        {renderRuler(p.illGreen, 56, 20, p, 'right-gruler-2')}
      </g>

      {/* Lower-right yellow protractor */}
      <g transform={`translate(${widthPt - 24}, ${666 * yScale}) rotate(14)`}>
        {renderProtractor(p, 'right-pro-2')}
      </g>

      {/* ===================== BOTTOM EDGE SUPPLIES ===================== */}

      {/* Bottom-left yellow & pink spiral notebooks */}
      <g transform={`translate(24, ${heightPt - 24}) rotate(16)`}>
        <rect
          x={-34}
          y={-32}
          width={56}
          height={64}
          rx={4}
          fill={p.illYellow}
          stroke={stroke}
          strokeWidth={sw}
        />
      </g>
      <g transform={`translate(62, ${heightPt - 22}) rotate(28)`}>
        <rect
          x={-34}
          y={-38}
          width={68}
          height={76}
          rx={5}
          fill={p.illPink}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={-16}
          y={-22}
          width={34}
          height={18}
          rx={2}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={sw * 0.8}
        />
        {[-28, -18, -8, 2, 12, 22].map((sy) => (
          <rect
            key={`bot-nb-r-${sy}`}
            x={-39}
            y={sy}
            width={10}
            height={4}
            rx={2}
            fill={p.illInk}
          />
        ))}
      </g>

      {/* Bottom-center-left stacked textbooks */}
      <g transform={`translate(${leftBooksX}, ${heightPt - 34})`}>
        {/* Bottom yellow textbook */}
        <rect
          x={-6}
          y={16}
          width={124}
          height={22}
          rx={3}
          fill={p.illYellow}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={68}
          y={19}
          width={46}
          height={16}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={0.75}
        />
        <line x1={71} y1={24} x2={112} y2={24} stroke={stroke} strokeWidth={0.55} />
        <line x1={71} y1={29} x2={112} y2={29} stroke={stroke} strokeWidth={0.55} />
        {/* Top green textbook */}
        <polygon
          points="0,0 116,-4 126,12 10,16"
          fill={p.illGreen}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={6}
          y={12}
          width={114}
          height={10}
          rx={2}
          fill={p.illPaper}
          stroke={stroke}
          strokeWidth={sw * 0.8}
        />
        <rect
          x={6}
          y={12}
          width={76}
          height={10}
          rx={2}
          fill={p.illGreenDark}
          stroke={stroke}
          strokeWidth={sw * 0.8}
        />
      </g>

      {/* Bottom-center-right blue notebook, sticky pad & pencils */}
      <g transform={`translate(${rightBooksX}, ${heightPt - 30})`}>
        {/* Blue & red tilted pencils peeking behind */}
        <g transform="translate(-14, -8) rotate(-20)">
          <rect x={-4} y={0} width={8} height={38} fill={p.illBlue} stroke={stroke} strokeWidth={0.8} />
          <polygon points="-4,0 4,0 0,-11" fill={p.illWood} stroke={stroke} strokeWidth={0.75} />
          <polygon points="-1.5,-7 1.5,-7 0,-11" fill={p.illInk} />
        </g>
        <g transform="translate(0, -16) rotate(-14)">
          <rect x={-4.5} y={0} width={9} height={46} fill={p.illCoral} stroke={stroke} strokeWidth={0.8} />
          <polygon points="-4.5,0 4.5,0 0,-12" fill={p.illWood} stroke={stroke} strokeWidth={0.75} />
          <polygon points="-1.5,-8 1.5,-8 0,-12" fill={p.illInk} />
        </g>
        {/* Blue spiral notebook */}
        <g transform="translate(52, 6) rotate(-8)">
          <rect
            x={-34}
            y={-28}
            width={68}
            height={58}
            rx={5}
            fill={p.illBlue}
            stroke={stroke}
            strokeWidth={sw}
          />
          {[-20, -10, 0, 10, 20].map((by) => (
            <rect key={`bn-r-${by}`} x={-39} y={by} width={9} height={3.8} rx={1.5} fill={p.illCoral} />
          ))}
        </g>
        {/* Yellow sticky notepad layered in front */}
        <g transform="translate(68, 18) rotate(-14)">
          <rect
            x={-28}
            y={-18}
            width={56}
            height={36}
            rx={3}
            fill={p.illYellow}
            stroke={stroke}
            strokeWidth={sw}
          />
        </g>
      </g>

      {/* Bottom-right A+ binder & pink notebook */}
      <g transform={`translate(${widthPt - 74}, ${heightPt - 20}) rotate(-18)`}>
        {/* Peeking yellow A+ paper */}
        <rect
          x={-32}
          y={-42}
          width={64}
          height={42}
          rx={2}
          fill={p.illYellow}
          stroke={stroke}
          strokeWidth={sw}
        />
        <text
          x={14}
          y={-28}
          fill={p.illCoral}
          fontFamily={FONT_SANS}
          fontSize={10}
          fontWeight={700}
          textAnchor="middle"
        >
          A+
        </text>
        {/* Blue binder cover */}
        <rect
          x={-34}
          y={-32}
          width={68}
          height={68}
          rx={4}
          fill={p.illBlue}
          stroke={stroke}
          strokeWidth={sw}
        />
        <rect
          x={-20}
          y={-18}
          width={40}
          height={34}
          rx={2.5}
          fill={p.illBlueLight}
          stroke={stroke}
          strokeWidth={sw * 0.8}
        />
      </g>
      {/* Far bottom-right pink notebook & pencil */}
      <g transform={`translate(${widthPt - 10}, ${heightPt - 20}) rotate(-18)`}>
        <rect
          x={-16}
          y={-34}
          width={36}
          height={58}
          rx={3}
          fill={p.illPink}
          stroke={stroke}
          strokeWidth={sw}
        />
      </g>
    </g>
  );
}
