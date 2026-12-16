import { cn } from '@/lib/utils';

export function ReignsSceneBackdrop({
  scenarioId,
  className,
}: {
  scenarioId: string;
  className?: string;
}) {
  switch (scenarioId) {
    case 'sc-02-colorimetry':
      return (
        <svg
          data-testid={`reigns-scene-${scenarioId}`}
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className={cn('h-full w-full block', className)}
        >
          <defs>
            <linearGradient id="cafe-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#121726" />
              <stop offset="48%" stopColor="#3D2224" />
              <stop offset="82%" stopColor="#A94833" />
              <stop offset="100%" stopColor="#E68A3E" />
            </linearGradient>
            <radialGradient id="cafe-sun-glow" cx="50%" cy="68%" r="48%">
              <stop offset="0%" stopColor="#FFB84D" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#FF5A4E" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#121726" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="cafe-lamp-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF2CC" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#F5A623" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1200" height="720" fill="url(#cafe-sky)" />
          <rect width="1200" height="720" fill="url(#cafe-sun-glow)" />

          {/* Twilight stars */}
          {[
            [95, 78, 2.2],
            [210, 118, 1.8],
            [340, 62, 2.4],
            [860, 84, 2.1],
            [980, 128, 1.7],
            [1105, 72, 2.3],
            [140, 185, 1.5],
            [1040, 195, 1.8],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#FFF4D6" fillOpacity="0.85" />
          ))}

          {/* Distant city skyline */}
          <path
            d="M0 445 L85 445 L85 370 L170 370 L170 420 L250 420 L250 340 L335 340 L335 450 L875 450 L875 355 L960 355 L960 415 L1050 415 L1050 365 L1135 365 L1135 430 L1200 430 L1200 720 L0 720 Z"
            fill="#1D161E"
          />

          {/* Left cafe facade & glowing warm storefront */}
          <rect x="28" y="395" width="320" height="275" rx="6" fill="#2A1C19" />
          <rect x="48" y="438" width="128" height="148" rx="6" fill="#F5A623" fillOpacity="0.82" />
          <rect x="192" y="438" width="136" height="148" rx="6" fill="#FFB84D" fillOpacity="0.72" />
          {/* Cafe awning */}
          <path d="M22 428 L354 428 L342 456 L34 456 Z" fill="#C94136" />
          {[56, 108, 160, 212, 264, 316].map((x) => (
            <rect key={x} x={x} y="428" width="22" height="28" fill="#FFF1D0" fillOpacity="0.24" />
          ))}
          {/* Coral cafe sign */}
          <rect x="78" y="382" width="210" height="32" rx="16" fill="#FF5A4E" />
          <rect x="94" y="393" width="178" height="10" rx="5" fill="#FFF4D6" fillOpacity="0.88" />

          {/* Right specialty roastery facade */}
          <rect x="854" y="405" width="318" height="265" rx="6" fill="#271A18" />
          <rect x="878" y="446" width="128" height="142" rx="6" fill="#F5A623" fillOpacity="0.78" />
          <rect x="1024" y="446" width="124" height="142" rx="6" fill="#FF8C42" fillOpacity="0.72" />
          <path d="M846 436 L1178 436 L1166 462 L858 462 Z" fill="#23484F" />

          {/* Draped warm Edison string lights across both sides */}
          <path
            d="M0 245 Q 190 325 385 258"
            fill="none"
            stroke="#3B2B23"
            strokeWidth="3"
          />
          <path
            d="M815 258 Q 1010 325 1200 245"
            fill="none"
            stroke="#3B2B23"
            strokeWidth="3"
          />
          {[
            [68, 268],
            [142, 290],
            [218, 296],
            [295, 286],
            [360, 268],
            [845, 268],
            [915, 288],
            [990, 296],
            [1066, 288],
            [1136, 268],
          ].map(([bx, by], idx) => (
            <g key={idx}>
              <circle cx={bx} cy={by + 12} r="28" fill="url(#cafe-lamp-glow)" />
              <circle cx={bx} cy={by + 10} r="6" fill="#FFF7DE" />
            </g>
          ))}

          {/* Street reflections */}
          <rect x="0" y="612" width="1200" height="108" fill="#171217" />
          <ellipse cx="185" cy="656" rx="150" ry="20" fill="#F5A623" fillOpacity="0.22" />
          <ellipse cx="1015" cy="656" rx="150" ry="20" fill="#FF5A4E" fillOpacity="0.22" />
        </svg>
      );

    case 'sc-03-vision-norms':
      return (
        <svg
          data-testid={`reigns-scene-${scenarioId}`}
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className={cn('h-full w-full block', className)}
        >
          <defs>
            <linearGradient id="road-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#060D17" />
              <stop offset="52%" stopColor="#0D2238" />
              <stop offset="100%" stopColor="#163D55" />
            </linearGradient>
            <radialGradient id="road-moon-glow" cx="82%" cy="22%" r="28%">
              <stop offset="0%" stopColor="#D6F5FF" stopOpacity="0.55" />
              <stop offset="45%" stopColor="#22D3EE" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#060D17" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="pole-beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0" />
            </linearGradient>
          </defs>

          <rect width="1200" height="720" fill="url(#road-sky)" />
          <rect width="1200" height="720" fill="url(#road-moon-glow)" />

          {/* Night stars */}
          {[
            [72, 66, 2],
            [164, 110, 1.8],
            [290, 56, 2.2],
            [420, 96, 1.5],
            [760, 74, 2.1],
            [890, 58, 1.8],
            [1095, 118, 2.2],
            [128, 210, 1.5],
            [1045, 224, 1.7],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#E6F9FF" fillOpacity="0.82" />
          ))}

          {/* Glowing crescent moon */}
          <circle cx="980" cy="152" r="52" fill="#E6F9FF" />
          <circle cx="1000" cy="140" r="46" fill="#0B1E32" />

          {/* Distant dark hills */}
          <path
            d="M0 445 Q 190 365 410 432 T 840 422 T 1200 398 L1200 720 L0 720 Z"
            fill="#0A1929"
          />

          {/* Sweeping M-12 highway deck */}
          <polygon points="0,720 435,442 765,442 1200,720" fill="#101824" />
          <polygon points="155,720 485,442 715,442 1045,720" fill="#172233" />

          {/* Highway light streaks (cyan headlights & coral tail lights) */}
          <path d="M180 720 L515 446" stroke="#22D3EE" strokeWidth="6" strokeOpacity="0.72" />
          <path d="M250 720 L535 446" stroke="#E0FAFF" strokeWidth="2.5" strokeOpacity="0.85" />
          <path d="M1020 720 L685 446" stroke="#FF5A4E" strokeWidth="6" strokeOpacity="0.78" />
          <path d="M950 720 L665 446" stroke="#F5A623" strokeWidth="2.5" strokeOpacity="0.85" />

          {/* Left highway lighting poles & cutoff cones */}
          {[
            { x: 118, topY: 205, armX: 214, h: 495 },
            { x: 268, topY: 288, armX: 332, h: 325 },
            { x: 368, topY: 348, armX: 410, h: 215 },
          ].map((p, idx) => (
            <g key={`l-${idx}`}>
              <polygon
                points={`${p.armX},${p.topY + 6} ${p.armX - 105},${p.topY + p.h * 0.72} ${p.armX + 125},${p.topY + p.h * 0.72}`}
                fill="url(#pole-beam)"
              />
              <path
                d={`M${p.x} ${p.topY + p.h} V${p.topY + 24} Q${p.x} ${p.topY} ${p.x + 24} ${p.topY} H${p.armX}`}
                fill="none"
                stroke="#64829E"
                strokeWidth={idx === 0 ? 6 : 4}
                strokeLinecap="round"
              />
              <rect x={p.armX - 18} y={p.topY - 4} width="26" height="9" rx="4" fill="#22D3EE" />
            </g>
          ))}

          {/* Right highway lighting poles & amber cutoff cones */}
          {[
            { x: 1082, topY: 205, armX: 986, h: 495 },
            { x: 932, topY: 288, armX: 868, h: 325 },
            { x: 832, topY: 348, armX: 790, h: 215 },
          ].map((p, idx) => (
            <g key={`r-${idx}`}>
              <polygon
                points={`${p.armX},${p.topY + 6} ${p.armX - 125},${p.topY + p.h * 0.72} ${p.armX + 105},${p.topY + p.h * 0.72}`}
                fill="url(#pole-beam)"
              />
              <path
                d={`M${p.x} ${p.topY + p.h} V${p.topY + 24} Q${p.x} ${p.topY} ${p.x - 24} ${p.topY} H${p.armX}`}
                fill="none"
                stroke="#64829E"
                strokeWidth={idx === 0 ? 6 : 4}
                strokeLinecap="round"
              />
              <rect x={p.armX - 8} y={p.topY - 4} width="26" height="9" rx="4" fill="#F5A623" />
            </g>
          ))}
        </svg>
      );

    case 'sc-04-formulas':
      return (
        <svg
          data-testid={`reigns-scene-${scenarioId}`}
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className={cn('h-full w-full block', className)}
        >
          <defs>
            <linearGradient id="hall-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1A2B3E" />
              <stop offset="55%" stopColor="#243B53" />
              <stop offset="100%" stopColor="#334E68" />
            </linearGradient>
            <linearGradient id="hall-cone-warm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.44" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="hall-cone-cool" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <rect width="1200" height="720" fill="url(#hall-wall)" />

          {/* Architectural steel roof trusses */}
          <path
            d="M0 115 H1200 M0 165 H1200 M60 115 L140 165 L220 115 L300 165 L380 115 L460 165 L540 115 L620 165 L700 115 L780 165 L860 115 L940 165 L1020 115 L1100 165 L1180 115"
            fill="none"
            stroke="#486581"
            strokeWidth="4"
          />

          {/* Subtle technical blueprint grid & polar KSS chart on back wall */}
          <rect x="420" y="240" width="360" height="220" rx="10" fill="#102A43" stroke="#627D98" strokeWidth="2" />
          <circle cx="600" cy="310" r="82" fill="none" stroke="#38BDF8" strokeOpacity="0.28" strokeDasharray="5 5" />
          <circle cx="600" cy="310" r="52" fill="none" stroke="#38BDF8" strokeOpacity="0.35" />
          <path
            d="M600 310 C 545 322, 540 398, 600 412 C 660 398, 655 322, 600 310 Z"
            fill="#F59E0B"
            fillOpacity="0.24"
            stroke="#F59E0B"
            strokeWidth="2.5"
          />
          <circle cx="600" cy="310" r="5" fill="#FDE68A" />

          {/* High-bay suspended LED luminaires & photometric cones */}
          {[
            { x: 220, y: 175, grad: 'url(#hall-cone-cool)', accent: '#38BDF8' },
            { x: 600, y: 175, grad: 'url(#hall-cone-warm)', accent: '#F59E0B' },
            { x: 980, y: 175, grad: 'url(#hall-cone-cool)', accent: '#38BDF8' },
          ].map((lamp, idx) => (
            <g key={idx}>
              <line x1={lamp.x} y1="115" x2={lamp.x} y2={lamp.y} stroke="#829AB1" strokeWidth="3" />
              <polygon
                points={`${lamp.x - 28},${lamp.y + 14} ${lamp.x - 190},595 ${lamp.x + 190},595 ${lamp.x + 28},${lamp.y + 14}`}
                fill={lamp.grad}
              />
              <rect x={lamp.x - 42} y={lamp.y} width="84" height="16" rx="5" fill="#102A43" stroke="#9FB3C8" strokeWidth="2" />
              <rect x={lamp.x - 28} y={lamp.y + 13} width="56" height="5" rx="2" fill={lamp.accent} />
            </g>
          ))}

          {/* Optoelectronics precision assembly benches */}
          <rect x="0" y="590" width="1200" height="130" fill="#102A43" />
          {[110, 480, 860].map((bx, i) => (
            <g key={i}>
              <rect x={bx} y="530" width="230" height="18" rx="4" fill="#627D98" />
              <rect x={bx + 18} y="548" width="14" height="72" fill="#334E68" />
              <rect x={bx + 198} y="548" width="14" height="72" fill="#334E68" />
              <rect x={bx + 42} y="508" width="56" height="22" rx="4" fill="#1E3A5F" stroke="#38BDF8" strokeWidth="1.5" />
              <circle cx={bx + 150} cy="518" r="10" fill="#F59E0B" fillOpacity="0.85" />
            </g>
          ))}
        </svg>
      );

    case 'sc-05-vision-models':
      return (
        <svg
          data-testid={`reigns-scene-${scenarioId}`}
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className={cn('h-full w-full block', className)}
        >
          <defs>
            <linearGradient id="sim-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0B192C" />
              <stop offset="56%" stopColor="#163252" />
              <stop offset="100%" stopColor="#264E70" />
            </linearGradient>
            <radialGradient id="sim-hud-glow" cx="50%" cy="46%" r="36%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.30" />
              <stop offset="60%" stopColor="#16A34A" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#0B192C" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1200" height="720" fill="url(#sim-sky)" />
          <rect width="1200" height="720" fill="url(#sim-hud-glow)" />

          {/* Night horizon & runway approach lights */}
          <rect x="0" y="388" width="1200" height="332" fill="#102136" />
          <polygon points="560,388 640,388 940,680 260,680" fill="#1A2F4A" />
          <line x1="600" y1="395" x2="600" y2="660" stroke="#F8FAFC" strokeWidth="4" strokeDasharray="16 14" strokeOpacity="0.7" />
          {[
            [525, 420, 4],
            [675, 420, 4],
            [475, 468, 5],
            [725, 468, 5],
            [415, 526, 6],
            [785, 526, 6],
            [345, 596, 7],
            [855, 596, 7],
          ].map(([cx, cy, r], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r={r * 2.4} fill="#F59E0B" fillOpacity="0.22" />
              <circle cx={cx} cy={cy} r={r} fill="#FDE68A" />
            </g>
          ))}

          {/* Collimated HUD optical glass & symbology */}
          <rect
            x="380"
            y="140"
            width="440"
            height="270"
            rx="16"
            fill="#38BDF8"
            fillOpacity="0.06"
            stroke="#38BDF8"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <line x1="435" y1="275" x2="565" y2="275" stroke="#4ADE80" strokeWidth="2.5" />
          <line x1="635" y1="275" x2="765" y2="275" stroke="#4ADE80" strokeWidth="2.5" />
          <circle cx="600" cy="275" r="24" fill="none" stroke="#4ADE80" strokeWidth="2.5" />
          <path d="M540 225 H570 M630 225 H660 M540 325 H570 M630 325 H660" stroke="#38BDF8" strokeWidth="2" />
          <path d="M430 185 V365 M770 185 V365" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="2" strokeDasharray="6 8" />

          {/* Simulator cockpit frame pillars & glareshield */}
          <path d="M0 0 H155 L265 440 H0 Z" fill="#172434" />
          <path d="M1200 0 H1045 L935 440 H1200 Z" fill="#172434" />
          <path d="M0 540 L220 490 H980 L1200 540 V720 H0 Z" fill="#1D2B3D" />
          {/* Instrument display screens */}
          <rect x="260" y="545" width="185" height="125" rx="10" fill="#0E2034" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="2" />
          <rect x="505" y="545" width="190" height="125" rx="10" fill="#0E2034" stroke="#F59E0B" strokeOpacity="0.65" strokeWidth="2" />
          <rect x="755" y="545" width="185" height="125" rx="10" fill="#0E2034" stroke="#4ADE80" strokeOpacity="0.55" strokeWidth="2" />
          <path d="M290 618 Q 350 565 415 612" fill="none" stroke="#38BDF8" strokeWidth="3" />
          <circle cx="600" cy="608" r="34" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
          <line x1="600" y1="608" x2="624" y2="592" stroke="#FDE68A" strokeWidth="2.5" />
          <path d="M785 635 L825 585 L865 620 L910 572" fill="none" stroke="#4ADE80" strokeWidth="3" />
        </svg>
      );

    case 'sc-01-photometry':
    default:
      return (
        <svg
          data-testid={`reigns-scene-${scenarioId}`}
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className={cn('h-full w-full block', className)}
        >
          <defs>
            <linearGradient id="school-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#091628" />
              <stop offset="55%" stopColor="#163559" />
              <stop offset="100%" stopColor="#265A7D" />
            </linearGradient>
            <radialGradient id="school-moon-halo" cx="22%" cy="24%" r="34%">
              <stop offset="0%" stopColor="#FFF7DE" stopOpacity="0.52" />
              <stop offset="48%" stopColor="#38BDF8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#091628" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1200" height="720" fill="url(#school-sky)" />
          <rect width="1200" height="720" fill="url(#school-moon-halo)" />

          {/* Starfield */}
          {[
            [86, 86, 2.2],
            [170, 54, 1.8],
            [360, 92, 2.4],
            [465, 62, 1.7],
            [745, 84, 2.1],
            [865, 58, 2.5],
            [975, 118, 1.9],
            [1092, 76, 2.3],
            [1140, 182, 1.8],
            [105, 224, 1.6],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#FFF7DE" fillOpacity="0.88" />
          ))}

          {/* Big luminous Reigns moon */}
          <circle cx="242" cy="166" r="78" fill="#FFF6DC" fillOpacity="0.18" />
          <circle cx="242" cy="166" r="56" fill="#FFF7E2" />
          <circle cx="226" cy="152" r="10" fill="#E8D8B0" fillOpacity="0.45" />
          <circle cx="258" cy="182" r="14" fill="#E8D8B0" fillOpacity="0.38" />

          {/* Layered alpine ridges (Reigns night mood) */}
          <path
            d="M0 510 L145 365 L295 458 L445 385 L600 470 L765 372 L945 455 L1085 352 L1200 442 L1200 720 L0 720 Z"
            fill="#142C47"
          />
          <path
            d="M0 548 L120 462 L280 512 L420 475 L790 488 L955 445 L1115 510 L1200 472 L1200 720 L0 720 Z"
            fill="#0D1F33"
          />

          {/* Left school wing with glowing warm classroom windows */}
          <rect x="42" y="420" width="290" height="230" rx="4" fill="#13253B" />
          <polygon points="28,422 187,352 346,422" fill="#1A324D" />
          {[0, 1, 2].map((col) =>
            [0, 1].map((row) => (
              <rect
                key={`lw-${col}-${row}`}
                x={72 + col * 84}
                y={454 + row * 72}
                width="54"
                height="44"
                rx="4"
                fill={col === 1 && row === 0 ? '#22D3EE' : '#F5A623'}
                fillOpacity={col === 1 && row === 0 ? 0.78 : 0.88}
              />
            )),
          )}

          {/* Right school physics laboratory & clock spire */}
          <rect x="862" y="410" width="294" height="240" rx="4" fill="#13253B" />
          <polygon points="848,412 1009,338 1170,412" fill="#1A324D" />
          <circle cx="1009" cy="382" r="18" fill="#FFF7DE" />
          <path d="M1009 382 V372 M1009 382 H1017" stroke="#13253B" strokeWidth="2.5" strokeLinecap="round" />
          {[0, 1, 2].map((col) =>
            [0, 1].map((row) => (
              <rect
                key={`rw-${col}-${row}`}
                x={892 + col * 84}
                y={448 + row * 72}
                width="54"
                height="44"
                rx="4"
                fill={col === 0 && row === 1 ? '#FDE68A' : '#F5A623'}
                fillOpacity="0.86"
              />
            )),
          )}

          {/* Stylized foreground pines */}
          {[
            [24, 650, 74],
            [358, 655, 62],
            [834, 655, 66],
            [1172, 650, 76],
          ].map(([tx, ty, h], i) => (
            <polygon
              key={i}
              points={`${tx},${ty - h * 2.2} ${tx - h * 0.65},${ty} ${tx + h * 0.65},${ty}`}
              fill="#091523"
            />
          ))}

          {/* Ground plane */}
          <rect x="0" y="640" width="1200" height="80" fill="#07111D" />
        </svg>
      );
  }
}

