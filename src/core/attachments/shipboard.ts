/** What belongs to guns on a sailing ship: the ropes that hold them, the opening they fire through, shot and fire. */
import { mat } from '../materials';
import { type P2, spline, v3 } from '../mesh';
import { turns, slides } from '../motion';
import { attachment, choice, slider } from '../registry';

const OLD = ['gunpowder', 'fiction'] as const, D = Math.PI / 180;

attachment({
  id: 'gun_tackle', label: 'Breeching rope and tackles', group: 'Emplacements', fits: ['gun_ropes'], params: [slider('spread', 'Rings apart', 0.3, 0.7, 0.42, 'mm'), slider('height', 'Height of the rings', 0.45, 0.8, 0.62, 'mm'), slider('slack', 'Slack', 0, 0.12, 0.05, 'mm'), choice('tackles', 'Side tackles', ['No', 'Yes'], 1)],
  slots: { rope: { label: 'Rope', mat: mat('linen', '#8f7a52') }, wood: { label: 'Blocks', mat: mat('oldwood', '#6b5236') }, metal: { label: 'Rings', mat: mat('iron') } },
  build({ g, p, host, anchor }) { // the thick rope stops the recoil: from the ship through the rings on the carriage and round behind it
    // written in the carriage's own frame; the mount is where the rope passes behind it
    const { out, side, ring, k, top } = host, dy = -host.y, dz = 0.74 * k, x = out + p.spread, y = p.height, r = 0.015, rear = -0.74 * k - r - 0.004, low = ring - 0.024, n = g.low ? 22 : 56;
    g.at({ y: dy, z: dz }, () => {
    const half = [v3(x, y, side - 0.05), v3(out + p.spread * 0.55, (y + low) / 2 - p.slack + 0.05, side * 0.55), v3(out + 0.07, low + 0.012, 0.02), v3(out + 0.032, low, -0.2 * k), v3(out + 0.026, low - 0.02, -0.56 * k), v3(out + 0.022, low - 0.028, -0.72 * k), v3(out + 0.002, low - 0.03, rear - 0.003), v3(out - 0.05, low - 0.032, rear - 0.004)];
    g.use('rope', { pattern: 'ribs', size: 0.012, grain: 'z' }).sweep(spline([...half, v3(0, low - 0.035, rear - 0.004), ...half.slice().reverse().map(q => v3(-q.x, q.y, q.z))], n), r, { seg: g.low ? 6 : 10 });
    const eye = (X: number, Y: number, R: number) => { g.use('metal'); g.box(X, Y, side - 0.005, 0.07, 0.09, 0.01, 0.003); g.at({ x: X, y: Y, z: side - 0.012 }, () => { g.rod(-0.03, 0.004, 0.011, 0.011); g.at({ z: -0.03 - R * 0.6 }, () => g.torus(R, 0.007, { axis: 'y', seg: g.low ? 10 : 18 })); }); };
    g.both(() => eye(x, y, 0.03)); anchor('rope_l', [x, y + dy, side + dz]); anchor('rope_r', [-x, y + dy, side + dz]);
    if (!p.tackles) return;
    const A = v3(out + 0.012, top - 0.075, -0.06 * k), B = v3(out + p.spread * 0.62, top - 0.02, side - 0.055), way = B.clone().sub(A), L = way.length(), yaw = Math.atan2(way.x, way.z) / D, tilt = -Math.asin(way.y / L) / D;
    g.both(() => {
      eye(B.x, B.y, 0.022); g.use('metal'); g.box(out + 0.002, A.y, A.z, 0.012, 0.05, 0.05, 0.002); g.at({ x: A.x, y: A.y, z: A.z, ry: yaw }, () => g.at({ rx: tilt }, () => {
        const block = (z: number) => { g.use('wood', { grain: 'z' }).at({ z }, () => g.loft([{ t: -0.05, w: 0.02, h: 0.03 }, { t: -0.03, w: 0.04, h: 0.062, e: 2.8 }, { t: 0.03, w: 0.04, h: 0.062, e: 2.8 }, { t: 0.05, w: 0.02, h: 0.03 }], { round: 0.004, seg: g.low ? 6 : 12, steps: 2 })); g.use('metal').at({ z }, () => g.rod(-0.023, 0.023, 0.008, 0.008, { axis: 'x', seg: 6 })); };
        g.use('rope'); g.rod(-0.01, 0.06, 0.007, 0.007, { seg: 6 }); g.rod(L - 0.07, L + 0.008, 0.007, 0.007, { seg: 6 }); block(0.1); block(L - 0.11); g.use('rope'); for (const q of [-0.022, 0, 0.022]) g.at({ y: q }, () => g.rod(0.13, L - 0.14, 0.006, 0.006, { seg: g.low ? 4 : 6 }));
      }));
    });
    });
  },
});
attachment({
  id: 'gun_port', label: 'Gun port with lid', group: 'Emplacements', fits: ['gun_port'], params: [slider('width', 'Opening, width', 0.6, 1, 0.78, 'mm'), slider('height', 'Opening, height', 0.55, 0.9, 0.7, 'mm'), slider('thick', "Ship's side, thickness", 0.12, 0.45, 0.24, 'mm'), slider('lid', 'Lid is open by', 0, 110, 95, '°', 5), choice('wall', "Piece of the ship's side", ['No', 'Yes'])],
  slots: { frame: { label: 'Frame', mat: mat('oldwood', '#5a4732') }, hull: { label: 'Outside', mat: mat('paint', '#2b2a28') }, inside: { label: 'Inside of the lid', mat: mat('paint', '#8a2a22') }, metal: { label: 'Hinges', mat: mat('iron') } },
  build({ g, p, host, part, anchor }) { // z = 0 is the inside of the ship's side; the posts stand on the deck
    const W = p.width / 2, sill = Math.max(0.12, host.axis - p.height * 0.47), head = sill + p.height, T = p.thick, f = 0.09;
    g.use('frame', { grain: 'y' }).both(() => g.box(W + f / 2, (head + f) / 2, T / 2, f, head + f, T, 0.006)); g.use('frame', { grain: 'x' }); g.box(0, sill - f / 2 + 0.002, T / 2, W * 2 + 0.01, f, T - 0.004, 0.006); g.box(0, head + f / 2, T / 2, W * 2 + 0.01, f - 0.002, T - 0.004, 0.006);
    if (p.wall) { const X = 1.25, H = head + 0.42, n = Math.round(H / 0.2), a = W + f - 0.004; g.use('hull', { grain: 'x' }); for (let i = 0; i < n; i++) { // planks, cut where the frame is
      const y0 = i * H / n, y1 = (i + 1) * H / n - 0.004, whole = y1 <= sill - f + 0.01 || y0 >= head + f - 0.01, mid = (y0 + y1) / 2, h = y1 - y0 + 0.004; if (whole) g.box(0, mid, T / 2, X * 2, h, T - 0.012, 0.004); else g.both(() => g.box((a + X) / 2, mid, T / 2, X - a, h, T - 0.012, 0.004)); }
      if (sill - f > 0.02) { const h = sill - f; const top = Math.floor(h / (H / n)) * (H / n); if (h - top > 0.01) g.box(0, (top + h) / 2, T / 2, a * 2, h - top + 0.01, T - 0.014, 0.003); } const up = Math.ceil((head + f) / (H / n)) * (H / n); if (up - head - f > 0.01 && up <= H) g.box(0, (up + head + f) / 2, T / 2, a * 2, up - head - f + 0.01, T - 0.014, 0.003);
      g.use('frame', { grain: 'x' }).box(0, H + 0.03, T / 2, X * 2 + 0.04, 0.07, T + 0.08, 0.01); }
    const w = W * 2 + 0.05, h = p.height + 0.04, y = head + 0.03; g.use('metal').both(() => g.at({ x: W * 0.6, y, z: T }, () => { g.box(0, 0, 0.004, 0.06, 0.07, 0.01, 0.002); }));
    part('lid', [0, y, T + 0.014], (b, on) => { // hangs from its upper edge
      b.use('hull', { grain: 'x' }).box(0, -h / 2, 0.036, w, h, 0.034, 0.004); b.use('inside', { grain: 'x' }).box(0, -h / 2, 0.012, w - 0.07, h - 0.07, 0.022, 0.004);
      b.use('metal').both(() => { b.at({ x: W * 0.6 }, () => { b.rod(-0.035, 0.035, 0.011, 0.011, { axis: 'x', seg: b.low ? 6 : 12 }); b.box(0, -h * 0.4, 0.055, 0.045, h * 0.8, 0.008, 0.002); b.box(0, 0.002, 0.03, 0.045, 0.014, 0.056, 0.002); if (!b.low) for (const t of [0.12, 0.4, 0.7]) b.at({ y: -h * t, z: 0.058 }, () => b.rod(0, 0.006, 0.011, 0.008, { seg: 8 })); }); }); b.at({ y: -h + 0.09, z: 0.056 }, () => { b.rod(-0.002, 0.02, 0.009, 0.009, { seg: 8 }); b.at({ z: 0.022, y: -0.03 }, () => b.torus(0.032, 0.006, { axis: 'z', seg: b.low ? 10 : 18 })); }); on.anchor('lid_ring', [0, -h + 0.06, 0.08]);
    }, [turns('close', [1, 0, 0], p.lid * D)], [-p.lid, 0, 0]); anchor('port_point', [0, host.axis, T]);
  },
});
attachment({
  id: 'shot_rack', label: 'Plank with cannonballs', group: 'Emplacements', fits: ['stack'], eras: [...OLD, 'medieval', 'frontier'], when: h => h.r >= 0.017 && h.r < 0.16 && h.len < 0.85, params: [slider('count', 'Balls', 3, 9, 6, undefined, 1), slider('missing', 'Already fired', 0, 4, 1, undefined, 1)], slots: { ball: { label: 'Balls', mat: mat('iron', '#33312f') }, wood: { label: 'Plank', mat: mat('oldwood') } },
  build({ g, p, host }) { // a row of hollows that keeps the shot from rolling about when the ship does
    const r = host.r * 0.96, n = p.count, step = r * 2.35, L = n * step + 0.05, W = r * 1.7, H = 0.05 + r * 0.5; g.use('wood', { grain: 'z' }); g.box(0, H / 2, 0, W, H, L, 0.008); for (const s of [1, -1]) g.box(s * (W / 2 + 0.009), H / 2 + 0.008, 0, 0.022, H + 0.016, L, 0.005);
    for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * step; if (i >= n - Math.min(p.missing, n - 1)) g.use('wood').at({ y: H, z }, () => g.at({ rx: -90 }, () => g.torus(r * 0.62, 0.006, { seg: g.low ? 10 : 22 }))); else g.use('ball').sphere(0, H + r * 0.62, z, r); }
  },
});
attachment({
  id: 'shot_special', label: 'Chain, bar and grape shot', group: 'Emplacements', fits: ['stack'], eras: [...OLD], when: h => h.r >= 0.017 && h.r < 0.16 && h.len < 0.85, params: [slider('grape', 'Grape shot', 1, 3, 2, undefined, 1), choice('tray', 'Tray', ['Yes', 'No'])], slots: { iron: { label: 'Iron', mat: mat('iron', '#3a3734') }, wood: { label: 'Tray', mat: mat('oldwood') }, cloth: { label: 'Cloth', mat: mat('linen', '#a08e68') } },
  build({ g, p, host }) { // two balls on a chain, two on a bar, and bundles of small ones
    const r = host.r * 0.92, y = p.tray ? 0 : 0.026, W = r * 11, Z = r * 9.4; if (!p.tray) { g.use('wood', { grain: 'z' }).box(0, 0.013, 0, W, 0.026, Z, 0.003); for (const s of [1, -1]) { g.box(s * (W / 2 - 0.01), 0.04, 0, 0.022, 0.08, Z + 0.02, 0.004); g.box(0, 0.04, s * Z / 2, W, 0.08, 0.022, 0.004); } }
    g.use('iron'); const zb = -r * 3, zc = -r * 0.3; for (const s of [1, -1]) { g.sphere(s * r * 3, y + r * 0.998, zb, r); g.sphere(s * r * 3.2, y + r * 0.998, zc, r); } g.at({ y: y + r, z: zb }, () => g.rod(-r * 2.4, r * 2.4, r * 0.24, r * 0.24, { axis: 'x' }));
    const n = 7, t = r * 0.12, X = (i: number) => (i / (n - 1) * 2 - 1) * r * 2.1; for (let i = 0; i < n; i++) { const u = X(i) / (r * 2.1); g.at({ x: X(i), y: y + t * 1.4 + r * 0.32 * u * u, z: zc, rx: i % 2 ? 62 : -28 }, () => g.sweep(spline([v3(-r * 0.42, 0, 0), v3(-r * 0.26, 0, r * 0.2), v3(r * 0.26, 0, r * 0.2), v3(r * 0.42, 0, 0), v3(r * 0.26, 0, -r * 0.2), v3(-r * 0.26, 0, -r * 0.2), v3(-r * 0.42, 0, 0)], g.low ? 6 : 14).slice(0, -1), t, { loop: true, seg: g.low ? 4 : 7 })); }
    for (let i = 0; i < p.grape; i++) g.at({ x: (i - (p.grape - 1) / 2) * r * 2.7, y, z: r * 2.9 }, () => { const q = r * 0.4, low = g.low ? 2 : 3; g.use('wood').rod(0, r * 0.2, r, r, { axis: 'y' }); g.use('cloth').rod(r * 0.18, r * 0.24 + low * q * 1.6, r * 0.66, r * 0.5, { axis: 'y' }); g.use('iron'); for (let l = 0; l < low; l++) for (let j = 0; j < 6; j++) { const a = (j + l / 2) * Math.PI / 3, R = r * 0.62; g.sphere(Math.sin(a) * R, r * 0.2 + q * (0.95 + l * 1.6), Math.cos(a) * R, q); } g.use('cloth').at({ y: r * 0.2 + low * q * 1.6 }, () => { g.lathe([[0, 0], [r * 0.62, 0], [r * 0.5, r * 0.22], [r * 0.15, r * 0.4], [r * 0.24, r * 0.62], [0, r * 0.56]], { axis: 'y' }); }); });
  },
});
attachment({
  id: 'match_tub', label: 'Match tub and linstock', group: 'Emplacements', fits: ['stack'], eras: [...OLD, 'medieval'], when: h => h.r >= 0.017 && h.r < 0.16 && h.len < 0.85, params: [slider('size', 'Size', 0.8, 1.3, 1, 'x'), slider('length', 'Length of the staff', 0.6, 1.1, 0.85, 'mm')], slots: { wood: { label: 'Staves', mat: mat('oldwood') }, metal: { label: 'Iron', mat: mat('iron') }, sand: { label: 'Sand', mat: mat('leather', '#a48a5c') }, staff: { label: 'Staff', mat: mat('ash') }, cord: { label: 'Slow match', mat: mat('linen', '#b3a17c') }, glow: { label: 'Embers', mat: mat('glow', '#ff7a2a') } },
  build({ g, p, part }) { // the linstock is a part of its own: a gunner takes it to the vent
    const s = p.size, R = 0.17 * s, H = 0.3 * s, seg = g.low ? 12 : 26; g.use('wood', { pattern: 'ribs', size: 0.04, grain: 'y' }).lathe([[0, 0.02], [R * 0.98, 0.02], [R, 0], [R * 0.86, H], [R * 0.86 - 0.016, H], [R * 0.9 - 0.016, H * 0.72], [0, H * 0.72]], { axis: 'y', seg });
    g.use('metal'); for (const t of [0.12, 0.5, 0.9]) { const q = R * (1 - 0.14 * t); g.at({ y: H * t }, () => g.pipe(-0.013, 0.013, q + 0.005, q - 0.008, { axis: 'y', seg })); } g.use('sand').at({ y: H * 0.715 }, () => g.lathe([[0, 0.03], [R * 0.45, 0.022], [R * 0.9 - 0.014, 0.002], [0, -0.004]], { axis: 'y', seg }));
    part('linstock', [R * 0.3, H * 0.6, 0], (b, on) => {
      const L = p.length; b.use('staff', { grain: 'y' }).rod(0, L, 0.0125, 0.0105, { axis: 'y' }); b.use('metal'); b.at({ y: -0.07 }, () => b.rod(0, 0.075, 0.003, 0.0135, { axis: 'y' })); b.at({ y: L - 0.02 }, () => b.lathe([[0, 0], [0.0145, 0], [0.0145, 0.045], [0.009, 0.055], [0, 0.055]], { axis: 'y' }));
      b.both(() => b.sweep(spline([v3(0, L + 0.02, 0), v3(0.022, L + 0.045, 0), v3(0.034, L + 0.085, 0), v3(0.022, L + 0.12, 0), v3(0.034, L + 0.145, 0)], b.low ? 6 : 14), t => 0.0068 * (1 - 0.45 * t), { seg: b.low ? 5 : 8 })); // two snakes that hold the match in their jaws
      const turn = b.low ? 14 : 40, wind = Array.from({ length: turn + 1 }, (_, i) => { const u = i / turn, a = u * Math.PI * 7; return v3(Math.sin(a) * 0.0165, L * (0.62 + 0.33 * u), Math.cos(a) * 0.0165); }); b.use('cord').sweep(spline([...wind, v3(0.03, L + 0.03, 0.022), v3(0.034, L + 0.1, 0.008), v3(0.036, L + 0.15, 0), v3(0.05, L + 0.185, 0)], b.low ? 30 : 90), 0.0048, { seg: 6 });
      b.use('glow').sphere(0.051, L + 0.187, 0, 0.0068); on.anchor('match_point', [0.051, L + 0.19, 0]); on.anchor('hand_point', [0, L * 0.4, 0]);
    }, [slides('remove', [0, 1, 0], H * 0.9)], [7, 0, -9]);
  },
});
