/* 방장 PC에서 움직이는 AI. maps.js의 벽 정보로 길을 찾습니다. */
const Bots = (() => {
  const LV = {
    easy: { react: 1.8, gap: 1.5, hit: .12, head: 0, spd: 2.2, range: 20 },
    medium: { react: .9, gap: 1, hit: .25, head: .04, spd: 3, range: 30 },
    hard: { react: .5, gap: .65, hit: .4, head: .08, spd: 3.8, range: 42 },
    'very hard': { react: .2, gap: .35, hit: .6, head: .18, spd: 4.6, range: 60 } };
  const ROAM = [[-24, 12], [-23, -2], [0, 8], [-10, 24], [23, 14], [23, -2], [-9, -2], [10, 3], [-10, -26], [10, -26], [12, 24], [0, -25], [-27, -23], [27, -23]];
  const pick = a => a[Math.random() * a.length | 0];

  function create({ rules, los, level }) {
    const L = LV[level] || LV.medium, P = rules.players, mem = {}, fields = {};
    const blocked = (x, z) => solids.some(s => x > s.x1 - .4 && x < s.x2 + .4 && z > s.z1 - .4 && z < s.z2 + .4);
    const open = [];
    for (let z = 0; z < 62; z++) for (let x = 0; x < 62; x++) open.push(!blocked(x - 30.5, z - 30.5));
    const cell = (x, z) => Math.floor(z + 31) * 62 + Math.floor(x + 31);
    function field(t) {
      if (fields[t]) return fields[t];
      const d = Array(3844).fill(1e9), q = [t]; d[t] = 0;
      for (let i = 0; i < q.length; i++) for (const n of [q[i] - 1, q[i] + 1, q[i] - 62, q[i] + 62]) if (open[n] && d[n] > d[q[i]] + 1) { d[n] = d[q[i]] + 1; q.push(n); }
      return fields[t] = d;
    }
    function walk(p, goal, dt, speed) {
      const c = cell(p.x, p.z), d = field(cell(goal[0], goal[1]));
      let best = c;
      for (const k of [c - 1, c + 1, c - 62, c + 62]) if (d[k] < d[best]) best = k;
      if (best === c) return false;
      const dx = best % 62 - 30.5 - p.x, dz = (best / 62 | 0) - 30.5 - p.z, len = Math.hypot(dx, dz) || 1, st = Math.min(len, speed * dt);
      p.x += dx / len * st; p.z += dz / len * st; p.yaw = Math.atan2(-dx, -dz);
      return true;
    }
    let siteRound = 0, site = 'A';

    return { tick(dt) {
      dt = Math.min(dt, .1);
      const list = Object.values(P), bombMode = rules.mode === 'bomb';
      if (rules.phase !== 'play' && rules.phase !== 'planted') return;
      if (siteRound !== rules.round) { siteRound = rules.round; site = pick(['A', 'B', 'C']); }
      list.forEach((p, i) => {
        if (!p.ai || !p.alive) return;
        const m = mem[p.id] || (mem[p.id] = { see: 0, fire: 1, think: 0, goal: pick(ROAM), side: 1, life: 0, gun: pick([4, 5, 6, 7, 8]) });
        if (m.life !== p.life) { m.life = p.life; m.see = 0; m.goal = pick(ROAM); }
        p.w = m.gun; p.use = false; p.c = 0; p.y = 0;
        let target = null, near = L.range;
        list.forEach(e => { if (e.team === p.team || !e.alive) return; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < near && los(p, e)) { target = e; near = d; } });
        m.see = target ? m.see + dt : 0;
        if (target && m.see > L.react) {
          p.yaw = Math.atan2(p.x - target.x, p.z - target.z);
          if ((m.think -= dt) < 0) { m.think = .6 + Math.random(); m.side = pick([-1, 0, 1]); }
          const nx = p.x + Math.cos(p.yaw) * m.side * 1.6 * dt, nz = p.z - Math.sin(p.yaw) * m.side * 1.6 * dt;
          if (m.side && !blocked(nx, nz)) { p.x = nx; p.z = nz; }
          if ((m.fire -= dt) <= 0) {
            m.fire = L.gap * (.7 + Math.random() * .6);
            const hit = Math.random() < L.hit, r = Math.random();
            rules.shot(p.id, { w: m.gun, hits: hit ? [{ id: target.id, part: r < L.head ? 'head' : r < .75 ? 'body' : 'leg' }] : [],
              to: [target.x + (hit ? 0 : Math.random() * 2 - 1), target.y + 1.2, target.z + (hit ? 0 : Math.random() * 2 - 1)] });
          }
          return;
        }
        const off = [[0, 0], [2, 2], [-2, 2], [2, -2], [-2, -2], [0, 3]][i % 6];
        const spot = ([x, z]) => blocked(x + off[0], z + off[1]) ? [x, z] : [x + off[0], z + off[1]];
        const humans = list.filter(q => q.team === p.team && !q.ai);
        let goal = m.goal;
        if (bombMode) {
          const bomb = rules.bomb;
          if (bomb) {
            goal = spot([bomb.x, bomb.z]);
            /* 해체: 살아 있는 사람이 가까이 있으면 양보 */
            if (p.team !== rules.attack && !humans.some(q => q.alive && Math.hypot(q.x - bomb.x, q.z - bomb.z) < 8)) {
              goal = [bomb.x, bomb.z];
              if (Math.hypot(p.x - bomb.x, p.z - bomb.z) < 1.8) { p.use = true; return; }
            }
          } else if (p.team === rules.attack) {
            const lead = humans.find(q => q.alive);
            if (lead) goal = spot([lead.x, lead.z]);
            else if (!humans.length) {
              goal = spot(rules.sites[site]);
              const planter = list.find(q => q.ai && q.alive && q.team === p.team);
              if (planter === p) { goal = rules.sites[site]; if (Math.hypot(p.x - goal[0], p.z - goal[1]) < 3) { p.use = true; return; } }
            } else goal = spot(rules.sites[site]);
          } else goal = spot(rules.sites[['A', 'B', 'C'][i % 3]]);
        }
        if (!walk(p, goal, dt, L.spd) && !bombMode) m.goal = pick(ROAM.concat(list.filter(e => e.team !== p.team && e.alive).map(e => [e.x, e.z])));
      });
    } };
  }
  return { create };
})();
if (typeof module !== 'undefined') module.exports = Bots;