export function ReignsCardBack({ className }: { className?: string }) {
  return (
    <div
      data-testid="reigns-card-back"
      className={cn(
        'h-full w-full overflow-hidden rounded-[18px] border-2 border-[#D9B675] bg-[#EFECE4]',
        className,
      )}
    >
      <svg
        viewBox="0 0 260 280"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full block"
        aria-hidden="true"
      >
        <rect width="260" height="280" fill="#EFECE4" />
        {/* Outer architectural frame */}
        <rect
          x="12"
          y="12"
          width="236"
          height="256"
          rx="12"
          fill="none"
          stroke="#B45309"
          strokeOpacity="0.55"
          strokeWidth="2"
        />
        <rect
          x="20"
          y="20"
          width="220"
          height="240"
          rx="8"
          fill="none"
          stroke="#0284C7"
          strokeWidth="1"
          strokeOpacity="0.35"
        />

        {/* Repeating geometric sunburst grid */}
        {[64, 130, 196].map((cx) =>
          [66, 140, 214].map((cy) => (
            <g key={`${cx}-${cy}`} transform={`translate(${cx}, ${cy})`}>
              <polygon
                points="0,-18 6,-6 18,0 6,6 0,18 -6,6 -18,0 -6,-6"
                fill="#F59E0B"
                fillOpacity="0.16"
                stroke="#B45309"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <circle cx="0" cy="0" r="4" fill="#D97706" />
            </g>
          )),
        )}

        {/* Central optical aperture emblem */}
        <circle cx="130" cy="140" r="40" fill="#FFFFFF" stroke="#D97706" strokeWidth="2.2" />
        <circle
          cx="130"
          cy="140"
          r="29"
          fill="none"
          stroke="#0284C7"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
        <polygon points="130,113 151,140 130,167 109,140" fill="#F59E0B" fillOpacity="0.9" />
        <circle cx="130" cy="140" r="7" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

interface CharacterStyleSpec {
  archetype: string;
  paletteId: string;
  bgMain: string;
  bgPattern: string;
  coat: string;
  coatAccent: string;
  skin: string;
  hair: string;
  hat: 'none' | 'hardhat' | 'cap' | 'beret' | 'fedora' | 'peaked' | 'beanie' | 'headlamp' | 'field';
  hatColor?: string;
  glasses: 'none' | 'round' | 'rect' | 'visor' | 'shades' | 'monocle';
  beard: 'none' | 'mustache' | 'full' | 'goatee';
  emblem: 'tie' | 'bulb' | 'bolt' | 'cup' | 'prism' | 'eye' | 'star' | 'wave' | 'road' | 'leaf';
}

const ROLE_STYLES: Record<string, CharacterStyleSpec> = {
  // Scenario 1 — School Photometry
  'Директор школы': {
    archetype: 'director',
    paletteId: 'teal-gold',
    bgMain: '#1E6F78',
    bgPattern: '#15545C',
    coat: '#1A2433',
    coatAccent: '#F5A623',
    skin: '#F3C6A5',
    hair: '#4A3B32',
    hat: 'none',
    glasses: 'round',
    beard: 'mustache',
    emblem: 'tie',
  },
  'Инженер-монтажник': {
    archetype: 'installer',
    paletteId: 'sky-amber',
    bgMain: '#285C84',
    bgPattern: '#1D4463',
    coat: '#D97706',
    coatAccent: '#FDE68A',
    skin: '#ECC09B',
    hair: '#3A2B24',
    hat: 'hardhat',
    hatColor: '#F5A623',
    glasses: 'none',
    beard: 'none',
    emblem: 'bolt',
  },
  'Завхоз': {
    archetype: 'quartermaster',
    paletteId: 'terracotta',
    bgMain: '#B4533C',
    bgPattern: '#8E3E2B',
    coat: '#3B4252',
    coatAccent: '#E8CE97',
    skin: '#EBB791',
    hair: '#5A4A42',
    hat: 'cap',
    hatColor: '#2B3440',
    glasses: 'none',
    beard: 'mustache',
    emblem: 'star',
  },
  'Учитель физики': {
    archetype: 'physicist',
    paletteId: 'emerald-chalk',
    bgMain: '#227D63',
    bgPattern: '#185E4A',
    coat: '#4A3F35',
    coatAccent: '#22D3EE',
    skin: '#F5CCA8',
    hair: '#DCE3EB',
    hat: 'none',
    glasses: 'round',
    beard: 'mustache',
    emblem: 'wave',
  },
  'Энергетик школы': {
    archetype: 'energy-lead',
    paletteId: 'cyan-steel',
    bgMain: '#177E96',
    bgPattern: '#105E70',
    coat: '#1E293B',
    coatAccent: '#22D3EE',
    skin: '#ECC2A1',
    hair: '#222831',
    hat: 'none',
    glasses: 'rect',
    beard: 'goatee',
    emblem: 'bolt',
  },
  'Дизайнер интерьера': {
    archetype: 'interior-designer',
    paletteId: 'coral-cream',
    bgMain: '#D9574B',
    bgPattern: '#B34137',
    coat: '#1C1917',
    coatAccent: '#F5A623',
    skin: '#F7D2B4',
    hair: '#2B1F1B',
    hat: 'beret',
    hatColor: '#F2DFB4',
    glasses: 'rect',
    beard: 'none',
    emblem: 'prism',
  },
  'Поставщик ламп': {
    archetype: 'lamp-vendor',
    paletteId: 'amber-bronze',
    bgMain: '#C98324',
    bgPattern: '#A16516',
    coat: '#1E293B',
    coatAccent: '#FFE082',
    skin: '#EAB996',
    hair: '#3E2A20',
    hat: 'fedora',
    hatColor: '#2C2119',
    glasses: 'shades',
    beard: 'goatee',
    emblem: 'bulb',
  },
  'Представитель родителей': {
    archetype: 'parent-rep',
    paletteId: 'sage-gold',
    bgMain: '#387A6D',
    bgPattern: '#295D53',
    coat: '#C7523F',
    coatAccent: '#F2DFB4',
    skin: '#F5CBB0',
    hair: '#6B3E2E',
    hat: 'none',
    glasses: 'round',
    beard: 'none',
    emblem: 'star',
  },
  'Инспектор приёмки': {
    archetype: 'inspector',
    paletteId: 'navy-gold',
    bgMain: '#1D4168',
    bgPattern: '#142E4B',
    coat: '#16202E',
    coatAccent: '#F5A623',
    skin: '#ECC0A0',
    hair: '#525B66',
    hat: 'peaked',
    hatColor: '#16202E',
    glasses: 'monocle',
    beard: 'mustache',
    emblem: 'star',
  },

  // Scenario 2 — Specialty Coffee Shop
  'Владелец кофейни': {
    archetype: 'cafe-owner',
    paletteId: 'espresso-coral',
    bgMain: '#C9513E',
    bgPattern: '#9F3C2D',
    coat: '#2E1E16',
    coatAccent: '#F5A623',
    skin: '#EBB992',
    hair: '#2A1B14',
    hat: 'none',
    glasses: 'round',
    beard: 'full',
    emblem: 'cup',
  },
  'Шеф-бариста': {
    archetype: 'barista',
    paletteId: 'roast-amber',
    bgMain: '#B97828',
    bgPattern: '#915C1C',
    coat: '#3B281B',
    coatAccent: '#F2DFB4',
    skin: '#F3C7A3',
    hair: '#3A2319',
    hat: 'beanie',
    hatColor: '#1F4F5A',
    glasses: 'none',
    beard: 'full',
    emblem: 'cup',
  },
  'Поставщик светильников': {
    archetype: 'luminaire-vendor',
    paletteId: 'cyan-amber',
    bgMain: '#1C7F9C',
    bgPattern: '#136078',
    coat: '#252F3F',
    coatAccent: '#F5A623',
    skin: '#F0C29E',
    hair: '#4D382B',
    hat: 'fedora',
    hatColor: '#1B2533',
    glasses: 'shades',
    beard: 'none',
    emblem: 'prism',
  },
  'Контент-менеджер': {
    archetype: 'content-creator',
    paletteId: 'turquoise-coral',
    bgMain: '#1F8A7B',
    bgPattern: '#16685C',
    coat: '#FF5A4E',
    coatAccent: '#FFF4D6',
    skin: '#F7D0B5',
    hair: '#1E242E',
    hat: 'none',
    glasses: 'rect',
    beard: 'none',
    emblem: 'bulb',
  },
  'Архитектор': {
    archetype: 'architect',
    paletteId: 'ochre-obsidian',
    bgMain: '#C79238',
    bgPattern: '#9F7125',
    coat: '#181A1F',
    coatAccent: '#22D3EE',
    skin: '#F2C6A6',
    hair: '#32363F',
    hat: 'none',
    glasses: 'round',
    beard: 'goatee',
    emblem: 'prism',
  },
  'Инженер-технолог': {
    archetype: 'technologist',
    paletteId: 'steel-teal',
    bgMain: '#286C7E',
    bgPattern: '#1D505E',
    coat: '#E5ECF4',
    coatAccent: '#2FD08F',
    skin: '#ECC1A0',
    hair: '#423229',
    hat: 'none',
    glasses: 'visor',
    beard: 'none',
    emblem: 'wave',
  },
  'Электрик': {
    archetype: 'electrician',
    paletteId: 'gold-navy',
    bgMain: '#CE7B22',
    bgPattern: '#A35E16',
    coat: '#1E3A5F',
    coatAccent: '#FBBF24',
    skin: '#E8B792',
    hair: '#2D241E',
    hat: 'hardhat',
    hatColor: '#22D3EE',
    glasses: 'none',
    beard: 'mustache',
    emblem: 'bolt',
  },
  'СММ-специалист': {
    archetype: 'smm-lead',
    paletteId: 'coral-gold',
    bgMain: '#E0564A',
    bgPattern: '#B84036',
    coat: '#1F2937',
    coatAccent: '#22D3EE',
    skin: '#F5CCB0',
    hair: '#2C2220',
    hat: 'cap',
    hatColor: '#F5A623',
    glasses: 'shades',
    beard: 'none',
    emblem: 'bulb',
  },
  'Инспектор по ТБ': {
    archetype: 'safety-officer',
    paletteId: 'forest-emerald',
    bgMain: '#1E7A56',
    bgPattern: '#155B3F',
    coat: '#1B2A24',
    coatAccent: '#2FD08F',
    skin: '#ECC09E',
    hair: '#4A4F57',
    hat: 'hardhat',
    hatColor: '#2FD08F',
    glasses: 'rect',
    beard: 'none',
    emblem: 'star',
  },

  // Scenario 3 — Night Highway M-12
  'Главный дорожный инженер': {
    archetype: 'highway-chief',
    paletteId: 'ocean-amber',
    bgMain: '#1A5276',
    bgPattern: '#123B56',
    coat: '#1D2736',
    coatAccent: '#F5A623',
    skin: '#EDBF9C',
    hair: '#5A626E',
    hat: 'hardhat',
    hatColor: '#F8FAFC',
    glasses: 'rect',
    beard: 'mustache',
    emblem: 'road',
  },
  'Специалист по зрению': {
    archetype: 'vision-scientist',
    paletteId: 'cyan-emerald',
    bgMain: '#167F8B',
    bgPattern: '#0F5D66',
    coat: '#E2EAF2',
    coatAccent: '#22D3EE',
    skin: '#F5CEB2',
    hair: '#3A2E2B',
    hat: 'none',
    glasses: 'round',
    beard: 'none',
    emblem: 'eye',
  },
  'Инженер СОИ': {
    archetype: 'display-engineer',
    paletteId: 'deep-cyan',
    bgMain: '#1B6288',
    bgPattern: '#124764',
    coat: '#1A2433',
    coatAccent: '#22D3EE',
    skin: '#ECC19F',
    hair: '#242A33',
    hat: 'none',
    glasses: 'visor',
    beard: 'goatee',
    emblem: 'wave',
  },
  'Проектировщик опор': {
    archetype: 'pole-designer',
    paletteId: 'bronze-slate',
    bgMain: '#9E6831',
    bgPattern: '#7D5023',
    coat: '#223042',
    coatAccent: '#F5A623',
    skin: '#F1C4A1',
    hair: '#43352D',
    hat: 'cap',
    hatColor: '#223042',
    glasses: 'rect',
    beard: 'none',
    emblem: 'road',
  },
  'Оператор АСУДД': {
    archetype: 'traffic-operator',
    paletteId: 'slate-cyan',
    bgMain: '#285F78',
    bgPattern: '#1C4659',
    coat: '#18222F',
    coatAccent: '#2FD08F',
    skin: '#F4C9AA',
    hair: '#26201D',
    hat: 'beanie',
    hatColor: '#243447',
    glasses: 'rect',
    beard: 'none',
    emblem: 'bolt',
  },
  'Дизайнер дорожных знаков': {
    archetype: 'sign-designer',
    paletteId: 'signal-coral',
    bgMain: '#C94B3E',
    bgPattern: '#9E382D',
    coat: '#1E2530',
    coatAccent: '#FBBF24',
    skin: '#F6CDB1',
    hair: '#302522',
    hat: 'beret',
    hatColor: '#1E2530',
    glasses: 'round',
    beard: 'none',
    emblem: 'road',
  },
  'Инженер тоннеля': {
    archetype: 'tunnel-engineer',
    paletteId: 'abyss-amber',
    bgMain: '#1D4D61',
    bgPattern: '#133746',
    coat: '#D97706',
    coatAccent: '#FFF4D6',
    skin: '#E9B994',
    hair: '#352A23',
    hat: 'headlamp',
    hatColor: '#F5A623',
    glasses: 'none',
    beard: 'full',
    emblem: 'bulb',
  },
  'Подрядчик по электронике': {
    archetype: 'electronics-contractor',
    paletteId: 'circuit-emerald',
    bgMain: '#1F7A6A',
    bgPattern: '#165C50',
    coat: '#222A36',
    coatAccent: '#2FD08F',
    skin: '#F0C3A2',
    hair: '#3E2D24',
    hat: 'none',
    glasses: 'visor',
    beard: 'none',
    emblem: 'bolt',
  },
  'Эколог трассы': {
    archetype: 'highway-ecologist',
    paletteId: 'pine-gold',
    bgMain: '#247551',
    bgPattern: '#19573B',
    coat: '#3B4D3E',
    coatAccent: '#F5A623',
    skin: '#F3C7A6',
    hair: '#5A3A28',
    hat: 'field',
    hatColor: '#A67C46',
    glasses: 'none',
    beard: 'none',
    emblem: 'leaf',
  },

  // Scenario 4 — Optoelectronics Hall Formula Expertise
  'Главный светотехник': {
    archetype: 'chief-lighting-eng',
    paletteId: 'cobalt-amber',
    bgMain: '#1E5B88',
    bgPattern: '#144163',
    coat: '#1E293B',
    coatAccent: '#F59E0B',
    skin: '#F1C5A3',
    hair: '#4A5568',
    hat: 'hardhat',
    hatColor: '#F8FAFC',
    glasses: 'round',
    beard: 'mustache',
    emblem: 'bulb',
  },
  'Инженер-расчётчик': {
    archetype: 'calc-engineer',
    paletteId: 'cerulean-chalk',
    bgMain: '#24739E',
    bgPattern: '#195678',
    coat: '#263445',
    coatAccent: '#38BDF8',
    skin: '#F4CCB0',
    hair: '#2D2420',
    hat: 'none',
    glasses: 'rect',
    beard: 'none',
    emblem: 'prism',
  },
  'Технолог сборки': {
    archetype: 'assembly-tech',
    paletteId: 'amber-slate',
    bgMain: '#B97226',
    bgPattern: '#8F5519',
    coat: '#334155',
    coatAccent: '#FBBF24',
    skin: '#ECC09D',
    hair: '#3E2B22',
    hat: 'cap',
    hatColor: '#1E293B',
    glasses: 'visor',
    beard: 'none',
    emblem: 'bolt',
  },
  'Специалист по КСС': {
    archetype: 'kss-specialist',
    paletteId: 'teal-sky',
    bgMain: '#197D7E',
    bgPattern: '#115B5C',
    coat: '#E2E8F0',
    coatAccent: '#0284C7',
    skin: '#F5CEB2',
    hair: '#2B221E',
    hat: 'none',
    glasses: 'round',
    beard: 'goatee',
    emblem: 'wave',
  },
  'Инженер-теплотехник': {
    archetype: 'thermal-engineer',
    paletteId: 'copper-amber',
    bgMain: '#BD5238',
    bgPattern: '#943D28',
    coat: '#27303F',
    coatAccent: '#F59E0B',
    skin: '#EBB995',
    hair: '#4C3629',
    hat: 'hardhat',
    hatColor: '#D97706',
    glasses: 'rect',
    beard: 'full',
    emblem: 'bolt',
  },
  'Конструктор прожекторов': {
    archetype: 'floodlight-designer',
    paletteId: 'steel-gold',
    bgMain: '#36607E',
    bgPattern: '#25455C',
    coat: '#1B2533',
    coatAccent: '#FDE68A',
    skin: '#F2C7A6',
    hair: '#3A3F47',
    hat: 'beret',
    hatColor: '#334155',
    glasses: 'monocle',
    beard: 'mustache',
    emblem: 'bulb',
  },
  'Метролог-фотометрист': {
    archetype: 'photometry-metrologist',
    paletteId: 'jade-white',
    bgMain: '#1F7A5E',
    bgPattern: '#155944',
    coat: '#F1F5F9',
    coatAccent: '#16A34A',
    skin: '#F6CFB3',
    hair: '#52433A',
    hat: 'none',
    glasses: 'round',
    beard: 'none',
    emblem: 'eye',
  },
  'Инженер эксплуатации': {
    archetype: 'maintenance-lead',
    paletteId: 'olive-amber',
    bgMain: '#52734D',
    bgPattern: '#3B5637',
    coat: '#2C3A47',
    coatAccent: '#F59E0B',
    skin: '#E9B994',
    hair: '#352B24',
    hat: 'beanie',
    hatColor: '#334155',
    glasses: 'none',
    beard: 'full',
    emblem: 'star',
  },
  'Инженер АСУО': {
    archetype: 'asuo-engineer',
    paletteId: 'azure-emerald',
    bgMain: '#1C6C96',
    bgPattern: '#134E6E',
    coat: '#1E293B',
    coatAccent: '#4ADE80',
    skin: '#F1C5A4',
    hair: '#222831',
    hat: 'none',
    glasses: 'visor',
    beard: 'none',
    emblem: 'wave',
  },

  // Scenario 5 — Aviation Simulator & Visual System Models
  'Руководитель лаборатории ЗС': {
    archetype: 'vision-lab-head',
    paletteId: 'deep-navy-gold',
    bgMain: '#1A4B73',
    bgPattern: '#113554',
    coat: '#1E293B',
    coatAccent: '#F59E0B',
    skin: '#F3C9A8',
    hair: '#CBD5E1',
    hat: 'none',
    glasses: 'round',
    beard: 'mustache',
    emblem: 'eye',
  },
  'Специалист по ночной визуализации': {
    archetype: 'night-vis-specialist',
    paletteId: 'midnight-cyan',
    bgMain: '#1A5E7A',
    bgPattern: '#114257',
    coat: '#192638',
    coatAccent: '#38BDF8',
    skin: '#F0C2A0',
    hair: '#242A33',
    hat: 'none',
    glasses: 'visor',
    beard: 'none',
    emblem: 'eye',
  },
  'Математик-колорист': {
    archetype: 'color-mathematician',
    paletteId: 'amber-teal',
    bgMain: '#C78028',
    bgPattern: '#9B601B',
    coat: '#1E293B',
    coatAccent: '#38BDF8',
    skin: '#F5CEB0',
    hair: '#3D2B22',
    hat: 'none',
    glasses: 'rect',
    beard: 'goatee',
    emblem: 'prism',
  },
  'Разработчик ММПЦЗ': {
    archetype: 'mmpcz-developer',
    paletteId: 'emerald-cyan',
    bgMain: '#1B7B6B',
    bgPattern: '#135B4F',
    coat: '#263445',
    coatAccent: '#22D3EE',
    skin: '#F4C9AB',
    hair: '#2C2320',
    hat: 'beanie',
    hatColor: '#1E3A5F',
    glasses: 'rect',
    beard: 'none',
    emblem: 'wave',
  },
  'Инженер калибровки матриц': {
    archetype: 'matrix-calibrator',
    paletteId: 'sky-ochre',
    bgMain: '#236F99',
    bgPattern: '#175172',
    coat: '#E2E8F0',
    coatAccent: '#F59E0B',
    skin: '#ECC19F',
    hair: '#3B2F27',
    hat: 'none',
    glasses: 'round',
    beard: 'none',
    emblem: 'prism',
  },
  'Оптик кабины HUD': {
    archetype: 'hud-optician',
    paletteId: 'teal-amber-pro',
    bgMain: '#1E6D77',
    bgPattern: '#144E56',
    coat: '#1F2D3D',
    coatAccent: '#4ADE80',
    skin: '#F2C6A5',
    hair: '#47362C',
    hat: 'cap',
    hatColor: '#1E293B',
    glasses: 'visor',
    beard: 'mustache',
    emblem: 'bulb',
  },
  'Инженер-эргономист': {
    archetype: 'ergonomics-engineer',
    paletteId: 'terracotta-sky',
    bgMain: '#C25B43',
    bgPattern: '#964330',
    coat: '#283444',
    coatAccent: '#FDE68A',
    skin: '#F6D0B4',
    hair: '#33241F',
    hat: 'none',
    glasses: 'round',
    beard: 'none',
    emblem: 'star',
  },
  'Испытатель тренажёра': {
    archetype: 'simulator-test-pilot',
    paletteId: 'slate-amber-pilot',
    bgMain: '#2D5473',
    bgPattern: '#1F3D55',
    coat: '#1D3248',
    coatAccent: '#F59E0B',
    skin: '#EDBF9C',
    hair: '#2E251F',
    hat: 'peaked',
    hatColor: '#1D3248',
    glasses: 'shades',
    beard: 'none',
    emblem: 'star',
  },
  'Аудитор качества СОИ': {
    archetype: 'soi-quality-auditor',
    paletteId: 'forest-gold',
    bgMain: '#226E54',
    bgPattern: '#174F3C',
    coat: '#1B2533',
    coatAccent: '#F59E0B',
    skin: '#F1C5A3',
    hair: '#5A6270',
    hat: 'fedora',
    hatColor: '#253242',
    glasses: 'monocle',
    beard: 'goatee',
    emblem: 'eye',
  },
};

const FALLBACK_SPEC: CharacterStyleSpec = {
  archetype: 'engineer-default',
  paletteId: 'teal-amber',
  bgMain: '#1D6B78',
  bgPattern: '#144F59',
  coat: '#1B2432',
  coatAccent: '#F5A623',
  skin: '#F2C6A5',
  hair: '#3A2E28',
  hat: 'none',
  glasses: 'round',
  beard: 'none',
  emblem: 'bulb',
};

export function ReignsCharacterPortrait({
  role,
  scenarioId,
  className,
}: {
  role: string;
  scenarioId?: string;
  className?: string;
}) {
  const spec = ROLE_STYLES[role] ?? FALLBACK_SPEC;

  return (
    <svg
      viewBox="0 0 260 280"
      preserveAspectRatio="xMidYMid slice"
      data-archetype={spec.archetype}
      data-palette={spec.paletteId}
      data-scenario={scenarioId ?? 'generic'}
      role="img"
      aria-label={`Портрет: ${role}`}
      className={cn('h-full w-full block', className)}
    >
      {/* Rich flat Reigns card background */}
      <rect width="260" height="280" fill={spec.bgMain} />

      {/* Geometric wallpaper diamond/ray pattern */}
      <polygon points="130,0 260,140 130,280 0,140" fill={spec.bgPattern} fillOpacity="0.45" />
      <circle cx="130" cy="126" r="88" fill="#FFFFFF" fillOpacity="0.08" />
      <circle
        cx="130"
        cy="126"
        r="102"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />

      {/* Decorative corner triangles */}
      <polygon points="0,0 38,0 0,38" fill="#0B0D11" fillOpacity="0.18" />
      <polygon points="260,0 222,0 260,38" fill="#0B0D11" fillOpacity="0.18" />

      {/* Shoulders & Coat (bold flat polygonal silhouette) */}
      <path
        d="M32 280 L56 206 Q 130 184 204 206 L228 280 Z"
        fill={spec.coat}
      />
      {/* Shirt collar V */}
      <polygon points="104,200 130,248 156,200" fill="#F8FAFC" />
      {/* Accent lapels / scarf */}
      <polygon points="88,202 108,200 124,244 96,248" fill={spec.coatAccent} fillOpacity="0.9" />
      <polygon points="172,202 152,200 136,244 164,248" fill={spec.coatAccent} fillOpacity="0.9" />

      {/* Neck */}
      <rect x="114" y="168" width="32" height="36" rx="10" fill={spec.skin} />
      <path d="M114 182 Q130 194 146 182 L146 170 H114 Z" fill="#000000" fillOpacity="0.12" />

      {/* Ears */}
      <circle cx="80" cy="126" r="12" fill={spec.skin} />
      <circle cx="180" cy="126" r="12" fill={spec.skin} />

      {/* Geometric Head */}
      <path
        d="M84 96 Q 84 62 130 62 Q 176 62 176 96 L172 146 Q 168 176 130 180 Q 92 176 88 146 Z"
        fill={spec.skin}
      />

      {/* Subtle Reigns flat-plane face shading on right half */}
      <path
        d="M130 62 Q 176 62 176 96 L172 146 Q 168 176 130 180 Z"
        fill="#000000"
        fillOpacity="0.06"
      />

      {/* Hair (back/top) */}
      {spec.hat === 'none' && (
        <path
          d="M78 108 Q 76 54 130 50 Q 184 54 182 108 Q 168 78 130 82 Q 96 76 78 108 Z"
          fill={spec.hair}
        />
      )}
      {spec.archetype === 'physicist' && (
        <>
          <polygon points="74,98 62,76 88,72" fill={spec.hair} />
          <polygon points="186,98 198,76 172,72" fill={spec.hair} />
          <polygon points="118,54 130,36 144,54" fill={spec.hair} />
        </>
      )}

      {/* Expressive geometric eyes & brows */}
      <path d="M98 108 L118 105" stroke={spec.hair} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M142 105 L162 108" stroke={spec.hair} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="108" cy="121" r="5" fill="#1C1917" />
      <circle cx="152" cy="121" r="5" fill="#1C1917" />
      <circle cx="109.8" cy="119.2" r="1.5" fill="#FFFFFF" />
      <circle cx="153.8" cy="119.2" r="1.5" fill="#FFFFFF" />

      {/* Geometric nose */}
      <polygon points="130,118 124,140 135,140" fill="#000000" fillOpacity="0.14" />

      {/* Facial hair variants */}
      {spec.beard === 'mustache' && (
        <path
          d="M108 152 Q 120 144 130 150 Q 140 144 152 152 Q 142 158 130 154 Q 118 158 108 152 Z"
          fill={spec.hair}
        />
      )}
      {spec.beard === 'full' && (
        <path
          d="M90 140 Q 94 182 130 188 Q 166 182 170 140 Q 156 154 130 152 Q 104 154 90 140 Z"
          fill={spec.hair}
        />
      )}
      {spec.beard === 'goatee' && (
        <polygon points="118,156 142,156 130,180" fill={spec.hair} />
      )}

      {/* Mouth */}
      <path
        d="M119 158 Q 130 165 141 158"
        fill="none"
        stroke={spec.beard === 'full' ? '#F2DFB4' : '#7C3E2F'}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Eyewear */}
      {spec.glasses === 'round' && (
        <g stroke="#1C1917" strokeWidth="3.2" fill="#FFFFFF" fillOpacity="0.18">
          <circle cx="108" cy="121" r="14" />
          <circle cx="152" cy="121" r="14" />
          <line x1="122" y1="121" x2="138" y2="121" />
        </g>
      )}
      {spec.glasses === 'rect' && (
        <g stroke="#1C1917" strokeWidth="3.2" fill="#22D3EE" fillOpacity="0.16">
          <rect x="92" y="110" width="32" height="21" rx="4" />
          <rect x="136" y="110" width="32" height="21" rx="4" />
          <line x1="124" y1="120" x2="136" y2="120" />
        </g>
      )}
      {spec.glasses === 'shades' && (
        <g stroke="#0B0D11" strokeWidth="2.5" fill="#14181F">
          <polygon points="90,111 124,111 120,131 94,131" />
          <polygon points="136,111 170,111 166,131 140,131" />
          <line x1="124" y1="117" x2="136" y2="117" strokeWidth="3" />
          <line x1="97" y1="115" x2="108" y2="127" stroke="#F5A623" strokeWidth="2" />
          <line x1="143" y1="115" x2="154" y2="127" stroke="#F5A623" strokeWidth="2" />
        </g>
      )}
      {spec.glasses === 'visor' && (
        <rect
          x="88"
          y="108"
          width="84"
          height="24"
          rx="10"
          fill="#22D3EE"
          fillOpacity="0.42"
          stroke="#E0FAFF"
          strokeWidth="2.4"
        />
      )}
      {spec.glasses === 'monocle' && (
        <g>
          <circle cx="152" cy="121" r="15" fill="#FFF7DE" fillOpacity="0.22" stroke="#F5A623" strokeWidth="3.2" />
          <path d="M166 128 Q 174 152 162 178" fill="none" stroke="#F5A623" strokeWidth="2" />
        </g>
      )}

      {/* Headwear */}
      {spec.hat === 'hardhat' && (
        <g>
          <path
            d="M76 92 Q 78 44 130 42 Q 182 44 184 92 Z"
            fill={spec.hatColor ?? '#F5A623'}
          />
          <rect x="122" y="42" width="16" height="44" rx="4" fill="#FFFFFF" fillOpacity="0.28" />
          <rect x="68" y="88" width="124" height="11" rx="5.5" fill={spec.hatColor ?? '#F5A623'} />
        </g>
      )}
      {spec.hat === 'headlamp' && (
        <g>
          <path d="M76 92 Q 78 44 130 42 Q 182 44 184 92 Z" fill={spec.hatColor ?? '#F5A623'} />
          <rect x="68" y="88" width="124" height="11" rx="5.5" fill="#1C1917" />
          <circle cx="130" cy="68" r="13" fill="#1C1917" stroke="#E8CE97" strokeWidth="2.5" />
          <circle cx="130" cy="68" r="7" fill="#FFF7DE" />
        </g>
      )}
      {spec.hat === 'cap' && (
        <g>
          <path d="M80 90 Q 84 48 130 48 Q 176 48 180 90 Z" fill={spec.hatColor ?? '#2B3440'} />
          <path d="M78 86 L194 90 Q 180 100 130 95 L78 92 Z" fill={spec.hatColor ?? '#2B3440'} />
        </g>
      )}
      {spec.hat === 'beret' && (
        <g>
          <path
            d="M72 90 Q 66 52 132 48 Q 194 50 186 86 Q 130 76 72 90 Z"
            fill={spec.hatColor ?? '#F2DFB4'}
          />
          <line x1="130" y1="48" x2="134" y2="39" stroke={spec.hatColor ?? '#F2DFB4'} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {spec.hat === 'fedora' && (
        <g>
          <polygon points="88,84 102,44 158,44 172,84" fill={spec.hatColor ?? '#2C2119'} />
          <rect x="91" y="72" width="78" height="10" fill={spec.coatAccent} />
          <ellipse cx="130" cy="86" rx="68" ry="10" fill={spec.hatColor ?? '#2C2119'} />
        </g>
      )}
      {spec.hat === 'peaked' && (
        <g>
          <polygon points="74,64 130,42 186,64 174,88 86,88" fill={spec.hatColor ?? '#16202E'} />
          <rect x="86" y="78" width="88" height="8" fill="#F5A623" />
          <polygon points="84,86 176,86 164,98 96,98" fill="#0B0D11" />
          <circle cx="130" cy="64" r="7" fill="#F5A623" />
        </g>
      )}
      {spec.hat === 'beanie' && (
        <g>
          <path d="M80 94 Q 84 44 130 42 Q 176 44 180 94 Z" fill={spec.hatColor ?? '#1F4F5A'} />
          <rect x="78" y="80" width="104" height="16" rx="8" fill={spec.hatColor ?? '#1F4F5A'} stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.5" />
        </g>
      )}
      {spec.hat === 'field' && (
        <g>
          <path d="M90 84 Q 96 46 130 46 Q 164 46 170 84 Z" fill={spec.hatColor ?? '#A67C46'} />
          <ellipse cx="130" cy="86" rx="76" ry="12" fill={spec.hatColor ?? '#A67C46'} />
          <rect x="92" y="74" width="76" height="8" fill="#247551" />
        </g>
      )}

      {/* Role Chest Emblem */}
      <g transform="translate(130, 248)">
        {spec.emblem === 'tie' && (
          <polygon points="0,-28 8,-10 0,20 -8,-10" fill={spec.coatAccent} />
        )}
        {spec.emblem === 'bulb' && (
          <>
            <circle cx="0" cy="-4" r="12" fill="#F5A623" />
            <rect x="-5" y="7" width="10" height="6" rx="2" fill="#E5ECF4" />
          </>
        )}
        {spec.emblem === 'bolt' && (
          <polygon points="2,-16 -9,1 0,1 -3,16 10,-2 1,-2" fill="#FBBF24" />
        )}
        {spec.emblem === 'cup' && (
          <>
            <rect x="-11" y="-8" width="22" height="18" rx="4" fill="#F2DFB4" />
            <path d="M11 -4 Q 19 -4 19 2 Q 19 8 11 8" fill="none" stroke="#F2DFB4" strokeWidth="3" />
          </>
        )}
        {spec.emblem === 'prism' && (
          <polygon points="0,-16 15,12 -15,12" fill="none" stroke="#22D3EE" strokeWidth="3.2" />
        )}
        {spec.emblem === 'eye' && (
          <>
            <path d="M-18 0 Q 0 -14 18 0 Q 0 14 -18 0 Z" fill="#F8FAFC" />
            <circle cx="0" cy="0" r="6" fill="#22D3EE" />
            <circle cx="0" cy="0" r="2.5" fill="#0B0D11" />
          </>
        )}
        {spec.emblem === 'wave' && (
          <path
            d="M-18 0 Q -9 -14 0 0 T 18 0"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        )}
        {spec.emblem === 'road' && (
          <>
            <polygon points="-14,14 -6,-14 6,-14 14,14" fill="#F5A623" />
            <line x1="0" y1="-10" x2="0" y2="10" stroke="#1C1917" strokeWidth="2.5" strokeDasharray="4 3" />
          </>
        )}
        {spec.emblem === 'leaf' && (
          <path d="M0 -15 Q 16 -4 0 15 Q -16 -4 0 -15 Z" fill="#2FD08F" />
        )}
        {spec.emblem === 'star' && (
          <polygon
            points="0,-15 4,-4 15,-4 6,3 9,14 0,7 -9,14 -6,3 -15,-4 -4,-4"
            fill="#F5A623"
          />
        )}
      </g>
    </svg>
  );
}
