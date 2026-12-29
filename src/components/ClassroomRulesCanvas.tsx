import React from 'react';
import type { ClassroomRule, HostTier, PaperConfig, ThemeId } from '../types/print';
import { FLYER_THEME_PALETTES, THEME_OPTIONS } from '../data/presets';
import { SchoolSuppliesBorder } from './SchoolSuppliesBorder';

const FONT_SANS = '"Helvetica", Arial, sans-serif';

function estimateTextWidth(text: string, fontSize: number, isBold = false): number {
  const boldFactor = isBold ? 1.07 : 1;
  let widthUnits = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === ' ') {
      widthUnits += 0.28;
    } else if ('ilI1|!.,:;\'`'.includes(ch)) {
      widthUnits += 0.31;
    } else if ('fjrt()-'.includes(ch)) {
      widthUnits += 0.38;
    } else if ('mwMW@%&'.includes(ch)) {
      widthUnits += 0.86;
    } else if (ch >= 'A' && ch <= 'Z') {
      widthUnits += 0.68;
    } else if (ch >= '0' && ch <= '9') {
      widthUnits += 0.56;
    } else {
      widthUnits += 0.53;
    }
  }
  return widthUnits * fontSize * boldFactor;
}

function wrapTextToLines(
  rawText: string,
  maxWidth: number,
  fontSize: number,
  maxLines: number,
  isBold = false
): string[] {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return [];
  }

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize, isBold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length === maxLines) {
          // Append ellipsis on last allowed line if more words remain
          let last = lines[maxLines - 1];
          while (
            last.length > 3 &&
            estimateTextWidth(`${last}…`, fontSize, isBold) > maxWidth
          ) {
            last = last.slice(0, -1).trimEnd();
          }
          lines[maxLines - 1] = `${last}…`;
          return lines;
        }
        current = word;
      } else {
        // Single long word fallback
        let slice = word;
        while (
          slice.length > 3 &&
          estimateTextWidth(`${slice}…`, fontSize, isBold) > maxWidth
        ) {
          slice = slice.slice(0, -1);
        }
        current = `${slice}…`;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function fitFontSize(
  text: string,
  preferredSize: number,
  minSize: number,
  maxWidth: number,
  isBold = true
): number {
  const cleaned = text.trim();
  if (!cleaned) return preferredSize;
  let size = preferredSize;
  while (size > minSize && estimateTextWidth(cleaned, size, isBold) > maxWidth) {
    size -= 1;
  }
  return size;
}

/**
 * Builds a single closed SVG path for the signature rounded cloud-topped rule capsule
 * so both flat color fills and monochrome Ink Saver strokes render seamlessly with zero inner seam.
 */
function buildCloudCapsulePath(
  x: number,
  y: number,
  width: number,
  height: number,
  cloudScale: number
): string {
  const r = height / 2;
  const xL = x;
  const xR = x + width;
  const yT = y;
  const yB = y + height;

  // Cloud sits smoothly along the top-left edge above the number badge area
  const cStart = xL + r + 2;
  const w1 = 22 * cloudScale;
  const h1 = 14 * cloudScale;
  const w2 = 42 * cloudScale;
  const h2 = 30 * cloudScale;
  const w3 = 26 * cloudScale;
  const h3 = 15 * cloudScale;

  const p1End = cStart + w1;
  const p2End = p1End + w2;
  const p3End = p2End + w3;

  return [
    `M ${(xL + r).toFixed(1)} ${yT.toFixed(1)}`,
    `L ${cStart.toFixed(1)} ${yT.toFixed(1)}`,
    // Left small cloud puff
    `C ${(cStart - 1).toFixed(1)} ${(yT - h1).toFixed(1)}, ${(p1End - 4).toFixed(1)} ${(yT - h1 * 1.08).toFixed(1)}, ${p1End.toFixed(1)} ${(yT - h1 * 0.62).toFixed(1)}`,
    // Center tall cloud puff
    `C ${(p1End + 6).toFixed(1)} ${(yT - h2).toFixed(1)}, ${(p2End - 6).toFixed(1)} ${(yT - h2).toFixed(1)}, ${p2End.toFixed(1)} ${(yT - h3 * 0.68).toFixed(1)}`,
    // Right small cloud puff settling back to top edge
    `C ${(p2End + 6).toFixed(1)} ${(yT - h3 * 1.05).toFixed(1)}, ${(p3End + 1).toFixed(1)} ${(yT - h3 * 0.85).toFixed(1)}, ${p3End.toFixed(1)} ${yT.toFixed(1)}`,
    `L ${(xR - r).toFixed(1)} ${yT.toFixed(1)}`,
    `A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(xR - r).toFixed(1)} ${yB.toFixed(1)}`,
    `L ${(xL + r).toFixed(1)} ${yB.toFixed(1)}`,
    `A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(xL + r).toFixed(1)} ${yT.toFixed(1)}`,
    'Z',
  ].join(' ');
}

/**
 * Builds the softly organic rounded-pillow top banner path matching the reference poster.
 */
function buildOrganicBannerPath(
  cx: number,
  topY: number,
  width: number,
  height: number
): string {
  const halfW = width / 2;
  const left = cx - halfW;
  const right = cx + halfW;
  const bottom = topY + height;
  const midY = topY + height / 2;

  return [
    `M ${(left + 44).toFixed(1)} ${(topY + 4).toFixed(1)}`,
    `C ${(cx - halfW * 0.35).toFixed(1)} ${(topY - 3).toFixed(1)}, ${(cx + halfW * 0.35).toFixed(1)} ${(topY + 5).toFixed(1)}, ${(right - 44).toFixed(1)} ${(topY + 8).toFixed(1)}`,
    `C ${(right + 5).toFixed(1)} ${(topY + 12).toFixed(1)}, ${(right + 7).toFixed(1)} ${(midY - 8).toFixed(1)}, ${(right - 2).toFixed(1)} ${(bottom - 34).toFixed(1)}`,
    `C ${(right - 9).toFixed(1)} ${(bottom + 4).toFixed(1)}, ${(right - 36).toFixed(1)} ${(bottom + 5).toFixed(1)}, ${(right - 72).toFixed(1)} ${(bottom + 1).toFixed(1)}`,
    `C ${(cx + halfW * 0.25).toFixed(1)} ${(bottom - 3).toFixed(1)}, ${(cx - halfW * 0.3).toFixed(1)} ${(bottom + 2).toFixed(1)}, ${(left + 58).toFixed(1)} ${(bottom - 1).toFixed(1)}`,
    `C ${(left + 12).toFixed(1)} ${(bottom - 4).toFixed(1)}, ${(left - 6).toFixed(1)} ${(bottom - 26).toFixed(1)}, ${(left - 2).toFixed(1)} ${(midY + 6).toFixed(1)}`,
    `C ${(left + 2).toFixed(1)} ${(topY + 26).toFixed(1)}, ${(left + 10).toFixed(1)} ${(topY + 8).toFixed(1)}, ${(left + 44).toFixed(1)} ${(topY + 4).toFixed(1)}`,
    'Z',
  ].join(' ');
}

export interface ClassroomRulesCanvasProps {
  bannerLine1: string;
  bannerLine2: string;
  classroomFooter: string;
  rules: ClassroomRule[];
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function ClassroomRulesCanvas({
  bannerLine1,
  bannerLine2,
  classroomFooter,
  rules,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: ClassroomRulesCanvasProps) {
  const palette = FLYER_THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt } = paper;
  const centerX = widthPt / 2;
  const ruleCount = rules.length;
  const trimmedFooter = classroomFooter.trim();
  const hasFooter = trimmedFooter.length > 0;

  // Grid geometry
  const gridStep = 38;
  const verticalGridLines: number[] = [];
  for (let gx = gridStep / 2; gx < widthPt; gx += gridStep) {
    verticalGridLines.push(gx);
  }
  const horizontalGridLines: number[] = [];
  for (let gy = gridStep / 2; gy < heightPt; gy += gridStep) {
    horizontalGridLines.push(gy);
  }

  // Banner geometry adapts gently when 6 rules need slightly more vertical breathing room
  const isCompact = ruleCount >= 6;
  const bannerW = Math.min(430, widthPt - 168);
  const bannerH = isCompact ? 128 : 144;
  const bannerTopY = paper.id === 'a4' ? (isCompact ? 42 : 48) : (isCompact ? 36 : 42);
  const bannerBottomY = bannerTopY + bannerH;
  const bannerPath = buildOrganicBannerPath(centerX, bannerTopY, bannerW, bannerH);

  const line1 = bannerLine1.trim() || 'Classroom';
  const line2 = bannerLine2.trim();
  const hasTwoBannerLines = line2.length > 0;
  const bannerInnerMaxW = bannerW - 54;
  const bannerFontSize1 = fitFontSize(
    line1,
    hasTwoBannerLines ? (isCompact ? 43 : 48) : 44,
    24,
    bannerInnerMaxW,
    true
  );
  const bannerFontSize2 = hasTwoBannerLines
    ? fitFontSize(line2, isCompact ? 43 : 48, 24, bannerInnerMaxW, true)
    : 0;

  // Adaptive vertical layout metrics for 3–6 rules
  const cardInsetX = paper.id === 'a4' ? 74 : 78;
  const cardW = widthPt - cardInsetX * 2;
  const cardX = cardInsetX;

  const rulesStartTopY = bannerBottomY + (isCompact ? 26 : 32);
  const footerCenterY = heightPt - 78;
  const rulesEndBottomY = hasFooter ? footerCenterY - 22 : heightPt - 82;
  const availableRulesH = Math.max(240, rulesEndBottomY - rulesStartTopY);

  const layoutPresets: Record<
    number,
    {
      cardH: number;
      headingSize: number;
      bodySize: number;
      lineHeight: number;
      maxDescLines: number;
      cloudScale: number;
      headingBandH: number;
    }
  > = {
    3: {
      cardH: 74,
      headingSize: 23,
      bodySize: 13.5,
      lineHeight: 17.5,
      maxDescLines: 3,
      cloudScale: 1.06,
      headingBandH: 28,
    },
    4: {
      cardH: 64,
      headingSize: 21.5,
      bodySize: 12.8,
      lineHeight: 16.5,
      maxDescLines: 3,
      cloudScale: 1.0,
      headingBandH: 26,
    },
    5: {
      cardH: 55,
      headingSize: 19.2,
      bodySize: 11.8,
      lineHeight: 15,
      maxDescLines: 2,
      cloudScale: 0.9,
      headingBandH: 23,
    },
    6: {
      cardH: 48,
      headingSize: 17.2,
      bodySize: 11,
      lineHeight: 13.8,
      maxDescLines: 2,
      cloudScale: 0.8,
      headingBandH: 20,
    },
  };

  const metrics = layoutPresets[ruleCount] ?? layoutPresets[4];
  const blockH = metrics.headingBandH + metrics.cardH;
  const totalBlocksH = blockH * ruleCount;
  const rawGap =
    ruleCount > 1 ? (availableRulesH - totalBlocksH) / (ruleCount - 1) : 0;
  const clampedGap = Math.max(10, Math.min(34, rawGap));
  const usedStackH = totalBlocksH + clampedGap * Math.max(0, ruleCount - 1);
  const stackStartY =
    rulesStartTopY + Math.max(0, (availableRulesH - usedStackH) / 2);

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  // Footer pill width calculation
  const footerFontSize = 10.5;
  const footerPillW = Math.min(
    cardW - 36,
    Math.max(170, estimateTextWidth(trimmedFooter, footerFontSize, true) + 34)
  );

  const ariaTitle = hasTwoBannerLines ? `${line1} ${line2}` : line1;

  return (
    <div
      className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
    >
      <svg
        ref={(el) => onRegisterSvg(0, el)}
        xmlns="http://www.w3.org/2000/svg"
        width={widthPt}
        height={heightPt}
        viewBox={`0 0 ${widthPt} ${heightPt}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        role="img"
        aria-label={`${ariaTitle} — Illustrated Classroom Rules Flyer (${paper.shortLabel})`}
      >
        {/* 1. Full-bleed flat backdrop */}
        <rect
          x={0}
          y={0}
          width={widthPt}
          height={heightPt}
          fill={palette.pageFill}
        />

        {/* 2. Subtle architectural classroom grid */}
        <g aria-hidden="true">
          {verticalGridLines.map((gx) => (
            <line
              key={`gv-${gx}`}
              x1={gx}
              y1={0}
              x2={gx}
              y2={heightPt}
              stroke={palette.gridStroke}
              strokeWidth={palette.gridStrokeWidth}
            />
          ))}
          {horizontalGridLines.map((gy) => (
            <line
              key={`gh-${gy}`}
              x1={0}
              y1={gy}
              x2={widthPt}
              y2={gy}
              stroke={palette.gridStroke}
              strokeWidth={palette.gridStrokeWidth}
            />
          ))}
        </g>

        {/* 3. Pure vector illustrated school supplies border */}
        <SchoolSuppliesBorder
          widthPt={widthPt}
          heightPt={heightPt}
          palette={palette}
          reserveBottomCenter={showFreeWatermark}
        />

        {/* 4. Organic rounded top title banner */}
        <g>
          {/* Flat offset shadow (no SVG <filter>) */}
          <path
            d={bannerPath}
            transform="translate(3, 5)"
            fill={palette.bannerShadow}
          />
          <path
            d={bannerPath}
            fill={palette.bannerFill}
            stroke={palette.bannerBorder}
            strokeWidth={palette.bannerBorderWidth}
          />

          {hasTwoBannerLines ? (
            <>
              {/* Top title line */}
              {palette.bannerTextShadow ? (
                <text
                  x={centerX + 2}
                  y={bannerTopY + bannerH * 0.42 + 2.5}
                  fill={palette.bannerTextShadow}
                  fontFamily={FONT_SANS}
                  fontSize={bannerFontSize1}
                  fontWeight={800}
                  letterSpacing={0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {line1}
                </text>
              ) : null}
              <text
                x={centerX}
                y={bannerTopY + bannerH * 0.42}
                fill={palette.bannerTextFill}
                fontFamily={FONT_SANS}
                fontSize={bannerFontSize1}
                fontWeight={800}
                letterSpacing={0.5}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {line1}
              </text>

              {/* Second title line */}
              {palette.bannerTextShadow ? (
                <text
                  x={centerX + 2}
                  y={bannerTopY + bannerH * 0.74 + 2.5}
                  fill={palette.bannerTextShadow}
                  fontFamily={FONT_SANS}
                  fontSize={bannerFontSize2}
                  fontWeight={800}
                  letterSpacing={0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {line2}
                </text>
              ) : null}
              <text
                x={centerX}
                y={bannerTopY + bannerH * 0.74}
                fill={palette.bannerTextFill}
                fontFamily={FONT_SANS}
                fontSize={bannerFontSize2}
                fontWeight={800}
                letterSpacing={0.5}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {line2}
              </text>
            </>
          ) : (
            <>
              {palette.bannerTextShadow ? (
                <text
                  x={centerX + 2}
                  y={bannerTopY + bannerH * 0.54 + 2.5}
                  fill={palette.bannerTextShadow}
                  fontFamily={FONT_SANS}
                  fontSize={bannerFontSize1}
                  fontWeight={800}
                  letterSpacing={0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {line1}
                </text>
              ) : null}
              <text
                x={centerX}
                y={bannerTopY + bannerH * 0.54}
                fill={palette.bannerTextFill}
                fontFamily={FONT_SANS}
                fontSize={bannerFontSize1}
                fontWeight={800}
                letterSpacing={0.5}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {line1}
              </text>
            </>
          )}
        </g>

        {/* 5. Adaptive numbered cloud-topped rule cards (3 to 6 rules) */}
        <g>
          {rules.map((rule, index) => {
            const blockTopY = stackStartY + index * (blockH + clampedGap);
            const cardY = blockTopY + metrics.headingBandH;
            const capsulePath = buildCloudCapsulePath(
              cardX,
              cardY,
              cardW,
              metrics.cardH,
              metrics.cloudScale
            );

            const badgeNumber = String(index + 1).padStart(2, '0');
            const badgeCx = cardX + metrics.cardH / 2;
            const badgeCy = cardY + metrics.cardH / 2;
            const badgeR = metrics.cardH / 2 - (isCompact ? 4.5 : 5.5);

            // Position bold rule title cleanly to the right of the cloud puff
            const cloudFootprintEnd =
              cardX + metrics.cardH / 2 + 2 + 90 * metrics.cloudScale;
            const headingX = cloudFootprintEnd + 10;
            const headingMaxW = cardX + cardW - headingX - 8;
            const ruleTitleText = rule.title.trim() || `Classroom Rule ${index + 1}`;
            const fittedHeadingSize = fitFontSize(
              ruleTitleText,
              metrics.headingSize,
              13,
              headingMaxW,
              true
            );
            const headingY = cardY - 8;

            // Description text inside the capsule to the right of the circular badge
            const descX = cardX + metrics.cardH + 14;
            const descMaxW = cardW - metrics.cardH - 34;
            const descLines = wrapTextToLines(
              rule.description,
              descMaxW,
              metrics.bodySize,
              metrics.maxDescLines,
              false
            );
            const totalDescH =
              descLines.length > 0
                ? (descLines.length - 1) * metrics.lineHeight
                : 0;
            const firstDescLineY =
              cardY + metrics.cardH / 2 - totalDescH / 2;

            return (
              <g key={rule.id}>
                {/* Flat offset drop shadow beneath capsule */}
                {palette.cardShadow ? (
                  <path
                    d={capsulePath}
                    transform="translate(2.5, 4.5)"
                    fill={palette.cardShadow}
                  />
                ) : null}

                {/* Unified cloud + rounded capsule shape */}
                <path
                  d={capsulePath}
                  fill={palette.cardFill}
                  stroke={palette.cardStroke}
                  strokeWidth={palette.cardStrokeWidth}
                />

                {/* Bold rule heading sitting cleanly beside the cloud crest */}
                <text
                  x={headingX}
                  y={headingY}
                  fill={palette.ruleHeadingFill}
                  fontFamily={FONT_SANS}
                  fontSize={fittedHeadingSize}
                  fontWeight={800}
                  dominantBaseline="alphabetic"
                >
                  {ruleTitleText}
                </text>

                {/* Circular rule number badge */}
                <circle
                  cx={badgeCx}
                  cy={badgeCy}
                  r={badgeR}
                  fill={palette.badgeFill}
                />
                <text
                  x={badgeCx}
                  y={badgeCy + 0.5}
                  fill={palette.badgeTextFill}
                  fontFamily={FONT_SANS}
                  fontSize={Math.max(10.5, badgeR * 0.62)}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {badgeNumber}
                </text>

                {/* Wrapped rule description lines */}
                {descLines.map((lineText, lineIdx) => (
                  <text
                    key={`${rule.id}-line-${lineIdx}`}
                    x={descX}
                    y={firstDescLineY + lineIdx * metrics.lineHeight}
                    fill={palette.bodyTextFill}
                    fontFamily={FONT_SANS}
                    fontSize={metrics.bodySize}
                    fontWeight={400}
                    dominantBaseline="central"
                  >
                    {lineText}
                  </text>
                ))}
              </g>
            );
          })}
        </g>

        {/* 6. Optional Classroom / Teacher Attribution Line */}
        {hasFooter ? (
          <g>
            <rect
              x={centerX - footerPillW / 2}
              y={footerCenterY - 12}
              width={footerPillW}
              height={24}
              rx={12}
              fill={palette.footerPillFill}
              stroke={palette.footerPillStroke}
              strokeWidth={1.1}
            />
            <text
              x={centerX}
              y={footerCenterY + 0.5}
              fill={palette.footerTextFill}
              fontFamily={FONT_SANS}
              fontSize={footerFontSize}
              fontWeight={700}
              letterSpacing={0.35}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {trimmedFooter}
            </text>
          </g>
        ) : null}

        {/* 7. Conditional Free-Tier Centered Footer Watermark (Free + Ink Saver ONLY) */}
        {showFreeWatermark ? (
          <g>
            <rect
              x={centerX - 56}
              y={heightPt - 22}
              width={112}
              height={16}
              rx={8}
              fill={palette.pageFill}
            />
            <text
              x={centerX}
              y={heightPt - 13}
              fill={palette.watermarkFill}
              fontFamily={FONT_SANS}
              fontSize={8}
              fontWeight={400}
              letterSpacing={0.4}
              textAnchor="middle"
              dominantBaseline="central"
            >
              PrintReadyTool.com
            </text>
          </g>
        ) : null}
      </svg>
    </div>
  );
}
