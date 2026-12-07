"use client";

import { useId, useRef, type PointerEvent } from "react";

import type { SizeSlider } from "@/lib/play/types";

import styles from "./SizeActivity.module.css";

type SizeActivityProps = {
  slider?: SizeSlider;
  unit: string;
  input: string;
  onInput: (value: string) => void;
  onSubmit: (value: string) => void;
  disabled: boolean;
  reaction: "idle" | "waiting" | "wrong" | "correct";
  eventId?: number;
  feedback?: string;
};

const lengthUnit = /^(?:mm|cm|dm|m|km|µm|μm|in|ft|yd|mi|millimet(?:er|re)s?|centimet(?:er|re)s?|met(?:er|re)s?|kilomet(?:er|re)s?|inch(?:es)?|feet|foot|yards?|miles?)$/i;
const massUnit = /^(?:µg|μg|mcg|mg|g|kg|t|lb|lbs|oz|milligrams?|grams?|kilograms?|ounces?|pounds?|ton(?:ne)?s?)$/i;
const capacityUnit = /^(?:ml|cl|dl|l|ltrs?|cc|(?:cubic )?(?:mm|cm|dm|m|ft|in)[³3]|cups?|pints?|qt|quarts?|gal|gallons?|fl\.?\s*oz\.?|fluid ounces?|(?:milli|centi|deci)?lit(?:er|re)s?)$/i;
const timeUnit = /^(?:ms|s|secs?|seconds?|min|mins|minutes?|h|hrs?|hours?|d|days?|wks?|weeks?|months?|yrs?|years?)$/i;
const rulerTop = 44;
const rulerBottom = 151;
const drawingHeight = 228;

function digitsAfterPoint(value: number) {
  const [mantissa, exponent = "0"] = value.toString().split("e");
  return Math.max(0, (mantissa.split(".")[1]?.length ?? 0) - Number(exponent));
}

function snap(value: number, slider: SizeSlider) {
  const { min, max, step } = slider;
  const bounded = Math.min(max, Math.max(min, value));
  const count = (max - min) / step;
  const index = Math.min(Math.floor(count + Number.EPSILON * Math.max(1, count)),
    Math.round((bounded - min) / step));
  if (!Number.isFinite(index)) return bounded;

  const raw = min + index * step;
  const precision = Math.max(digitsAfterPoint(min), digitsAfterPoint(step));
  return Math.min(max, precision <= 100 ? Number(raw.toFixed(precision)) : raw);
}

function decimalText(value: number) {
  const [mantissa, exponent] = value.toString().split("e");
  if (!exponent) return mantissa;
  const [whole, fraction = ""] = mantissa.split(".");
  const digits = whole + fraction;
  const point = whole.length + Number(exponent);
  if (point <= 0) return "0." + "0".repeat(-point) + digits;
  if (point >= digits.length) return digits + "0".repeat(point - digits.length);
  return digits.slice(0, point) + "." + digits.slice(point);
}

function tickLabel(value: number) {
  const text = decimalText(value);
  return text.length <= 6 ? text : Number(value.toPrecision(3)).toString();
}

function measurementKind(unit: string) {
  if (lengthUnit.test(unit)) return "height";
  if (massUnit.test(unit)) return "mass";
  if (capacityUnit.test(unit) || /^(?:cubic (?:millimet|centimet|met)(?:er|re)s?|cubic (?:foot|feet|inch(?:es)?))$/i.test(unit)) return "capacity";
  if (timeUnit.test(unit)) return "time";
  return "abstract";
}

