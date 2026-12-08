import styles from "./Continuous.module.css";

const fills = ["#fd8ca7", "#ffd35b", "#a995ff", "#58d9ac", "#ff906b", "#76c8ff"];
export function Balloons({ text, length, won }: { text: string; length: number; won: boolean }) {
  const step = length < 6 ? 78 : 69;
  return (
    <svg className={styles.balloons} viewBox="0 0 480 188" aria-hidden="true" data-won={won}>
      <g stroke="#98c6ec" strokeWidth="1.5" fill="#fff">
        <path d="M15 58a12 12 0 0 1 12-14 19 19 0 0 1 36-1 13 13 0 0 1 5 25H23q-10-1-8-10Z" />
        <path d="M390 142q-4-16 15-18a19 19 0 0 1 37 2q20-1 20 13t-18 12h-43q-9 0-11-9Z" />
      </g>
      {Array.from({ length }, (_, i) => (
        <g key={i} transform={`translate(${240 + (i - (length - 1) / 2) * step} ${i % 2 ? 59 : 82})`}>
          <g
            className={styles.balloon}
            style={{ animationDelay: `-${i * 0.63}s` }}
            stroke="#302044"
            strokeWidth="3.6"
            strokeLinejoin="round"
            fill={fills[i]}
          >
            <path d="M0 44C-7 58 19 74 0 86" strokeWidth="2" fill="none" />
            <path d="M0 33 7 46H-7Z" />
            <path d="M0 38C-31 38-55-41 0-41S31 38 0 38Z" />
            <path d="M-21-13Q-19-24-9-28" stroke="#ffffffce" strokeWidth="6" fill="none" strokeLinecap="round" />
            <text key={text[i] ?? "-"} x="0" y="10" textAnchor="middle" stroke="none" fill="#2a183f">
              {text[i]?.toUpperCase() ?? "?"}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}
