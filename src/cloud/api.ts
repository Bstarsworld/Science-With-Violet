// The family account's connection to Supabase. Loaded only after a grown-up opens the sign-in, so everyone else's
// device never talks to it. The key below is the public one: the database's own rules decide who can see what.
import { createClient } from '@supabase/supabase-js';
import type { Saved, SaveApi } from './sync';
import type { PlayerInfo } from './slots';

const URL_ = 'https://yudbrpgyqwnpoahhxkey.supabase.co', KEY = 'sb_publishable_tSgI8hA3y8kMupnR8eQDKg_L_4Ib94o';

export type FamilyApi = SaveApi & {
  /** who's signed in. null: nobody. Throws when it can't tell (no connection). */
  who(): Promise<{ uid: string; email: string } | null>;
  signIn(back: string): Promise<void>;
  signOut(): Promise<void>;
  agreed(): Promise<number>; // which version of the permission this parent gave (0: none yet)
  agree(version: number): Promise<void>;
  players(): Promise<PlayerInfo[]>;
  addPlayer(a: number, n: number, icon: number): Promise<PlayerInfo>;
  dropPlayer(id: string): Promise<void>;
  dropFamily(): Promise<void>;
  seen(): Promise<void>;
};

export function makeApi(): FamilyApi {
  const db = createClient(URL_, KEY, { auth: { flowType: 'pkce', storageKey: 'swv-family-auth', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const ok = <T,>(r: { data: T; error: unknown }): NonNullable<T> => { if (r.error) throw r.error; return r.data as NonNullable<T>; };
  const uid = async () => { const { data, error } = await db.auth.getSession(); if (error) throw error; if (!data.session) throw new Error('signed out'); return data.session.user.id; };
  return {
    async who() { const { data, error } = await db.auth.getSession(); if (error) { if (error.name === 'AuthRetryableFetchError') throw error; return null; } return data.session ? { uid: data.session.user.id, email: data.session.user.email || '' } : null; },
    async signIn(back) { const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back, queryParams: { prompt: 'select_account' } } }); if (error) throw error; },
    async signOut() { await db.auth.signOut({ scope: 'local' }); },
    async agreed() { const r = await db.from('families').select('consent_version').eq('id', await uid()).maybeSingle(); if (r.error) throw r.error; return r.data?.consent_version ?? 0; },
    async agree(version) { const id = await uid(), had = await this.agreed(); const r = had ? await db.from('families').update({ consent_version: version }).eq('id', id) : await db.from('families').insert({ id, consent_version: version }); if (r.error) throw r.error; },
    async players() { return ok(await db.from('players').select('id, nick_a, nick_n, icon').order('created_at')).map((p) => ({ id: p.id, a: p.nick_a, n: p.nick_n, icon: p.icon })); },
    async addPlayer(a, n, icon) { const p = ok(await db.from('players').insert({ family: await uid(), nick_a: a, nick_n: n, icon }).select('id').single()); return { id: p.id, a, n, icon }; },
    async dropPlayer(id) { const { error } = await db.from('players').delete().eq('id', id); if (error) throw error; },
    async dropFamily() { const { error } = await db.rpc('delete_my_family'); if (error) throw error; await db.auth.signOut({ scope: 'local' }); },
    async seen() { const { error } = await db.rpc('family_seen'); if (error) throw error; },
    async heads(player) { return ok(await db.from('saves').select('key, rev').eq('player', player)); },
    async get(player, keys) { return ok(await db.from('saves').select('key, rev, value, ops').eq('player', player).in('key', keys)) as Saved[]; },
    async push(player, key, value, base, op) { return ok(await db.rpc('save_push', { p_player: player, p_key: key, p_value: value, p_base: base, p_op: op })) as number; },
  };
}