function MeasurementTool({
  kind, proportion,
}: { kind: "mass" | "capacity" | "time" | "abstract"; proportion: number }) {
  if (kind === "mass") return (
    <>
      <path d="M133 86h114l24 94q3 14-11 14H120q-14 0-11-14Z" fill="#ffcd6b" stroke="#492839" strokeWidth="3.2" />
      <rect x="115" y="78" width="150" height="16" rx="6" fill="#f2a550" stroke="#492839" strokeWidth="3" />
      <path d="M154 77V58q0-9 10-9h48q9 0 9 9v19Z" fill="#ff9971" stroke="#492839" strokeWidth="3" />
      <path d="M145 156a45 45 0 0 1 90 0Z" fill="#fff5c8" stroke="#492839" strokeWidth="2.8" />
      <path d="m154 145 8 2m7-22 4 7m17-14v8m21-1-4 7m19 13-8 2" stroke="#9d5534" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M190 156v-31" transform={`rotate(${-58 + proportion * 116} 190 156)`} stroke="#ae5334" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="190" cy="156" r="4" fill="#492839" />
      <path d="M132 180h20m76 0h20" stroke="#f3a051" strokeWidth="3.4" strokeLinecap="round" />
    </>
  );

  if (kind === "capacity") {
    const fillTop = 169 - proportion * 84;
    return (
      <>
        <path d="M241 94h19q24 0 24 27t-25 28h-14" fill="none" stroke="#492839" strokeWidth="19" strokeLinecap="round" />
        <path d="M241 94h19q24 0 24 27t-25 28h-14" fill="none" stroke="#ffd174" strokeWidth="13" strokeLinecap="round" />
        <path d="M121 67h133v108q0 18-18 18h-87q-18 0-18-18V83Z" fill="#fff5d4" stroke="#492839" strokeWidth="3.2" strokeLinejoin="round" />
        <path d={`M138 ${fillTop}q19-7 40 0t69 0v${171 - fillTop}q0 13-13 13h-83q-13 0-13-13Z`} fill="#8cccba" />
        <path d="M139 91h17m-17 15h11m-11 15h17m-17 15h11m-11 15h17m-17 15h11" stroke="#492839" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M237 82v88" stroke="#fffdf6" strokeWidth="4.5" strokeLinecap="round" />
      </>
    );
  }

  if (kind === "time") return (
    <>
      <path d="M178 38h24v20h-24Z" fill="#f8a858" stroke="#492839" strokeWidth="3" />
      <rect x="168" y="30" width="44" height="13" rx="5" fill="#ffcc66" stroke="#492839" strokeWidth="3" />
      <path d="m238 68 11-12 10 9-11 12" fill="#f8a858" stroke="#492839" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="190" cy="125" r="66" fill="#ffcd6b" stroke="#492839" strokeWidth="3.2" />
      <circle cx="190" cy="125" r="54" fill="#fff5c8" stroke="#492839" strokeWidth="2.7" />
      {Array.from({ length: 12 }, (_, index) => (
        <path key={index} d="M190 76v7" transform={`rotate(${index * 30} 190 125)`} stroke="#795035" strokeWidth="2.4" strokeLinecap="round" />
      ))}
      <path d="M190 125V88" transform={`rotate(${proportion * 350} 190 125)`} stroke="#b65a36" strokeWidth="4" strokeLinecap="round" />
      <circle cx="190" cy="125" r="5" fill="#492839" />
    </>
  );

  return (
    <>
      <rect x="102" y="69" width="176" height="113" rx="18" fill="#ffdb80" stroke="#492839" strokeWidth="3" />
      <rect x="116" y="82" width="148" height="87" rx="11" fill="#fff6d2" stroke="#b37546" strokeWidth="2.4" />
      <path d="M137 134h106m-106 0v-10m26 10v-7m27 7v-10m27 10v-7m26 7v-10" fill="none" stroke="#6c422e" strokeWidth="2.5" strokeLinecap="round" />
      <path d={`M137 134h${106 * proportion}`} fill="none" stroke="#d5844b" strokeWidth="4" strokeLinecap="round" />
      <circle cx={137 + 106 * proportion} cy="134" r="7" fill="#ffab71" stroke="#492839" strokeWidth="2.4" />
      <path d="M137 101h30m12 0h16" stroke="#deb877" strokeWidth="3.2" strokeLinecap="round" />
    </>
  );
}

