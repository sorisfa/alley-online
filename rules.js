/* 방장 PC에서만 돌아가는 심판: 체력, 명중, 라운드, 폭탄, 점수 */
(function (root) {
  const KNIFE = 15, GOAL = 30, DM_TIME = 480, ROUND = 90, FUSE = 30, BLAST = 17, PLANT = 2, DEFUSE = 7, WINS = 3;
  const X = [-18, -11, -4, 4, 11, 18];
  const SITES = [
    { A: [-22, -17], B: [22, -17], C: [0, -7] },
    { A: [-23, -16], B: [21, -20], C: [0, 1] },
    { A: [-23, -7], B: [23, -12], C: [0, -18] }];
  const other = t => (t === 'blue' ? 'red' : 'blue');

  function create({ roster, guns, los, emit, mode = 'dm', stage = 0 }) {
    const bombMode = mode === 'bomb', sites = SITES[stage], P = {};
    let clock = 0, fields = [], t = 0, phase = 'ready', round = 1, attack = 'blue', bomb = null, plant = null, defuse = null;
    const score = { blue: 0, red: 0 };

    function spawn(p) {
      const south = bombMode ? p.team === attack : p.team === 'blue';
      const spots = X.map(x => [x, south ? 26 : -27]);
      const gap = s => Math.min(999, ...Object.values(P).filter(q => q !== p && q.alive).map(q => Math.hypot(q.x - s[0], q.z - s[1])));
      const spot = spots.map(s => [s, gap(s) + Math.random()]).sort((a, b) => b[1] - a[1])[0][0];
      Object.assign(p, { x: spot[0], y: 0, z: spot[1], yaw: south ? 0 : Math.PI, c: 0, hp: 100, alive: true, safe: t + 1.5, use: false, last: -9, slow: 0, lastQ: -99 });
      p.life++;
    }
    roster.forEach(r => { P[r.id] = { id: r.id, name: r.name, team: r.team, ai: r.ai, w: 6, life: 0, alive: false, kills: 0, deaths: 0, head: 0, shots: 0, hits: 0, back: 0 }; });
    const all = () => Object.values(P);
    all().forEach(spawn);
    const num = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
    const fighting = () => phase === 'play' || phase === 'planted';

    function die(v, killer, head) {
      v.hp = 0; v.alive = false; v.use = false; v.back = t + 3; v.deaths++;
      if (killer) killer.kills++;
      emit({ type: 'kill', killer: killer ? killer.id : null, victim: v.id, head });
    }
    function damage(by, v, amount, part) {
      if (!v.alive) return;
      v.hp -= Math.round(amount);
      emit({ type: 'hit', id: v.id, by: by.id, part, amount: Math.round(amount), x: by.x, z: by.z });
      if (v.hp > 0) return;
      die(v, by, part === 'head');
      if (!bombMode && ++score[by.team] >= GOAL) finish();
    }
    function finish() {
      phase = 'over';
      const winner = score.blue === score.red ? 'draw' : score.blue > score.red ? 'blue' : 'red';
      emit({ type: 'over', winner, score, players: all().map(p => ({ name: p.name, team: p.team, ai: p.ai, kills: p.kills, deaths: p.deaths, head: p.head, shots: p.shots, hits: p.hits })) });
    }
    function endRound(team, reason) {
      if (!fighting()) return;
      score[team]++; phase = 'end'; t = 0; plant = defuse = null; fields = [];
      emit({ type: 'round', winner: team, reason, score });
    }
    function nextRound() {
      if (score.blue >= WINS || score.red >= WINS) return finish();
      round++; attack = round === 5 ? (Math.random() < .5 ? 'blue' : 'red') : other(attack);
      phase = 'ready'; t = 0; bomb = null;
      all().forEach(p => { p.alive = false; });
      all().forEach(spawn);
    }
    const inSite = p => Object.values(sites).some(([x, z]) => Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5);
    /* 사람이 있는 팀의 AI는 설치할 수 없음 */
    const canPlant = p => p.alive && p.team === attack && !bomb && inSite(p) && (!p.ai || !all().some(q => q.team === p.team && !q.ai));
    const canDefuse = p => p.alive && p.team !== attack && bomb && Math.hypot(p.x - bomb.x, p.z - bomb.z) < 2.2;

    /* 누르고 있는 한 사람의 진행도를 계산. 움직이면 처음부터 */
    function work(job, ok, dt) {
      const stay = job && P[job.id].use && ok(P[job.id]) && Math.hypot(P[job.id].x - job.x, P[job.id].z - job.z) < .6;
      if (stay) { job.p += dt; return job; }
      const who = all().filter(p => p.use && ok(p)).sort((a, b) => a.ai - b.ai)[0];
      return who ? { id: who.id, p: 0, x: who.x, z: who.z } : null;
    }
    function bombTick(dt) {
      const attackers = all().filter(p => p.alive && p.team === attack).length, defenders = all().filter(p => p.alive && p.team !== attack).length;
      if (!bomb) {
        plant = work(plant, canPlant, dt);
        if (plant && plant.p >= PLANT) {
          const p = P[plant.id];
          bomb = { x: p.x, y: p.y, z: p.z, left: FUSE }; plant = null; phase = 'planted'; p.use = false;
          emit({ type: 'planted', id: p.id });
        } else if (!defenders) endRound(attack, '수비팀 전멸');
        else if (!attackers) endRound(other(attack), '공격팀 전멸');
        else if (t >= ROUND) endRound(other(attack), '시간 초과');
        return;
      }
      defuse = work(defuse, canDefuse, dt);
      bomb.left -= dt;
      if (defuse && defuse.p >= DEFUSE) endRound(other(attack), '폭탄 해체');
      else if (bomb.left <= 0) {
        emit({ type: 'boom', x: bomb.x, z: bomb.z });
        all().forEach(p => { if (p.alive && Math.hypot(p.x - bomb.x, p.z - bomb.z) < BLAST) die(p, null, false); });
        endRound(attack, '폭탄 폭발');
        bomb = null;
      } else if (!defenders) endRound(attack, '수비팀 전멸');
    }

    return {
      players: P, sites, mode,
      get phase() { return phase; }, get attack() { return attack; }, get bomb() { return bomb; }, get round() { return round; },
      pos(id, m) {
        const p = P[id];
        if (!p || !p.alive || m.life !== p.life) return; // 부활 전의 옛 위치는 버림
        p.use = !!m.use && fighting();
        if (phase === 'ready' || phase === 'end') return;
        p.x = num(m.x, -30, 30); p.y = num(m.y, 0, 5); p.z = num(m.z, -30, 30);
        p.yaw = num(m.yaw, -1e6, 1e6); p.c = num(m.c, 0, 1);
        if (Number.isInteger(m.w) && m.w >= 0 && m.w <= KNIFE) p.w = m.w;
      },
      shot(id, m) {
        const p = P[id];
        if (!p || !p.alive || !fighting()) return;
        const knife = m.w === KNIFE, g = knife ? { rate: .55, n: 1, dmg: m.heavy ? 150 : 60 } : guns[m.w];
        if (!g) return;
        if (t - p.last < (m.w === 7 ? .04 : g.rate * .6) && t >= p.last) return; // 7번은 점사 소총
        p.last = t; p.safe = 0;
        if (!knife) p.shots++;
        emit({ type: 'shot', id, w: m.w, to: Array.isArray(m.to) ? m.to.slice(0, 3).map(v => num(v, -99, 99)) : null });
        let landed = false;
        (Array.isArray(m.hits) ? m.hits.slice(0, g.n) : []).forEach(h => {
          const v = h && P[h.id];
          if (!v || !v.alive || v.team === p.team || t < v.safe || !fighting()) return;
          if (knife ? Math.hypot(v.x - p.x, v.z - p.z) > 3.5 : !los(p, v)) return;
          if (!landed && !knife) { landed = true; p.hits++; }
          if (h.part === 'head') p.head++;
          damage(p, v, knife ? g.dmg : h.part === 'head' ? Math.max(95, g.dmg * 4) : g.dmg * (h.part === 'leg' ? .7 : h.part === 'arm' ? .8 : 1), h.part);
        });
      },
      /* Q 감속 장판: 2초 뒤 터지며 범위 안의 모두가 4초간 느려짐 */
      q(id, m) {
        const p = P[id];
        if (!p || !p.alive || !fighting() || clock - p.lastQ < 7.5) return;
        const x = num(m.x, -30, 30), z = num(m.z, -30, 30);
        if (Math.hypot(x - p.x, z - p.z) > 50) return;
        p.lastQ = clock; fields.push({ id, x, z, t: 2 }); emit({ type: 'field', x, z });
      },
      leave(id) { const p = P[id]; if (p) { p.ai = true; p.use = false; p.name += ' (나감)'; } },
      tick(dt) {
        if (phase === 'over') return;
        t += dt; clock += dt;
        all().forEach(p => { p.slow = Math.max(0, p.slow - dt); });
        fields = fields.filter(f => {
          if ((f.t -= dt) > 0) return true;
          if (!fighting()) return false;
          const ids = [];
          all().forEach(p => {
            if (!p.alive || Math.hypot(p.x - f.x, p.z - f.z) >= 4) return;
            p.slow = 4; ids.push(p.id);
            if (P[f.id].team !== p.team) damage(P[f.id], p, 20, 'body');
          });
          emit({ type: 'qboom', x: f.x, z: f.z, ids });
          return false;
        });
        if (phase === 'ready') {
          if (t >= (round === 1 ? 10 : 7)) { phase = 'play'; t = 0; all().forEach(p => { p.safe = 1.5; p.last = -9; }); }
        } else if (phase === 'end') { if (t >= 5) nextRound(); }
        else if (bombMode) bombTick(dt);
        else {
          all().forEach(p => { if (!p.alive && t >= p.back) spawn(p); });
          if (t >= DM_TIME) finish();
        }
      },
      snapshot() {
        const p = {};
        all().forEach(q => { p[q.id] = [q.x, q.y, q.z, q.yaw, q.c, q.hp, q.alive ? 1 : 0, q.w, q.life, q.kills, q.deaths, Math.max(0, Math.ceil(q.back - t)), q.slow > 0 ? 1 : 0]; });
        const time = phase === 'ready' ? (round === 1 ? 10 : 7) - t : phase === 'planted' ? bomb.left : (bombMode ? ROUND : DM_TIME) - t;
        const job = j => j && { id: j.id, p: j.p };
        return { type: 'snap', mode, phase, round, attack, time: Math.max(0, Math.ceil(time)), score, p, bomb, plant: job(plant), defuse: job(defuse) };
      }
    };
  }
  root.Rules = { create, BLAST };
  if (typeof module !== 'undefined') module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
