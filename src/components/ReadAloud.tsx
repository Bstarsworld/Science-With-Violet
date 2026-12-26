// Violet reads to you: the 🔊 on a box, and the "Read to me" switch in the header.
import React, { useState } from 'react';
import { readText, stopReading } from '../utils/readAloud';
import { toast } from '../ui';

/** reads everything in the box (title, words and lists, not the buttons) */
export const ReadButton: React.FC<{ box: React.RefObject<HTMLElement | null> }> = ({ box }) => {
  const [busy, setBusy] = useState(false);
  return (
    <button className={`btn btn-sm ${busy ? 'btn-sun' : 'btn-white'}`} aria-label="Violet reads this to me" title="Violet reads this to me" data-noread style={{ fontSize: 18, lineHeight: 1 }}
      onClick={async () => {
        if (busy) { stopReading(); setBusy(false); return; }
        const el = box.current; if (!el) return;
        const parts = [...el.querySelectorAll('h1, h2, h3, h4, p, li, td, .kicker, [data-read]')].filter((n) => !n.closest('button')).map((n) => (n as HTMLElement).innerText);
        setBusy(true);
        const ok = await readText(parts.join('. '));
        if (!ok) { setBusy(false); toast('Violet hasn’t recorded this one yet!', '🔊'); return; }
        setTimeout(() => setBusy(false), 4000);
      }}>🔊</button>
  );
};