export function SizeActivity({
  slider, unit, input, onInput, onSubmit, disabled, reaction, eventId, feedback,
}: SizeActivityProps) {
  const rangeId = useId();
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ pointerId: number; offsetY: number } | null>(null);
  const inputNumber = input.trim() ? Number(input) : NaN;
  const value = slider ? snap(Number.isFinite(inputNumber) ? inputNumber : slider.min + (slider.max - slider.min) / 2, slider) : 0;
  const selected = decimalText(value);
  const proportion = slider ? (value - slider.min) / (slider.max - slider.min) : 0.58;
  const kind = measurementKind(unit.trim());
  const isHeight = kind === "height";
  const movable = Boolean(slider && isHeight && !disabled);
  const measuring = Boolean(slider && isHeight);
  const lineY = rulerBottom - (rulerBottom - rulerTop) * (isHeight ? proportion : 0.61);
  const headY = lineY + 16;
  const neckTop = headY + 11;
  const neckLength = 196 - neckTop;
  const tickValues = slider ? Array.from({ length: 5 }, (_, index) =>
    slider.min + (slider.max - slider.min) * index / 4,
  ) : [];

  function pointerY(clientY: number) {
    const bounds = svg.current?.getBoundingClientRect();
    return bounds?.height ? (clientY - bounds.top) / bounds.height * drawingHeight : lineY;
  }

  function startDrag(event: PointerEvent<SVGGElement>) {
    if (!movable || !event.isPrimary || event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, offsetY: pointerY(event.clientY) - lineY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveHead(event: PointerEvent<SVGGElement>) {
    const active = drag.current;
    if (!slider || !movable || !active || active.pointerId !== event.pointerId) return;
    const position = (rulerBottom - pointerY(event.clientY) + active.offsetY) / (rulerBottom - rulerTop);
    const amount = snap(slider.min + position * (slider.max - slider.min), slider);
    const next = decimalText(amount);
    if (next !== selected) onInput(next);
  }

  function endDrag(event: PointerEvent<SVGGElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  }

  return (
    <div
      className={styles.activity}
      data-activity="size"
      data-measurement={kind}
      data-reaction={reaction}
      aria-busy={reaction === "waiting" || undefined}
    >
      <svg
        className={styles.scene}
        ref={svg}
        viewBox={`0 0 380 ${drawingHeight}`}
        aria-hidden="true"
        focusable="false"
      >
        <ellipse cx="190" cy="199" rx="150" ry="12" fill="#efcf86" opacity=".46" />
        <path d="M51 189h285" fill="none" stroke="#e4c16b" strokeWidth="2" strokeLinecap="round" />
        {isHeight ? <>
        <path d="M61 165q0-7 7-7h49q7 0 7 7v30H61Z" fill="#ff9b72" stroke="#492839" strokeWidth="3" strokeLinejoin="round" />
        <path d="M72 165h17" fill="none" stroke="#ffe6bc" strokeWidth="2.8" strokeLinecap="round" />
        {measuring && (
          <>
            <rect x="285" y="35" width="57" height="125" rx="11" fill="#ffcb58" stroke="#492839" strokeWidth="3.2" />
            <path d="M334 47v99" fill="none" stroke="#ffedab" strokeWidth="4" strokeLinecap="round" />
            {Array.from({ length: 17 }, (_, index) => {
              const y = rulerTop + (rulerBottom - rulerTop) * index / 16;
              return <path key={index} d={`M287 ${y}h${index % 4 === 0 ? 14 : 7}`} fill="none" stroke="#6c422d" strokeWidth={index % 4 === 0 ? 2.3 : 1.5} />;
            })}
            {tickValues.map((number, index) => (
              <text className={styles.tick} key={index} x="308" y={rulerBottom - (rulerBottom - rulerTop) * index / 4 + 4}>
                {tickLabel(number)}
              </text>
            ))}
            <path d={`M65 ${lineY}H284`} stroke="#a2592f" strokeWidth="2" strokeDasharray="5 5" fill="none" />
            {movable && (
              <path d={`M55 ${lineY - 11}v22m-5-5 5 5 5-5m-10-12 5-5 5 5`} fill="none" stroke="#a2592f" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            )}
            <circle cx="285" cy={lineY} r="3.4" fill="#a2592f" />
          </>
        )}
        <path d={`M168 ${neckTop}h36l6 ${neckLength}h-48Z`} fill="#ffd05c" stroke="#492839" strokeWidth="3.1" strokeLinejoin="round" />
        <path d={`M174 ${neckTop + 3}v${Math.max(0, neckLength - 5)}`} stroke="#ffe89d" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="182" cy={neckTop + neckLength * 0.34} rx="6" ry={Math.min(7, neckLength * 0.13)} fill="#c67d3f" />
        <ellipse cx="197" cy={neckTop + neckLength * 0.72} rx="6" ry={Math.min(8, neckLength * 0.14)} fill="#c67d3f" />
        <path d="M140 198c0-18 24-28 47-28s46 10 46 28v7h-93Z" fill="#ffd05c" stroke="#492839" strokeWidth="3.2" />
        <path d="M223 186c4 2 7 5 7 9m-83-4 5-5m46-10 10 4" stroke="#c67d3f" strokeWidth="7" strokeLinecap="round" />
        <ellipse cx="183" cy="197" rx="21" ry="7" fill="#ffe79f" />

        <g
          className={styles.head}
          data-draggable={movable}
          transform={`translate(0 ${headY})`}
          onPointerDown={startDrag}
          onPointerMove={moveHead}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <rect x="131" y="-23" width="115" height="58" rx="13" fill="transparent" />
          <g className={styles.expression} key={eventId}>
            <path d="M166-5c-9-8-24-11-32-5 2 11 10 16 25 13m48-8c9-8 24-11 32-5-2 11-10 16-25 13" fill="#ffbf58" stroke="#492839" strokeWidth="3" strokeLinejoin="round" />
            <path d="m169-6-3-13m34 13 3-13" fill="none" stroke="#492839" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="165.5" cy="-19.5" r="4.5" fill="#ca7945" stroke="#492839" strokeWidth="2.4" />
            <circle cx="203.5" cy="-19.5" r="4.5" fill="#ca7945" stroke="#492839" strokeWidth="2.4" />
            <path d="M153 2c2-14 19-18 33-18 15 0 31 6 33 18 2 16-11 28-32 28S151 18 153 2Z" fill="#ffd25e" stroke="#492839" strokeWidth="3.1" />
            <ellipse cx="186.5" cy="15" rx="27" ry="14.5" fill="#ffeaa4" stroke="#492839" strokeWidth="2.7" />
            <path d="M168 3h.1m36-.2h.1" stroke="#492839" strokeWidth="5.8" strokeLinecap="round" />
            <path d="M176 14h.1m21 0h.1" stroke="#492839" strokeWidth="3" strokeLinecap="round" />
            <path d={reaction === "wrong" ? "M181 24q6-5 12 0" : "M181 21q6 6 12 0"} fill="none" stroke="#492839" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>
        </> : (
          <g className={styles.expression} key={eventId}>
            <MeasurementTool kind={kind} proportion={proportion} />
          </g>
        )}
        {reaction === "correct" && (
          <path className={styles.spark} key={eventId} d="m114 66 4 9 9 4-9 4-4 9-4-9-9-4 9-4Zm133 9 3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" fill="#ffb947" stroke="#aa6338" strokeWidth="1.5" />
        )}
      </svg>
      {slider && (
        <>
          <div className={styles.controls}>
            <label className="sr-only" htmlFor={rangeId}>{unit ? `Estimate in ${unit}` : "Estimate"}</label>
            <input
              className={styles.range}
              type="range"
              id={rangeId}
              min={slider.min}
              max={slider.max}
              step={slider.step}
              value={selected}
              aria-valuetext={`${selected} ${unit}`.trim()}
              disabled={disabled}
              onChange={(event) => onInput(decimalText(event.currentTarget.valueAsNumber))}
            />
            <output className={styles.value} htmlFor={rangeId}>{selected} {unit}</output>
            <button className={styles.check} type="button" onClick={() => onSubmit(selected)} disabled={disabled}>
              {reaction === "waiting" ? "Checking…" : "Check"}
            </button>
          </div>
          {!disabled && <p className={styles.tip}>
            {isHeight ? "Drag the giraffe’s head or move the slider." : "Move the slider to choose your estimate."}
          </p>}
        </>
      )}
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
    </div>
  );
}
