// How a written sentence is spoken, for the read-aloud voice: units, signs and symbols as words.
// Plain numbers stay as they are (the voice batch spells them out).
const RULES = [
  // sentences where a little picture stands for a word (the picture itself is already gone from the text here)
  [/\b(tap|in) → Grown-ups/g, '$1 the globe, then Grown-ups'], [/\band the is your mission/g, 'and the flag is your mission'],
  [/any page \( or your/g, 'any page (the save button, or your'], [/\bto a on the map/g, 'to a fishing spot on the map'],
  [/\bpress to snap/g, 'press the camera to snap'], [/\band press !/g, 'and press the camera!'], [/\bin your !/g, 'in your phone!'],
  [/\bOpen your to visit/g, 'Open your phone to visit'], [/\bTap to go see them/g, 'Tap the handshake to go see them'],
  [/\bTap to go back online/g, 'Tap the globe to go back online'], [/^Tap a spot to build/g, 'Tap a plus spot to build'],
  [/\s+\.\s+/g, ', '], [/\s+([.!?])/g, '$1'],
  [/km\/h\b/g, 'kilometers per hour'], [/km\/s\b/g, 'kilometers per second'], [/m\/s\b/g, 'meters per second'], [/\bmph\b/g, 'miles per hour'],
  [/(\d)\s*km\b/g, '$1 kilometers'], [/(\d)\s*cm\b/g, '$1 centimeters'], [/(\d)\s*mm\b/g, '$1 millimeters'], [/(\d)\s*kg\b/g, '$1 kilograms'], [/(\d)\s*m\b(?!['’])/g, '$1 meters'],
  [/\s*°\s*C\b/g, ' degrees Celsius'], [/\s*°\s*F\b/g, ' degrees Fahrenheit'], [/\s*°/g, ' degrees'],
  [/−\s*(?=\d)/g, 'minus '], [/(^|\s)-(?=\d)/g, '$1minus '], [/(\d)\s*[–-]\s*(?=\d)/g, '$1 to '],
  [/\s*&\s*/g, ' and '], [/\s+\+\s+/g, ' plus '], [/\s*×\s*/g, ' times '], [/\s*→\s*/g, ', then '],
  [/\b1\/2\b/g, 'one half'], [/\b1\/3\b/g, 'one third'], [/\b1\/4\b/g, 'one quarter'], [/\b1\/6\b/g, 'one sixth'],
  [/\bT\. rex\b/gi, 'T-Rex'],
];
export const sayText = (t) => RULES.reduce((s, [a, b]) => s.replace(a, b), t).replace(/\s+/g, ' ').trim();
