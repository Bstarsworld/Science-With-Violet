// Watches progress and cheers when you reach a new rank or unlock a costume or rocket, anywhere on the site.
import React, { useEffect, useRef } from 'react';
import { useProgress, getProgress, rankOf, type Progress } from '../store/progress';
import { LOCKS, isLocked } from '../data/island';
import { ROCKETS } from '../data/galaxy';
import { toast } from '../ui';
import { say } from '../utils/voice';
import { soundFx } from '../utils/audio';

const snapshot = (p: Progress) => ({
  rank: rankOf(p.stars).name,
  costumes: Object.keys(LOCKS).filter((k) => !isLocked(k, p.stars, p.chapter)),
  rockets: ROCKETS.filter((r) => r.unlocked(p)).map((r) => r.id),
});

export const Rewards: React.FC = () => {
  const p = useProgress();
  const prev = useRef<ReturnType<typeof snapshot> | null>(null);
  useEffect(() => { prev.current = snapshot(getProgress()); }, []);
  useEffect(() => {
    if (!prev.current) return;
    const now = snapshot(p), was = prev.current;
    prev.current = now;
    const newRockets = now.rockets.filter((id) => !was.rockets.includes(id)).map((id) => ROCKETS.find((r) => r.id === id)!);
    const newCostumes = now.costumes.filter((k) => !was.costumes.includes(k));
    let line: string | null = null;
    if (now.rank !== was.rank) { const r = rankOf(p.stars); setTimeout(() => toast(`New rank: ${r.name}!`, r.emoji), 900); line = 'rank-up'; }
    newCostumes.forEach((k, i) => setTimeout(() => toast(`Unlocked: ${LOCKS[k].label}! Try it in My Scientist`, '🎁'), 1400 + i * 500));
    if (newCostumes.length) line = line || 'unlock';
    newRockets.forEach((r, i) => setTimeout(() => toast(`New ${r.rare ? 'RARE ' : ''}rocket: ${r.name}! Find it in the Rocket Hangar`, r.rare ? '✨' : '🚀'), 1900 + i * 500));
    if (newRockets.length) line = newRockets.some((r) => r.rare) ? 'rocket-rare' : line || 'rocket-new';
    if (line) { const l = line; setTimeout(() => { soundFx.playFanfare?.(); say(l); }, 2600); }
  }, [p]);
  return null;
};
