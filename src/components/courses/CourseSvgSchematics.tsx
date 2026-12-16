import type { CourseId, InstrumentArtifactId } from '@/types/luxlab';

export function CourseSchematicSvg({
  courseId,
  active = false,
  className = 'h-11 w-16',
}: {
  courseId: CourseId;
  active?: boolean;
  className?: string;
}) {
  const strokeMain = active ? '#F5A623' : '#9AA6B8';
  const strokeSub = '#3B4A62';
  const accent = '#F5A623';

  switch (courseId) {
    case 'base':
      // Wave interference & photon quantum h*nu
      return (
        <svg viewBox="0 0 80 48" fill="none" aria-hidden="true" className={className}>
          <line x1="4" y1="24" x2="76" y2="24" stroke={strokeSub} strokeWidth="1" strokeDasharray="2 2" />
          <path
            d="M6 24 C 12 10, 18 10, 24 24 C 30 38, 36 38, 42 24 C 48 10, 54 10, 60 24 C 66 38, 70 32, 74 24"
            stroke={strokeMain}
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M6 24 C 12 34, 18 34, 24 24 C 30 14, 36 14, 42 24 C 48 34, 54 34, 60 24"
            stroke={strokeSub}
            strokeWidth="1.1"
          />
          <circle cx="60" cy="24" r="3" fill={accent} />
          <path d="M64 16 L73 11 M73 11 L68 11 M73 11 L72 16" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'formulas':
      // Calibration reticle & inverse-square 1/r^2 curve
      return (
        <svg viewBox="0 0 80 48" fill="none" aria-hidden="true" className={className}>
          <path d="M12 8 V40 H70" stroke={strokeSub} strokeWidth="1.2" />
          <line x1="12" y1="16" x2="68" y2="16" stroke={strokeSub} strokeWidth="0.8" strokeDasharray="2 3" />
          <line x1="12" y1="28" x2="68" y2="28" stroke={strokeSub} strokeWidth="0.8" strokeDasharray="2 3" />
          <path
            d="M16 10 Q 26 32, 66 37"
            stroke={strokeMain}
            strokeWidth="1.85"
            strokeLinecap="round"
          />
          <circle cx="29" cy="25" r="5" stroke={accent} strokeWidth="1.2" />
          <circle cx="29" cy="25" r="1.8" fill={accent} />
          <path d="M29 17 V20 M29 30 V33 M21 25 H24 M34 25 H37" stroke={accent} strokeWidth="1.1" />
        </svg>
      );

    case 'part2':
      // Optical refraction through biconvex eye lens to focal point
      return (
        <svg viewBox="0 0 80 48" fill="none" aria-hidden="true" className={className}>
          <line x1="6" y1="24" x2="74" y2="24" stroke={strokeSub} strokeWidth="1" strokeDasharray="2 2" />
          <path
            d="M36 9 C 42 18, 42 30, 36 39 C 30 30, 30 18, 36 9 Z"
            stroke={strokeMain}
            strokeWidth="1.5"
            fill="rgba(245, 166, 35, 0.08)"
          />
          <path d="M8 14 H34 L64 24" stroke={strokeMain} strokeWidth="1.35" strokeLinecap="round" />
          <path d="M8 34 H34 L64 24" stroke={strokeMain} strokeWidth="1.35" strokeLinecap="round" />
          <line x1="64" y1="12" x2="64" y2="36" stroke={strokeSub} strokeWidth="1.3" />
          <circle cx="64" cy="24" r="2.8" fill={accent} />
        </svg>
      );

    case 'part3':
      // CIE 1931 chromaticity horseshoe locus & white point reticle
      return (
        <svg viewBox="0 0 80 48" fill="none" aria-hidden="true" className={className}>
          <path d="M16 40 V8 M16 40 H68" stroke={strokeSub} strokeWidth="1.1" />
          <path
            d="M22 36 C 20 20, 29 9, 39 10 C 49 11, 58 24, 62 35 Z"
            stroke={strokeMain}
            strokeWidth="1.65"
            fill="rgba(245, 166, 35, 0.07)"
          />
          <path
            d="M28 30 Q 40 22, 53 27"
            stroke={accent}
            strokeWidth="1.3"
            strokeDasharray="2 2"
          />
          <circle cx="40" cy="24" r="2.6" fill={accent} />
        </svg>
      );

    case 'part4':
      // Signal-to-noise oscillogram & threshold discrimination level
      return (
        <svg viewBox="0 0 80 48" fill="none" aria-hidden="true" className={className}>
          <rect x="6" y="7" width="68" height="34" rx="4" stroke={strokeSub} strokeWidth="1" />
          <line x1="10" y1="21" x2="70" y2="21" stroke={accent} strokeWidth="1.1" strokeDasharray="3 2" />
          <path
            d="M10 33 L16 31 L21 35 L26 29 L31 33 L37 12 L42 32 L47 30 L53 15 L58 34 L64 30 L70 33"
            stroke={strokeMain}
            strokeWidth="1.6"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <circle cx="37" cy="12" r="2.3" fill={accent} />
          <circle cx="53" cy="15" r="2.3" fill="#2FD08F" />
        </svg>
      );
  }
}

export function ArtifactSchematicSvg({
  artifactId,
  unlocked,
  className = 'h-20 w-full',
}: {
  artifactId: InstrumentArtifactId;
  unlocked: boolean;
  className?: string;
}) {
  const main = unlocked ? '#F3F5F8' : '#647287';
  const accent = unlocked ? '#F5A623' : '#3B4A62';
  const sub = '#252F3F';
  const ok = unlocked ? '#2FD08F' : '#3B4A62';

  switch (artifactId) {
    case 'art-luxmeter':
      return (
        <svg viewBox="0 0 160 76" fill="none" aria-hidden="true" className={className}>
          <rect x="18" y="12" width="76" height="52" rx="6" stroke={main} strokeWidth="1.5" />
          <path d="M30 40 A 26 26 0 0 1 82 40" stroke={accent} strokeWidth="1.5" />
          <line x1="56" y1="40" x2="70" y2="23" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="56" cy="40" r="2.5" fill={main} />
          <rect x="30" y="48" width="52" height="8" rx="2" stroke={sub} strokeWidth="1.2" />
          <path d="M94 38 C 108 38, 106 54, 118 54" stroke={accent} strokeWidth="1.4" />
          <circle cx="130" cy="42" r="14" stroke={main} strokeWidth="1.5" />
          <circle cx="130" cy="42" r="7" fill={unlocked ? 'rgba(245,166,35,0.22)' : 'none'} stroke={accent} strokeWidth="1.3" />
        </svg>
      );

    case 'art-ulbricht':
      return (
        <svg viewBox="0 0 160 76" fill="none" aria-hidden="true" className={className}>
          <circle cx="80" cy="38" r="28" stroke={main} strokeWidth="1.6" />
          <circle cx="80" cy="38" r="24" stroke={sub} strokeWidth="1" strokeDasharray="3 2" />
          <circle cx="72" cy="38" r="3.5" fill={accent} />
          <line x1="90" y1="30" x2="90" y2="46" stroke={main} strokeWidth="2" strokeLinecap="round" />
          <rect x="108" y="33" width="14" height="10" rx="2" stroke={ok} strokeWidth="1.5" />
          <path d="M72 38 L62 18 L92 17 M72 38 L60 56 L96 54" stroke={accent} strokeWidth="1.1" strokeDasharray="2 2" />
        </svg>
      );

    case 'art-goniophotometer':
      return (
        <svg viewBox="0 0 160 76" fill="none" aria-hidden="true" className={className}>
          <circle cx="80" cy="20" r="46" stroke={sub} strokeWidth="1" strokeDasharray="2 3" />
          <circle cx="80" cy="20" r="30" stroke={sub} strokeWidth="1" />
          <line x1="80" y1="10" x2="80" y2="68" stroke={sub} strokeWidth="1" />
          <line x1="32" y1="20" x2="128" y2="20" stroke={sub} strokeWidth="1" />
          <path
            d="M80 20 C 56 26, 52 58, 80 64 C 108 58, 104 26, 80 20 Z"
            stroke={accent}
            strokeWidth="1.8"
            fill={unlocked ? 'rgba(245, 166, 35, 0.14)' : 'none'}
          />
          <circle cx="80" cy="20" r="3" fill={main} />
        </svg>
      );

    case 'art-cie1931':
      return (
        <svg viewBox="0 0 160 76" fill="none" aria-hidden="true" className={className}>
          <path d="M44 64 V12 M44 64 H124" stroke={sub} strokeWidth="1.2" />
          <path
            d="M52 58 C 48 30, 65 14, 80 16 C 96 18, 110 38, 116 56 Z"
            stroke={main}
            strokeWidth="1.6"
            fill={unlocked ? 'rgba(245, 166, 35, 0.1)' : 'none'}
          />
          <polygon points="60,52 78,24 106,50" stroke={accent} strokeWidth="1.3" strokeDasharray="2 2" fill="none" />
          <circle cx="81" cy="41" r="3" fill={ok} />
        </svg>
      );

    case 'art-monochromator':
      return (
        <svg viewBox="0 0 160 76" fill="none" aria-hidden="true" className={className}>
          <line x1="26" y1="22" x2="26" y2="34" stroke={main} strokeWidth="2" />
          <line x1="26" y1="42" x2="26" y2="54" stroke={main} strokeWidth="2" />
          <line x1="12" y1="38" x2="76" y2="38" stroke={main} strokeWidth="1.5" />
          <line x1="72" y1="20" x2="84" y2="56" stroke={accent} strokeWidth="2.4" />
          <line x1="78" y1="38" x2="134" y2="20" stroke={accent} strokeWidth="1.4" />
          <line x1="78" y1="38" x2="134" y2="38" stroke={ok} strokeWidth="1.5" />
          <line x1="78" y1="38" x2="134" y2="56" stroke={main} strokeWidth="1.3" strokeDasharray="3 2" />
          <line x1="136" y1="14" x2="136" y2="62" stroke={sub} strokeWidth="1.5" />
        </svg>
      );

    case 'art-interferometer':
      return (
        <svg viewBox="0 0 160 76" fill="none" aria-hidden="true" className={className}>
          <rect x="16" y="33" width="18" height="10" rx="2" stroke={main} strokeWidth="1.5" />
          <line x1="34" y1="38" x2="124" y2="38" stroke={accent} strokeWidth="1.5" />
          <line x1="80" y1="14" x2="80" y2="62" stroke={ok} strokeWidth="1.4" strokeDasharray="3 2" />
          <line x1="71" y1="47" x2="89" y2="29" stroke={main} strokeWidth="1.8" />
          <line x1="68" y1="13" x2="92" y2="13" stroke={main} strokeWidth="2.2" />
          <line x1="125" y1="26" x2="125" y2="50" stroke={main} strokeWidth="2.2" />
          <circle cx="80" cy="64" r="4" stroke={ok} strokeWidth="1.5" />
        </svg>
      );
  }
}
