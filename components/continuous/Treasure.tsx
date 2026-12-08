import styles from "./Treasure.module.css";

type Mood = "waiting" | "curious" | "oops" | "open";

function Spark({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path
        className={styles.twinkle}
        d="M0-13Q2-2 10 0 2 2 0 13-2 2-10 0-2-2 0-13Z"
        strokeWidth="2.2"
        fill="#ffde63"
      />
    </g>
  );
}

export function Treasure({ mood = "waiting" }: { mood?: Mood }) {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 480 188"
      aria-hidden="true"
      data-mood={mood}
      fill="none"
      stroke="#2b1942"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="229" cy="167" rx="191" ry="12" fill="#6d459b" fillOpacity=".16" stroke="none" />
      <Spark x={49} y={76} size={1.1} />
      <Spark x={68} y={58} size={0.48} />
      <Spark x={434} y={71} size={0.7} />
      <Spark x={418} y={50} size={1.1} />
      <g className={styles.tail}>
        <path fill="#a5a2c6" d="M158 145C112 172 84 118 47 111 18 106 20 143 56 160Q101 180 158 157Z" />
        <path
          fill="#504667"
          d="M57 115Q45 134 56 160Q21 144 30 118Q36 104 57 115ZM84 130Q76 148 86 168L106 168Q94 156 101 141Z"
        />
        <path stroke="#dddff6" d="M65 126 75 132" />
      </g>
      <path fill="#928eb9" d="M124 157Q115 107 170 103 223 99 221 158Z" />
      <ellipse cx="170" cy="146" rx="29" ry="19" fill="#fff5df" />
      <g className={styles.head}>
        <path d="M191 110q27 16 52 3l-11 16 14 7q-35 9-59-12" fill="#17b69e" />
        <path fill="#38dbb9" d="M122 104C115 124 140 135 173 130S218 115 211 102Z" />
        <path
          fill="#acaacc"
          d="M95 72C83 45 91 17 106 19Q124 20 139 36 167 23 199 36Q226 10 237 21C249 33 245 66 237 76"
        />
        <path d="M104 61Q97 36 105 33T130 48M213 46Q230 27 234 35T231 62" fill="#ffaba9" strokeWidth="3" />
        <path
          fill="#b6b6d9"
          d="M103 55Q123 32 153 32L148 21Q159 21 170 30L174 17Q185 19 188 32 221 35 234 62L245 59 240 74 251 80 239 89 245 96Q214 123 169 120 109 121 88 99L95 91 81 83 92 75 85 62Z"
        />
        <path fill="#fff9e9" stroke="none" d="M91 97Q119 59 169 80 210 58 239 95Q221 117 170 118 120 119 91 97Z" />
        <path
          fill="#51466e"
          strokeWidth="2.4"
          d="M97 79Q121 36 163 71C172 77 174 76 181 69Q214 38 239 80Q203 119 171 89 135 120 97 79Z"
        />
        {[137, 202].map((x) => (
          <g key={x}>
            <g className={styles.eyes}>
              <ellipse cx={x} cy="75" rx="21" ry="23" fill="white" />
              <g className={styles.look}>
                <ellipse cx={x + 5} cy="78" rx="12.5" ry="16" fill="#2c1a44" stroke="none" />
                <circle cx={x + 2} cy="71" r="5.4" fill="white" stroke="none" />
                <circle cx={x + 11} cy="82" r="2.2" fill="white" stroke="none" />
              </g>
            </g>
            <path className={styles.happy} d={`M${x - 12} 80q11-23 24 0`} stroke="white" strokeWidth="6" />
          </g>
        ))}
        <path fill="#352243" d="M162 90Q170 86 178 90Q183 93 170 99Q158 94 162 90Z" strokeWidth="2.6" />
        <path d="M160 102Q169 111 180 102" strokeWidth="3" className={styles.smile} />
        <path d="M161 106Q170 98 179 106" strokeWidth="3" className={styles.frown} />
        <ellipse cx="120" cy="99" rx="9" ry="4" fill="#ff929a" stroke="none" />
        <ellipse cx="217" cy="98" rx="9" ry="4" fill="#ff929a" stroke="none" />
      </g>
      {[128, 207].map((x) => (
        <g key={x}>
          <path d={`M${x - 20} 163q-1-18 19-18t19 18q-6 9-38 0Z`} fill="#736d99" />
          <path d={`M${x - 7} 159v6m11-6v6`} strokeWidth="2.5" />
        </g>
      ))}
      <g className={styles.chest}>
        <rect x="258" y="96" width="139" height="69" rx="9" fill="#bc5b3c" />
        <path d="M267 119h123v25H267Z" fill="#eb884d" />
        <path d="M262 124h133m-131 21h130" strokeWidth="2.5" />
        <g className={styles.lid}>
          <path d="M255 102V91Q256 58 289 58H366Q402 58 402 94V102Z" fill="#ed8250" />
          <path d="M257 87h144" strokeWidth="2.6" />
          <path d="M260 91Q261 61 287 59h12q-21 8-21 32Zm116 0q0-22-18-32h11q29 4 30 32Z" fill="#ffcb51" />
          <rect x="251" y="91" width="154" height="16" rx="5" fill="#ffd44c" />
          <path d="M263 96h110m10 0h9" stroke="#fff5b8" strokeWidth="3" />
        </g>
        <g className={styles.bounty}>
          <path d="M262 107Q279 79 304 91 338 67 351 87 378 79 393 107" fill="#ffe27b" />
          {[283, 304, 350, 375].map((x, i) => (
            <circle key={x} cx={x} cy={97 - (i % 2) * 6} r="10" fill="#ffbe39" />
          ))}
        </g>
        <rect x="256" y="105" width="143" height="11" rx="3" fill="#ffb236" />
        {[269, 386].map((x) => (
          <g key={x}>
            <rect x={x - 8} y="115" width="16" height="49" rx="3" fill="#ffcb52" />
            <circle cx={x} cy="125" r="2.6" fill="#472744" stroke="none" />
            <circle cx={x} cy="153" r="2.6" fill="#472744" stroke="none" />
          </g>
        ))}
        <g className={styles.clasp}>
          <path d="M314 110V96a14 14 0 0 1 28 0v14" strokeWidth="12" />
          <path d="M314 110V96a14 14 0 0 1 28 0v14" stroke="#fff4bd" strokeWidth="5" />
          <rect x="304" y="104" width="48" height="39" rx="9" fill="#ffdb57" />
          <path fill="#322047" stroke="none" d="M323 124a7 7 0 1 1 10 0l2 10h-14Z" />
        </g>
      </g>
      <g className={styles.gem}>
        <path d="M304 42l10-13h28l11 13-25 25Z" fill="#36dcc0" />
        <path d="M304 42h49m-25 25-9-25 9-13 9 13-9 25" strokeWidth="2.2" />
        <path d="M317 33h6" stroke="white" />
      </g>
      <g className={styles.ping} strokeWidth="5">
        <path d="M304 40l-12-13m34 5V15m20 24 11-14" />
      </g>
      <g className={styles.prize}>
        <Spark x={266} y={26} size={0.88} />
        <Spark x={389} y={23} size={1.02} />
      </g>
    </svg>
  );
}
