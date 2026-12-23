/** Second guns, sights behind sights and everything owners add: whole, attached, and no trouble to the weapon they are on. */
import { expect, it } from 'vitest';
import { assemble, attachmentParams, fits, optionsFor } from '../src/core/assemble';
import { ATTACHMENTS, WEAPONS } from '../src/core/catalog';
import { weaponFacts } from '../src/core/facts';
import { makeRecipe } from '../src/core/recipe';
import type { Recipe } from '../src/core/types';
import { makeClips } from '../src/export/clips';
import { looseParts } from '../tools/floating';
import { openEdges, STYLES } from './kit';

const PACK = ['launcher_under', 'shotgun_under', 'magnifier', 'thermal_scope', 'night_scope', 'side_sight', 'taped_mags', 'rail_cover', 'cheek_rest', 'butt_rounds', 'butt_shells', 'shell_saddle', 'tally_marks', 'charm', 'cloth_wrap', 'tape_wrap', 'barbed_wire',
  'suppressor_hex', 'suppressor_vented', 'suppressor_compact', 'brake_chevron', 'compensator', 'compensator_slide', 'blast_can', 'flash_cone', 'breacher', 'suppressor_shotgun', 'choke_ported', 'scope_lpvo', 'scope_long', 'red_dot_closed', 'top_sight', 'rangefinder', 'lens_cap', 'sunshade', 'lens_mesh', 'grip_skeleton', 'grip_hook', 'grip_pod', 'light_compact', 'laser_slim', 'pistol_laser', 'pressure_pad', 'stock_skeleton', 'stock_pdw', 'stock_brace', 'stock_cap', 'mag_casket', 'mag_twin_drum', 'mag_pull'];
/** one recipe for every kind of weapon and mount it fits */
const homes = (id: string) => { const seen = new Set<string>(), out: { r: Recipe; path: string }[] = []; for (const [t, s] of STYLES) for (const m of assemble(makeRecipe(t, s)).mounts) { const key = t + m.path; if (seen.has(key) || !fits(ATTACHMENTS[id], m, WEAPONS[t], s)) continue; seen.add(key); const r = makeRecipe(t, s); for (const k of Object.keys(r.attachments)) if (k.startsWith(m.path + '/')) delete r.attachments[k]; r.attachments[m.path] = { type: id, slide: 0.5 }; out.push({ r, path: m.path }); } return out; };

it.each(PACK)('%s is closed and holds on wherever it fits', id => {
  const list = homes(id); expect(list.length).toBeGreaterThan(0);
  list.forEach(({ r, path }, i) => {
    const sets: Record<string, number>[] = [{}]; if (i < 3) for (const p of ATTACHMENTS[id].params) { if (p.options) p.options.forEach((_, v) => sets.push({ [p.id]: v })); else sets.push({ [p.id]: p.min }, { [p.id]: p.max }); }
    for (const params of sets) for (const detail of ['low', 'high'] as const) {
      r.attachments[path] = { type: id, slide: 0.5, params }; const m = assemble({ ...r, detail }), what = `${r.type}/${r.style} ${path} ${JSON.stringify(params)} ${detail}`; expect(m.dropped, what).toEqual([]);
      for (const n of m.nodes) if (n.mesh && n.owner === path) expect(openEdges(n.mesh), `${what} ${n.name}`).toBe(0);
      if (detail === 'high') expect(looseParts(m).filter(x => !x.includes('attachment_nock')), what).toEqual([]);
    }
  });
});
it('a gun under the barrel leaves the main gun alone', () => {
  const r = makeRecipe('rifle_modern', 'carbine'), muzzle = (m: ReturnType<typeof assemble>) => m.nodes.filter(n => n.name === 'muzzle_point' || n.name.endsWith('_muzzle_point')).pop()!.world.elements.slice(12, 15), before = muzzle(assemble(r));
  for (const id of ['launcher_under', 'shotgun_under']) {
    r.attachments.under = { type: id, slide: 0.4 }; const m = assemble(r), f = weaponFacts(m), clips = makeClips(m, f.action), moved = (name: string): string[] => clips.find(c => c.name === name)?.tracks.map(t => m.nodes[t.node].name) ?? [];
    expect(muzzle(m)).toEqual(before); expect(f.calibre).toBe('rifle_light'); expect(f.second).toMatchObject({ calibre: ATTACHMENTS[id].gun!.calibre, rounds: ATTACHMENTS[id].gun!.rounds });
    for (const c of ['Fire', 'Cycle', 'Reload']) expect(moved(c).some(n => n.includes('launch')), c).toBe(false); expect(moved('FireSecond')).toEqual(['under_launch_trigger']); expect(moved('ReloadSecond').length).toBe(1);
  }
  delete r.attachments.under; expect(weaponFacts(assemble(r)).second).toBeUndefined();
});
it('two taped magazines count double', () => { const r = makeRecipe('rifle_modern', 'carbine'); r.attachments.mag = { type: 'box_mag', params: { rounds: 30 } }; const one = weaponFacts(assemble(r)).rounds!; r.attachments.mag = { type: 'taped_mags', params: { rounds: 30 } }; expect(weaponFacts(assemble(r)).rounds).toBe(one * 2); });
it('a magnifier needs rail behind the sight, a second gun needs rail under the barrel', () => {
  const r = makeRecipe('rifle_modern', 'carbine'), has = () => assemble(r).mounts.some(m => m.path === 'optic/behind'); r.attachments.optic = { type: 'red_dot', slide: 1 }; expect(has()).toBe(true); r.attachments.optic.slide = 0; expect(has()).toBe(false);
  for (const [t, s] of STYLES) for (const m of assemble(makeRecipe(t, s)).mounts) if (optionsFor(m, WEAPONS[t], s).some(a => a.gun)) expect(m.range![1] - m.range![0]).toBeGreaterThanOrEqual(0.17);
  expect(attachmentParams(ATTACHMENTS.magnifier, { type: 'magnifier' }).state).toBe(0);
});
it('a shade takes a cap, but not another shade', () => {
  const r = makeRecipe('rifle_modern', 'recon'); expect(assemble(r).mounts.map(m => m.path)).toEqual(expect.arrayContaining(['optic/front', 'optic/side', 'mag/foot']));
  r.attachments['optic/front'] = { type: 'sunshade' }; r.attachments['optic/front/front'] = { type: 'lens_cap' }; const m = assemble(r); expect(m.dropped).toEqual([]); expect(optionsFor(m.mounts.find(x => x.path === 'optic/front/front')!, WEAPONS.rifle_modern, 'recon').map(a => a.id)).not.toContain('sunshade');
});
it('silencers and brakes move the muzzle forward', () => { const z = (type?: string) => { const r = makeRecipe('rifle_modern', 'carbine'); delete r.attachments.muzzle; if (type) r.attachments.muzzle = { type }; return assemble(r).nodes.filter(n => n.name === 'muzzle_point' || n.name.endsWith('_muzzle_point')).pop()!.world.elements[14]; }, bare = z(); for (const id of PACK) if (ATTACHMENTS[id].fits.includes('muzzle') && ATTACHMENTS[id].eras?.includes('modern') && !ATTACHMENTS[id].when) expect(z(id), id).toBeGreaterThan(bare + 0.02); });
it('big magazines hold more', () => { const n = (type: string) => { const r = makeRecipe('rifle_modern', 'carbine'); r.attachments.mag = { type }; return weaponFacts(assemble(r)).rounds; }; expect(n('mag_casket')).toBe(60); expect(n('mag_twin_drum')).toBe(100); });
