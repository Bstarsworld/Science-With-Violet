// The holiday chip in Violet Town (Earth), and the big 10…9…8… countdown on New Year's Eve at midnight.
import React from 'react';
import { useHoliday, useNow, newYearAt } from '../data/holidays';

const pad = (n: number) => String(n).padStart(2, '0');
const Big: React.FC<{ children: React.ReactNode; size: string }> = ({ children, size }) => (
  <div className="fixed inset-0 z-40 grid place-items-center pointer-events-none text-center px-4">
    <div className={`font-display ${size} leading-tight text-sun drop-shadow-[0_6px_0_rgba(29,11,79,0.6)] pop-in`}>{children}</div>
  </div>
);

export const HolidayBanner: React.FC = () => {
  const h = useHoliday(), now = useNow(200);
  if (!h) return null;
  const left = h.id === 'countdown' ? newYearAt(now) - now : 0;
  const s = Math.floor(left / 1000), days = Math.floor(s / 86400);
  const d = new Date(now), firstMinute = h.id === 'newyear' && d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() === 0;
  return (<>
    <div className="self-start bg-black/45 backdrop-blur rounded-2xl px-3 py-1 text-white">
      <div className="text-xs font-bold">{h.emoji} {h.title}</div>
      {h.id === 'countdown'
        ? <div className="text-[11px] text-white/85">⏳ {h.year + 1} in {days > 0 ? `${days} day${days === 1 ? '' : 's'} · ` : ''}{pad(Math.floor(s / 3600) % 24)}:{pad(Math.floor(s / 60) % 60)}:{pad(s % 60)}</div>
        : <div className="text-[11px] text-white/80">{h.note}</div>}
    </div>
    {/* (outside the blurred chip: a blur would trap these inside the chip) */}
    {h.id === 'countdown' && left <= 10000 && <Big key={Math.ceil(left / 1000)} size="text-[28vmin]">{Math.ceil(left / 1000)}</Big>}
    {firstMinute && <Big size="text-[11vmin]">🎆 Happy New Year {h.year}! 🎆</Big>}
  </>);
};
