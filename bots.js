/* 방장 PC에서 움직이는 AI. maps.js의 벽 정보로 길을 찾습니다. */
const Bots = (() => {
  const LV = {
    easy: { react: .9, gap: .8, hit: .24, head: .02, spd: 3, range: 32 },
    medium: { react: .45, gap: .5, hit: .42, head: .08, spd: 4, range: 48 },
    hard: { react: .28, gap: .36, hit: .55, head: .13, spd: 4.7, range: 60 },
    'very hard': { react: .1, gap: .22, hit: .72, head: .24, spd: 5.4, range: 70 } };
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
    const intel = {}; // 팀이 함께 아는 적의 마지막 위치

    return { tick(dt) {
      dt = Math.min(dt, .1);
      const list = Object.values(P), bombMode = rules.mode === 'bomb';
      if (rules.phase !== 'play' && rules.phase !== 'planted') return;
      if (siteRound !== rules.round) { siteRound = rules.round; site = pick(['A', 'B', 'C']); delete intel.blue; delete intel.red; }
      list.forEach((p, i) => {
        if (!p.ai || !p.alive) return;
        const m = mem[p.id] || (mem[p.id] = { see: 0, fire: 1, think: 0, goal: pick(ROAM), side: 1, life: 0, gun: pick([4, 6, 6, 7, 8]) });
        if (m.life !== p.life) { m.life = p.life; m.see = 0; m.goal = pick(ROAM); }
        p.w = m.gun; p.use = false; p.c = 0; p.y = 0;
        let target = null, near = L.range;
        list.forEach(e => { if (e.team === p.team || !e.alive) return; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d < near && los(p, e)) { target = e; near = d; } });
        m.see = target ? m.see + dt : Math.max(0, m.see - dt * .5);
        if (target) intel[p.team] = { x: target.x, z: target.z, age: 0 };
        const bomb = bombMode && rules.bomb, defender = bomb && p.team !== rules.attack;
        /* 해체: 같은 팀 사람이 바로 곁에 있을 때만 양보 */
        if (defender && Math.hypot(p.x - bomb.x, p.z - bomb.z) < 1.8 && (!target || near > 12 || bomb.left < 16)
          && !list.some(q => q.team === p.team && !q.ai && q.alive && Math.hypot(q.x - bomb.x, q.z - bomb.z) < 3)) { p.use = true; return; }
        const shoot = () => {
          if (!target || m.see < L.react * (p.slow > 0 ? 2 : 1)) return;
          p.yaw = Math.atan2(p.x - target.x, p.z - target.z);
          if ((m.fire -= dt) > 0) return;
          m.fire = L.gap * (.7 + Math.random() * .6) * (p.slow > 0 ? 2 : 1);
          const chance = Math.min(.9, L.hit + (target.ai ? .15 : 0) + (near < 10 ? .12 : 0));
          const hit = Math.random() < chance, r = Math.random();
          rules.shot(p.id, { w: m.gun, hits: hit ? [{ id: target.id, part: r < L.head ? 'head' : r < .78 ? 'body' : 'leg' }] : [],
            to: [target.x + (hit ? 0 : Math.random() * 2 - 1), target.y + 1.2, target.z + (hit ? 0 : Math.random() * 2 - 1)] });
        };
        const urgent = defender && (bomb.left < 20 || near > 14);
        if (target && !urgent) {
          p.yaw = Math.atan2(p.x - target.x, p.z - target.z);
          if ((m.think -= dt) < 0) { m.think = .4 + Math.random() * .7; m.side = pick([-1, 1, 1, -1, 0]); }
          const push = near > 9 ? .8 : 0, v = L.spd * (p.slow > 0 ? .3 : .65) * dt;
          const nx = p.x + (Math.cos(p.yaw) * m.side - Math.sin(p.yaw) * push) * v, nz = p.z + (-Math.sin(p.yaw) * m.side - Math.cos(p.yaw) * push) * v;
          if (!blocked(nx, nz)) { p.x = nx; p.z = nz; } else m.side = -m.side;
          shoot(); return;
        }
        const off = [[0, 0], [2, 2], [-2, 2], [2, -2], [-2, -2], [0, 3]][i % 6];
        const spot = ([x, z]) => blocked(x + off[0], z + off[1]) ? [x, z] : [x + off[0], z + off[1]];
        const humans = list.filter(q => q.team === p.team && !q.ai);
        const lead = humans.find(q => q.alive), known = intel[p.team];
        const hunt = list.filter(e => e.team !== p.team && e.alive).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
        let goal = known && known.age < 6 ? spot([known.x, known.z]) : m.goal, speed = L.spd;
        if (bombMode) {
          if (bomb) {
            goal = defender ? [bomb.x, bomb.z] : spot([bomb.x, bomb.z]);
            if (defender) speed = L.spd * 1.25;
          } else if (p.team === rules.attack) {
            if (lead) goal = spot([lead.x, lead.z]);
            else if (!humans.length) {
              const planter = list.find(q => q.ai && q.alive && q.team === p.team);
              goal = spot(rules.sites[site]);
              if (planter === p) { goal = rules.sites[site]; if (Math.hypot(p.x - goal[0], p.z - goal[1]) < 3) { p.use = true; return; } }
            } else goal = spot(rules.sites[site]);
          } else if (!(known && known.age < 6)) goal = spot(rules.sites[['A', 'B', 'C'][i % 3]]);
        } else if (!(known && known.age < 6) && hunt) goal = [hunt.x, hunt.z];
        if (!walk(p, goal, dt, speed * (p.slow > 0 ? .3 : 1))) m.goal = pick(ROAM);
        shoot();
      });
      for (const k in intel) intel[k].age += dt;
    } };
  }
  return { create };
})();
if (typeof module !== 'undefined') module.exports = Bots;
