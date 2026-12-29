// Tranh minh hoạ làng gốm ven sông Hồng (SVG vẽ tay, không dùng ảnh ngoài). Khung 1440 x 860.
// Đồi vẽ dài hơn khung hai bên để màn hình rộng không bị hở.

function House({ x, y, s = 1, roof = '#C4552F', dark = '#A54321' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="80" cy="104" rx="92" ry="7" fill="#1B4D43" opacity=".14" />
      <rect x="12" y="50" width="136" height="54" fill="#FBF3E2" />
      <rect x="12" y="96" width="136" height="8" fill="#D9C7A8" />
      {[24, 62, 100].map((dx) => (
        <g key={dx}>
          <rect x={dx} y="62" width="34" height="36" fill="#7A4A2C" />
          <path d={`M${dx + 11.3} 62v36M${dx + 22.6} 62v36`} stroke="#5E361E" strokeWidth="1.6" />
        </g>
      ))}
      <path d="M-8 56C6 50 16 34 24 14h112c8 20 18 36 32 42z" fill={roof} />
      <path d="M36 16 24 54M56 16l-6 38M80 16v38M104 16l6 38M124 16l12 38" stroke={dark} strokeWidth="2" opacity=".55" />
      <path d="M12 38h136" stroke={dark} strokeWidth="1.6" opacity=".4" />
      <path d="M14 8c4 6 8 7 14 7h104c6 0 10-1 14-7-1 9-5 13-12 13H26c-7 0-11-4-12-13z" fill={dark} />
    </g>
  );
}

/** Lò bầu: các bầu lò nối nhau leo dốc, cuối lò có ống khói. */
function Kiln({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g fill="none" stroke="#FFFFFF" strokeLinecap="round" opacity=".75">
        <path d="M206 -22c-12-16 10-26 0-44s8-26 2-40" strokeWidth="13" />
        <path d="M216 -30c8-14-6-24 4-38" strokeWidth="8" />
      </g>
      <ellipse cx="112" cy="104" rx="128" ry="8" fill="#1B4D43" opacity=".14" />
      <path d="M194 100V-14h24V100z" fill="#A54321" />
      <rect x="190" y="-20" width="32" height="9" rx="2" fill="#8A3517" />
      {[[0, 100, 40], [52, 100, 48], [112, 100, 56]].map(([dx, base, r]) => (
        <g key={dx}>
          <path d={`M${dx} ${base}v-${r * 0.45}a${r * 0.82} ${r * 0.82} 0 0 1 ${r * 1.64} 0v${r * 0.45}z`} fill="#C4552F" stroke="#A54321" strokeWidth="2.5" />
          <path d={`M${dx + r * 0.52} ${base}v-${r * 0.3}a${r * 0.3} ${r * 0.3} 0 0 1 ${r * 0.6} 0v${r * 0.3}z`} fill="#5E2411" />
          <path d={`M${dx + r * 0.62} ${base}v-${r * 0.2}a${r * 0.2} ${r * 0.2} 0 0 1 ${r * 0.4} 0v${r * 0.2}z`} fill="#F7B044" />
        </g>
      ))}
    </g>
  );
}

function Bamboo({ x, y, s = 1, flip = false }) {
  const stalks = [['M20 160C18 100 10 50-14 6', -14, 6], ['M34 160C36 90 34 40 30-14', 30, -14], ['M48 160C54 100 64 60 88 20', 88, 20], ['M28 160C24 110 24 70 6 40', 6, 40]];
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {stalks.map(([d, tx, ty]) => (
        <g key={d}>
          <path d={d} fill="none" stroke="#3F8A63" strokeWidth="5" strokeLinecap="round" />
          <g fill="#4FA377">
            {[[-34, 14, 20], [-26, 34, -8], [30, 12, -24], [28, 36, 10], [0, -8, 80], [-30, 58, 12], [26, 62, -14]].map(([dx, dy, r]) => (
              <ellipse key={`${dx}${dy}`} cx={tx + dx * 0.7} cy={ty + dy} rx="19" ry="5.5" transform={`rotate(${r} ${tx + dx * 0.7} ${ty + dy})`} />
            ))}
          </g>
        </g>
      ))}
    </g>
  );
}

