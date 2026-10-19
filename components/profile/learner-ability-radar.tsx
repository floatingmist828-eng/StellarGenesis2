import type { GeneratedLearnerAbility } from '@/lib/profile/generated-learner-profile';

const SIZE = 520;
const CENTER = SIZE / 2;
const RADIUS = 155;

function point(index: number, value: number, count: number) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / count;
  const radius = RADIUS * value;
  return {
    x: CENTER + Math.cos(angle) * radius,
    y: CENTER + Math.sin(angle) * radius,
  };
}

function points(values: number[]) {
  return values
    .map((value, index) => {
      const p = point(index, value, values.length);
      return `${p.x},${p.y}`;
    })
    .join(' ');
}

export function LearnerAbilityRadar({ abilities }: { abilities: GeneratedLearnerAbility[] }) {
  const values = abilities.map((ability) => ability.score / 100);

  return (
    <div className="relative mx-auto w-full max-w-[620px]" aria-label="五维能力雷达图">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" className="h-auto w-full overflow-visible">
        <defs>
          <radialGradient id="radarFill" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.16" />
          </radialGradient>
          <filter id="radarGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {[0.2, 0.4, 0.6, 0.8, 1].map((level) => (
          <polygon
            key={level}
            points={points(abilities.map(() => level))}
            fill={level === 1 ? 'rgba(8,18,38,0.36)' : 'none'}
            stroke="rgba(148, 203, 255, 0.18)"
            strokeWidth="1.4"
          />
        ))}
        {abilities.map((_, index) => {
          const end = point(index, 1, abilities.length);
          return (
            <line
              key={index}
              x1={CENTER}
              y1={CENTER}
              x2={end.x}
              y2={end.y}
              stroke="rgba(148,203,255,.16)"
            />
          );
        })}

        <polygon
          points={points(values)}
          fill="url(#radarFill)"
          stroke="#67e8f9"
          strokeWidth="4"
          strokeLinejoin="round"
          filter="url(#radarGlow)"
        />
        {abilities.map((ability, index) => {
          const p = point(index, ability.score / 100, abilities.length);
          return (
            <circle
              key={ability.id}
              cx={p.x}
              cy={p.y}
              r="7"
              fill="#f8fafc"
              stroke="#22d3ee"
              strokeWidth="4"
            />
          );
        })}
        {abilities.map((ability, index) => {
          const p = point(index, 1.27, abilities.length);
          const anchor = Math.abs(p.x - CENTER) < 25 ? 'middle' : p.x < CENTER ? 'end' : 'start';
          return (
            <g key={ability.id}>
              <text x={p.x} y={p.y - 5} textAnchor={anchor} className="fill-slate-300 text-[13px]">
                {ability.label}
              </text>
              <text
                x={p.x}
                y={p.y + 18}
                textAnchor={anchor}
                className="fill-white text-[18px] font-semibold"
              >
                {ability.score}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
