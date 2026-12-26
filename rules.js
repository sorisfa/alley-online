/* 방장 PC에서만 돌아가는 심판: 체력, 명중, 부활, 점수 */
(function (root) {
  const GOAL = 30, LIMIT = 480, READY = 8, RESPAWN = 3, KNIFE = 15;
  const X = [-18, -11, -4, 4, 11, 18];
  const SPAWN = { blue: X.map(x => [x, 26]), red: X.map(x => [x, -27]) };

  function create({ roster, guns, los, emit }) {
    let t = 0, phase = 'ready';
    const score = { blue: 0, red: 0 }, P = {};
    function spawn(p) {
      /* 다른 사람에게서 가장 먼 자리를 고름 */
      const gap = s => Math.min(999, ...Object.values(P).filter(q => q !== p && q.alive).map(q => Math.hypot(q.x - s[0], q.z - s[1])));
      const spot = SPAWN[p.team].map(s => [s, gap(s) + Math.random()]).sort((a, b) => b[1] - a[1])[0][0];
      Object.assign(p, { x: spot[0], y: 0, z: spot[1], yaw: p.team === 'blue' ? 0 : Math.PI, c: 0, hp: 100, alive: true, safe: t + 1.5 });
      p.life++;
    }
    roster.forEach(r => {
      P[r.id] = { id: r.id, name: r.name, team: r.team, ai: r.ai, w: 6, life: 0, kills: 0, deaths: 0, head: 0, shots: 0, hits: 0, last: -9, back: 0 };
      spawn(P[r.id]);
    });
    const num = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;

    function damage(by, v, amount, part) {
      if (!v.alive) return;
      v.hp -= Math.round(amount);
      emit({ type: 'hit', id: v.id, by: by.id, part, amount: Math.round(amount), x: by.x, z: by.z });
      if (v.hp > 0) return;
      v.hp = 0; v.alive = false; v.back = t + RESPAWN; v.deaths++; by.kills++; score[by.team]++;
      emit({ type: 'kill', killer: by.id, victim: v.id, head: part === 'head' });
      if (score[by.team] >= GOAL) finish();
    }
    function finish() {
      if (phase === 'over') return;
      phase = 'over';
      const winner = score.blue === score.red ? 'draw' : score.blue > score.red ? 'blue' : 'red';
      emit({ type: 'over', winner, score, players: Object.values(P).map(p => ({ name: p.name, team: p.team, ai: p.ai, kills: p.kills, deaths: p.deaths, head: p.head, shots: p.shots, hits: p.hits })) });
    }
    return {
      players: P,
      pos(id, m) {
        const p = P[id];
        if (!p || !p.alive || m.life !== p.life) return; // 부활 전의 옛 위치는 버림
        p.x = num(m.x, -30, 30); p.y = num(m.y, 0, 5); p.z = num(m.z, -30, 30);
        p.yaw = num(m.yaw, -1e6, 1e6); p.c = num(m.c, 0, 1);
        if (Number.isInteger(m.w) && m.w >= 0 && m.w <= KNIFE) p.w = m.w;
      },
      shot(id, m) {
        const p = P[id];
        if (!p || !p.alive || phase !== 'play') return;
        const knife = m.w === KNIFE, g = knife ? { rate: 0.55, n: 1, dmg: m.heavy ? 150 : 60 } : guns[m.w];
        if (!g) return;
        const gap = m.w === 7 ? 0.04 : g.rate * 0.6; // 7번은 점사 소총
        if (t - p.last < gap) return;
        p.last = t; p.safe = 0;
        if (!knife) p.shots++;
        emit({ type: 'shot', id, w: m.w, to: Array.isArray(m.to) ? m.to.slice(0, 3).map(v => num(v, -99, 99)) : null });
        let landed = false;
        (Array.isArray(m.hits) ? m.hits.slice(0, g.n) : []).forEach(h => {
          const v = h && P[h.id];
          if (!v || !v.alive || v.team === p.team || t < v.safe) return;
          if (knife ? Math.hypot(v.x - p.x, v.z - p.z) > 3.5 : !los(p, v)) return;
          if (!landed && !knife) { landed = true; p.hits++; }
          if (h.part === 'head') p.head++;
          const amount = knife ? g.dmg : h.part === 'head' ? Math.max(95, g.dmg * 4) : g.dmg * (h.part === 'leg' ? 0.7 : h.part === 'arm' ? 0.8 : 1);
          damage(p, v, amount, h.part);
        });
      },
      leave(id) { const p = P[id]; if (p) { p.ai = true; p.name += ' (나감)'; } },
      tick(dt) {
        if (phase === 'over') return;
        t += dt;
        if (phase === 'ready' && t >= READY) { phase = 'play'; t = 0; Object.values(P).forEach(p => { p.safe = 1.5; p.last = -9; }); }
        if (phase !== 'play') return;
        Object.values(P).forEach(p => { if (!p.alive && t >= p.back) spawn(p); });
        if (t >= LIMIT) finish();
      },
      snapshot() {
        const p = {};
        Object.values(P).forEach(q => { p[q.id] = [q.x, q.y, q.z, q.yaw, q.c, q.hp, q.alive ? 1 : 0, q.w, q.life, q.kills, q.deaths, Math.max(0, Math.ceil(q.back - t))]; });
        return { type: 'snap', phase, time: Math.ceil(phase === 'ready' ? READY - t : LIMIT - t), score, p };
      }
    };
  }
  root.Rules = { create };
  if (typeof module !== 'undefined') module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
