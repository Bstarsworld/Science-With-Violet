// Writes recording/Violet-Voice-Script.md from src/data/voice-lines.json (run: node scripts/voice-script.mjs)
import fs from 'node:fs';
const lines = JSON.parse(fs.readFileSync(new URL('../src/data/voice-lines.json', import.meta.url), 'utf8'));
const groups = [...new Set(lines.map((l) => l.group))];
let n = 0;
let md = `# Violet's Voice Lines: Recording Script

**${lines.length} short lines** for the website games. Recording takes about 20 minutes.
Violet's real voice plays in the Galaxy, Science Island, Science Safari, the challenges, the Potion Lab and the Coloring Book.

## How to record

1. **Quiet room** with soft stuff around (a bedroom or closet works great). Turn off fans and the AC.
2. **Phone about one hand-length (6–8 in) from her mouth**, a little to the side so the "P" sounds don't pop. Use the Voice Memos app, or a lav mic if you have one.
3. **Big energy!** These are game sounds, so they should sound like she's playing, not reading. Smile while talking.
4. **Say each line 2 or 3 times** in a row, a little different each time. I'll keep the best take.
5. **Say the number out loud before each line** (for example *"Number 12... Yes! Great job!"*). Then you can record everything in **one long recording** and send it over. I'll cut it up, clean the sound and name every file.
6. Leave a **1-second pause** before and after each line.

Lines that say *(variation)* are extra versions of the same moment, so the game doesn't repeat itself. Feel free to change any word so it sounds like Violet. Her own way of saying it is always better.

`;
for (const g of groups) {
  md += `\n## ${g}\n\n| # | Line | When it plays | How to say it |\n|---|---|---|---|\n`;
  for (const l of lines.filter((x) => x.group === g)) {
    n++;
    const variant = /-\d+$/.test(l.id) && !l.id.endsWith('-1') ? ' *(variation)*' : '';
    md += `| **${n}** | ${l.line}${variant} | ${l.where} | ${l.mood} |\n`;
  }
}
md += `
## After recording

Send the recording file(s) over. Each line becomes its own file named after its ID (the list below) in \`src/assets/voice/\`. Push to GitHub and Violet's voice is live in the games. Any line that isn't recorded yet just stays quiet.

<details><summary>File names (for the editor)</summary>

${lines.map((l, i) => `${i + 1}. \`${l.id}\``).join('\n')}

</details>
`;
fs.writeFileSync(new URL('../recording/Violet-Voice-Script.md', import.meta.url), md);
console.log(`wrote ${lines.length} lines`);