/** Cổng làng ở đầu đường. */
function Gate({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="80" cy="170" rx="104" ry="8" fill="#1B4D43" opacity=".16" />
      <path d="M8 170V64h144v106h-34v-48a38 38 0 0 0-76 0v48z" fill="#F3E3C3" />
      <path d="M42 170v-48a38 38 0 0 1 76 0v48" fill="none" stroke="#D3B98B" strokeWidth="5" />
      <rect x="40" y="70" width="80" height="17" rx="3" fill="#1D5BBF" />
      <text x="80" y="83" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">BÁT TRÀNG</text>
      <path d="M-14 66C2 60 8 48 12 38h136c4 10 10 22 26 28z" fill="#C4552F" />
      <path d="M30 38 22 64M54 38l-4 26M80 38v26M106 38l4 26M130 38l8 26" stroke="#A54321" strokeWidth="2" opacity=".55" />
      <rect x="44" y="20" width="72" height="19" fill="#F3E3C3" />
      <path d="M24 24c10-3 16-10 20-20h72c4 10 10 17 20 20z" fill="#C4552F" />
    </g>
  );
}

const Boat = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 20c26 9 72 9 98 0-8 14-20 18-49 18S8 34 0 20z" fill="#7A4A2C" />
    <path d="M28 21c2-15 40-15 42 0" fill="#E2C48F" stroke="#B9935A" strokeWidth="1.6" />
  </g>
);

export default function VillageScene() {
  return (
    <svg aria-hidden viewBox="0 0 1440 860" className="absolute inset-0 h-full w-full overflow-visible">
      <circle cx="1210" cy="150" r="58" fill="#F9D58A" />
      <g fill="#FFFFFF" opacity=".85">
        <path d="M150 190c0-20 28-26 38-10 10-20 46-14 46 8 22-4 32 20 12 26H156c-22 0-26-20-6-24z" />
        <path d="M1300 262c0-14 20-18 27-7 8-14 33-10 33 6 16-3 23 14 9 18h-65c-16 0-18-14-4-17z" />
      </g>
      <path d="M-700 372C-400 300-160 336 60 344S420 286 640 318s360 40 560 0 620-10 940 30V860H-700z" fill="#D3E8DF" />
      <path d="M-700 384C-300 356 40 372 360 360s520 14 760 6 640-6 1020 10v60H-700z" fill="#BFDDEC" />
      <g stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity=".8"><path d="M250 388h54M560 380h40M930 392h60M1330 386h46" /></g>
      <Boat x={560} y={352} s={0.8} /><Boat x={900} y={350} s={0.6} />
      <path d="M-700 430C-300 392-40 396 200 404s420 12 640-4 420-2 640 8 400 0 660-10V860H-700z" fill="#B4D9CB" />
      <Bamboo x={20} y={284} s={0.9} /><Bamboo x={1480} y={290} s={0.9} flip />
      <path d="M-700 540C-300 500-60 486 180 498s400 34 640 18 420-34 640-14 380 10 680-10V860H-700z" fill="#93C8B5" />
      <path d="M178 812C300 800 430 716 640 700S1010 706 1050 640 830 566 700 560 330 540 400 470C420 446 440 440 452 420" fill="none" stroke="#FBF1DC" strokeWidth="38" strokeLinecap="round" />
      <path d="M1046 646C1130 600 1060 520 1114 440" fill="none" stroke="#FBF1DC" strokeWidth="24" strokeLinecap="round" />
      <House x={136} y={360} s={0.8} /><House x={392} y={330} s={0.66} roof="#B9502C" /><House x={690} y={330} s={0.66} /><House x={1056} y={346} s={0.74} roof="#B9502C" />
      <Kiln x={1196} y={420} s={0.86} />
      <path d="M-700 720C-420 720-200 690 0 760s200 70 300 110H-700z" fill="#76B5A0" />
      <path d="M2140 690c-300-30-560-20-760 40s-260 110-320 150h1080z" fill="#76B5A0" />
      <Gate x={92} y={640} s={1.06} />
      <Bamboo x={-60} y={640} s={1.2} /><Bamboo x={1452} y={650} s={1.2} flip />
      <House x={1200} y={708} s={0.94} />
    </svg>
  );
}
