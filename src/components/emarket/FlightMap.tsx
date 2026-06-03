import React from 'react';
import { projectToMap } from '@/lib/airports';

export interface MapRoute {
  id: string;
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  fromCity: string;
  toCity: string;
  flightNumber: string;
  status?: 'active' | 'taken';
}

interface Props {
  routes: MapRoute[];
  height?: number;
  onRouteClick?: (id: string) => void;
}

// Stylized world map — works on both light and dark themes (uses fixed deep-blue background).
export const FlightMap: React.FC<Props> = ({ routes, height = 420, onRouteClick }) => {
  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-border shadow-inner"
      style={{
        height,
        background:
          'radial-gradient(ellipse at 20% 15%, hsl(210 80% 25%) 0%, transparent 55%),' +
          'radial-gradient(ellipse at 80% 85%, hsl(220 75% 22%) 0%, transparent 55%),' +
          'linear-gradient(135deg, hsl(218 60% 12%) 0%, hsl(222 55% 18%) 100%)',
      }}
    >
      {/* Stars */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
        {Array.from({ length: 60 }).map((_, i) => {
          const x = (i * 37) % 100;
          const y = (i * 53) % 100;
          const r = (i % 3) * 0.04 + 0.07;
          return <circle key={i} cx={x} cy={y} r={r} fill="white" opacity={0.4 + (i % 3) * 0.2} />;
        })}
      </svg>

      {/* World map continents — bright, always visible */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="continentLight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="hsl(190 70% 55%)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="hsl(210 80% 45%)" stopOpacity="0.4" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="0.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* Eurasia */}
        <path d="M 42,18 Q 55,13 72,16 Q 88,19 92,30 Q 93,40 86,46 Q 75,51 64,49 Q 54,47 49,42 Q 43,38 40,30 Z" fill="url(#continentLight)" stroke="hsl(190 90% 70%)" strokeWidth="0.25" />
        {/* Africa */}
        <path d="M 47,44 Q 56,47 60,55 Q 62,66 56,73 Q 50,76 46,71 Q 43,60 45,51 Z" fill="url(#continentLight)" stroke="hsl(190 90% 70%)" strokeWidth="0.25" />
        {/* North America */}
        <path d="M 12,22 Q 24,19 33,26 Q 36,38 30,46 Q 21,49 14,43 Q 9,33 12,22 Z" fill="url(#continentLight)" stroke="hsl(190 90% 70%)" strokeWidth="0.25" />
        {/* South America */}
        <path d="M 26,50 Q 33,53 33,65 Q 30,76 25,73 Q 22,62 24,53 Z" fill="url(#continentLight)" stroke="hsl(190 90% 70%)" strokeWidth="0.25" />
        {/* Australia */}
        <path d="M 78,68 Q 88,67 91,73 Q 89,78 81,77 Q 76,74 78,68 Z" fill="url(#continentLight)" stroke="hsl(190 90% 70%)" strokeWidth="0.25" />
        {/* Greenland */}
        <path d="M 36,12 Q 41,10 43,15 Q 41,19 37,18 Z" fill="url(#continentLight)" stroke="hsl(190 90% 70%)" strokeWidth="0.2" />

        {/* Routes */}
        {routes.map((r, idx) => {
          const a = projectToMap(r.fromLat, r.fromLng);
          const b = projectToMap(r.toLat, r.toLng);
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2 - 8;
          const path = `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
          const color = r.status === 'taken' ? 'hsl(142 80% 55%)' : 'hsl(45 100% 60%)';
          return (
            <g key={r.id} filter="url(#glow)" style={{ cursor: onRouteClick ? 'pointer' : 'default' }} onClick={() => onRouteClick?.(r.id)}>
              <path d={path} fill="none" stroke={color} strokeWidth="0.45" strokeDasharray="0.9 0.5" opacity="1">
                <animate attributeName="stroke-dashoffset" from="0" to="-12" dur="3s" repeatCount="indefinite" />
              </path>
              <circle cx={a.x} cy={a.y} r="0.9" fill={color} stroke="white" strokeWidth="0.15">
                <animate attributeName="r" values="0.9;1.5;0.9" dur="2s" repeatCount="indefinite" />
              </circle>
              <circle cx={b.x} cy={b.y} r="0.7" fill={color} stroke="white" strokeWidth="0.15" opacity="0.95" />
              <g>
                <circle r="0.7" fill="white" stroke={color} strokeWidth="0.2">
                  <animateMotion dur={`${4 + (idx % 3)}s`} repeatCount="indefinite" path={path} />
                </circle>
              </g>
            </g>
          );
        })}
      </svg>

      {/* City labels */}
      <div className="absolute inset-0 pointer-events-none">
        {routes.map(r => {
          const a = projectToMap(r.fromLat, r.fromLng);
          const b = projectToMap(r.toLat, r.toLng);
          return (
            <React.Fragment key={`lbl-${r.id}`}>
              <div className="absolute text-[10px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-sm whitespace-nowrap" style={{ left: `${a.x}%`, top: `${a.y}%`, transform: 'translate(-50%, -150%)' }}>
                {r.fromCity}
              </div>
              <div className="absolute text-[10px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-sm whitespace-nowrap" style={{ left: `${b.x}%`, top: `${b.y}%`, transform: 'translate(-50%, 60%)' }}>
                {r.toCity}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1 text-[11px] text-white bg-black/55 backdrop-blur-md rounded-lg px-3 py-2 border border-white/20">
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: 'hsl(45 100% 60%)' }} /> Активное предложение</div>
        <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: 'hsl(142 80% 55%)' }} /> Принято</div>
      </div>
    </div>
  );
};
