// Sponsored items: a real brand's merch that kids can put in their homes, and a brand corner in the Trading Post.
// Empty until there is a real deal. Rules for a kids' site: every sponsored item shows a clear "Sponsored" tag,
// costs Science Coins only (never real money), and nothing links out to a store.
//
// To add a sponsor, add items like this (the model is a branded box until it gets its own 3D model in Furniture.tsx):
//   { id: 'brand-acme-ball', name: 'Acme Soccer Ball', emoji: '⚽', cat: 'brand', price: 5, w: 1, d: 1, sponsor: 'Acme' },
import type { LabItem } from './labs';

export const SPONSOR_ITEMS: LabItem[] = [];
