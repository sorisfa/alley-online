/* 화면, 조작, 동기화 */
const Game = (() => {
  const keys = {}, pos = new T.Vector3(), ray = new T.Raycaster(), eye = new T.Raycaster(), fx = [];
  let proj = null, qcd = 0, slowT = 0, blindT = 0, gauge = 100, slideT = 0, slideCd = 0, sdx = 0, sdz = 0, ai, bombMesh, mode, spec = 0, watching = null, beep = -1, net, isHost, myId, roster, rules, ticker, snap, chars = {}, active = false, onExit;
  Object.assign(window, { casting: 0, castQ: false, plant: 0, boost: false, slide: 0 });
  const KN = 15;
  let rec = 0, prim, side, slot, yaw, pitch, vy, grounded, crouch, cd, draw, reloading, kick, swing, stab, combo, trick, zoom, bob, shake, burst, life, hp, alive, hurtT, dirT, dirFrom, msgT, sent;
  Object.assign(window, { keys });
  const cur = () => slot === 2 ? knife : weapons[slot ? side : prim];
  window.cur = cur;
  const gunIndex = () => slot === 2 ? KN : slot ? side : prim;
  const say = (s, sec = 1.5) => { $('msg').textContent = s; msgT = sec; };
  const fighting = () => snap && (snap.phase === 'play' || snap.phase === 'planted');
  const clear = () => { for (const k in keys) keys[k] = 0; };
  const rel = (x, z) => { const dx = x - pos.x, dz = z - pos.z; return Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw)); };
  const nameOf = id => (roster.find(r => r.id === id) || {}).name || '?';
  const teamOf = id => (roster.find(r => r.id === id) || {}).team;

  function beam(from, to, color, thick) {
    const len = from.distanceTo(to), m = glow(new T.BoxGeometry(thick, thick, len), color);
    m.position.copy(from).lerp(to, .5); m.lookAt(to); scene.add(m); fx.push([m, .08]);
  }
  /* 방장이 벽 너머 명중을 거르는 검사 */
  function los(a, b) {
    const from = new T.Vector3(a.x, a.y + 1.6 - a.c * .6, a.z);
    return [1.75, 1.2, .5].some(h => {
      const d = new T.Vector3(b.x, b.y + h, b.z).sub(from), len = d.length();
      eye.set(from, d.normalize()); eye.far = len;
      return !eye.intersectObjects(walls).length;
    });
  }

  function loadout() {
    $('guns').replaceChildren(...weapons.map((w, i) => {
      const b = document.createElement('button');
      b.append(pic(i), `${i < 4 ? '2' : '1'}번 ${w.name}`);
      if (i === prim || i === side) b.className = 'on';
      b.onclick = () => { if (i < 4) side = i; else prim = i; loadout(); };
      return b;
    }), ...['발리송', '곡선 칼'].map(n => {
      const b = document.createElement('button');
      b.textContent = '3번 ' + n;
      if (n === knifeType) b.className = 'on';
      b.onclick = () => { knifeType = n; loadout(); };
      return b;
    }));
  }
  function menu(open) {
    $('panel').hidden = !open;
    if (open) { clear(); document.exitPointerLock && document.exitPointerLock(); loadout(); $('result').replaceChildren(); $('close').textContent = '닫고 계속하기'; }
  }

  function toHost(m) { if (isHost) fromClient(m, myId); else net.toHost(m); }
  function fromClient(m, id) {
    if (!rules) return;
    if (m.type === 'pos') rules.pos(id, m);
    if (m.type === 'shot') rules.shot(id, m);
    if (m.type === 'q') rules.q(id, m);
  }
  function emit(e) { net.broadcast(e); handle(e); }

  function handle(e) {
    if (!active) return;
    if (e.type === 'snap') apply(e);
    else if (e.type === 'shot' && e.id !== myId) {
      const c = chars[e.id]; if (!c) return;
      c.userData.kick = 1;
      const d = Math.hypot(c.position.x - pos.x, c.position.z - pos.z);
      if (e.w !== KN) { snd(FX[e.w][5], .12, Math.max(.01, .12 * (1 - d / 60)), 'sawtooth'); if (e.to) beam(new T.Vector3(c.position.x, c.position.y + 1.4, c.position.z), new T.Vector3(...e.to), FX[e.w][3], .015); }
    } else if (e.type === 'hit') {
      if (e.id === myId) { hurtT = .25; dirT = 1.2; dirFrom = [e.x, e.z]; shake = Math.max(shake, .05); }
      else if (chars[e.id]) chars[e.id].userData.hurt = 1;
      if (e.by === myId) { say(`${{ head: '머리', body: '몸통', arm: '팔', leg: '다리' }[e.part] || ''} -${e.amount}`, .7); snd(e.part === 'head' ? 1800 : 900, .07); }
    } else if (e.type === 'kill') {
      const line = document.createElement('div');
      line.textContent = `${e.killer ? nameOf(e.killer) : '💣 폭탄'} ${e.head ? '🎯' : '▶'} ${nameOf(e.victim)}`;
      line.className = teamOf(e.killer) || 'red';
      $('feed').append(line); setTimeout(() => line.remove(), 4000);
      if (e.killer === myId) { const k = $('kill'); k.textContent = `💀 ${e.head ? '헤드샷 ' : ''}처치`; k.className = 'on'; setTimeout(() => k.className = '', 1500); snd(660, .2, .15, 'triangle'); setTimeout(() => snd(990, .35, .15, 'triangle'), 110); }
    } else if (e.type === 'field') { disc(e.x, e.z, .4, 2); snd(250, .2, .1, 'sine'); }
    else if (e.type === 'qboom') { disc(e.x, e.z, .85, .5); snd(90, .6, .3, 'sawtooth'); if (e.ids.includes(myId)) slowT = blindT = 4; }
    else if (e.type === 'planted') { say('폭탄이 설치됐어요! 30초', 3); snd(400, .5, .2); }
    else if (e.type === 'boom') boom(e);
    else if (e.type === 'round') say(`${e.winner === 'blue' ? '파랑' : '빨강'} 팀 승리 (${e.reason})  ${e.score.blue} : ${e.score.red}`, 5);
    else if (e.type === 'over') result(e);
    else if (e.type === 'tolobby') stop(true);
  }

  function result(e) {
    menu(true); $('guns').replaceChildren();
    const table = document.createElement('table');
    const row = cells => { const tr = table.insertRow(); cells.forEach(c => tr.insertCell().textContent = c); };
    row(['이름', '팀', '처치', '사망', '헤드샷', '명중률']);
    e.players.forEach(p => row([p.name, p.team === 'blue' ? '파랑' : '빨강', p.kills, p.deaths, p.head, p.shots ? Math.round(p.hits / p.shots * 100) + '%' : '-']));
    const title = document.createElement('h2');
    title.textContent = `${e.winner === 'draw' ? '무승부' : e.winner === 'blue' ? '파랑 팀 승리' : '빨강 팀 승리'}  ${e.score.blue} : ${e.score.red}`;
    $('result').append(title, table);
    $('close').textContent = isHost ? '모두 대기실로' : '방장이 대기실로 옮길 때까지 기다려 주세요';
    snap.phase = 'over';
  }

  function apply(s) {
    if (snap && snap.phase === 'over') return;
    const first = !snap || snap.phase !== s.phase;
    snap = s;
    const me = s.p[myId]; if (!me) return;
    hp = me[5];
    if (alive && !me[6]) { zoom = false; reloading = burst = 0; }
    alive = !!me[6];
    if (me[8] !== life) {
      life = me[8]; pos.set(me[0], 0, me[2]); yaw = me[3]; pitch = vy = 0; slot = 0; draw = .35;
      weapons.forEach(w => w.ammo = w.max); reloading = 0; qcd = slowT = blindT = 0; if (proj) { drop(proj.m); proj = null; } gauge = 100; slideT = slideCd = 0; window.boost = false; window.casting = 0;
    }
    if (s.bomb && !bombMesh) {
      bombMesh = new T.Group(); box(bombMesh, .6, .25, .4, 0x394048, 0, .13, 0);
      const lamp = glow(new T.SphereGeometry(.1), 0xff2020); lamp.position.y = .34; bombMesh.add(lamp); bombMesh.userData.lamp = lamp;
      const ring = glow(new T.RingGeometry(Rules.BLAST - .3, Rules.BLAST, 72), 0xff2020, .8); ring.rotation.x = -Math.PI / 2; ring.position.y = .08; bombMesh.add(ring);
      bombMesh.position.set(s.bomb.x, s.bomb.y, s.bomb.z); scene.add(bombMesh); beep = -1;
    } else if (!s.bomb && bombMesh) { drop(bombMesh); bombMesh = null; }
    if (s.bomb && s.time !== beep) { beep = s.time; snd(1500, .09); }
    const job = [s.plant, s.defuse].find(j => j && j.id === myId);
    window.plant = job ? job.p + .01 : 0;
    if (first && s.mode === 'bomb' && s.phase === 'ready') say(`${s.round}라운드: ${s.attack === teamOf(myId) ? '공격 (A·B·C에서 4를 길게)' : '수비'}`, 6);
    for (const id in chars) {
      const d = s.p[id], c = chars[id], u = c.userData;
      if (u.life !== d[8]) { u.life = d[8]; c.position.set(d[0], d[1], d[2]); c.rotation.y = d[3] + Math.PI; u.rig.rotation.set(0, 0, 0); u.rig.position.y = 0; }
      u.to = d; u.body.material.color.set(d[12] ? 0x8a4dff : u.shirt); u.bar.scale.x = Math.max(.001, d[5] / 100);
    }
    if (first && s.phase === 'play') { menu(false); say('시작! 화면을 클릭해 조준하세요. B는 무기 변경', 3); }
  }

  function boom(e) {
    const s = glow(new T.SphereGeometry(Rules.BLAST, 24, 16), 0xff8c1a, .45); s.position.set(e.x, 0, e.z); scene.add(s); fx.push([s, 1]);
    snd(70, 1.4, .45, 'sawtooth'); shake = .35;
  }

  function disc(x, z, opacity, life) {
    const d = glow(new T.CircleGeometry(4, 32), 0x7a3cff, opacity); d.rotation.x = -Math.PI / 2; d.position.set(x, .07, z); scene.add(d); fx.push([d, life]);
  }
  /* 던진 구슬이 벽이나 바닥에 닿으면 그 자리를 방장에게 알림 */
  function fly(dt) {
    const m = proj.m, v = proj.v; v.y -= 5 * dt;
    const step = v.clone().multiplyScalar(dt), len = step.length();
    eye.set(m.position, step.clone().normalize()); eye.far = len;
    const h = eye.intersectObjects(walls)[0];
    if (!h && m.position.y > .1 && Math.abs(m.position.x) < 30 && Math.abs(m.position.z) < 30) return m.position.add(step);
    const q = h ? h.point.clone().addScaledVector(v.clone().normalize(), -.3) : m.position;
    toHost({ type: 'q', x: q.x, z: q.z }); drop(m); proj = null;
  }

  function reload() { const w = cur(); if (w.max && w.ammo < w.max && reloading <= 0) { reloading = w.rt; zoom = false; snd(300, .15); } }
  const partList = () => Object.entries(chars).filter(([id]) => snap.p[id][6] && teamOf(id) !== teamOf(myId)).flatMap(([id, c]) => c.userData.parts);

  function shot(w) {
    const i = weapons.indexOf(w), [up, sway, sh, col, fl, freq] = FX[i];
    w.ammo--; kick = 1; shake = sh * .3; snd(freq, .12, .16, 'sawtooth'); w.flash.scale.setScalar(fl);
    const targets = walls.concat(partList()), hits = [];
    let to = null;
    for (let k = 0; k < w.n; k++) {
      const s = w.spread * .7 * (zoom ? .3 : 1) * (crouch > .5 ? .6 : 1) + (zoom || w.n > 1 ? 0 : w.zoom < 31 ? .06 : 0);
      ray.setFromCamera({ x: (Math.random() - .5) * s * 2, y: (Math.random() - .5) * s * 2 }, cam);
      const h = ray.intersectObjects(targets)[0]; if (!h) continue;
      beam(cam.localToWorld(new T.Vector3(zoom ? 0 : .12, -.12, -.8)), h.point, col, i === 11 || i === 12 ? .05 : .008);
      to = h.point.toArray();
      const u = h.object.userData;
      if (u.bot) hits.push({ id: u.bot.userData.id, part: u.part });
    }
    toHost({ type: 'shot', w: i, hits, to });
    rec = Math.min(.09, rec + up * .35 * (zoom ? .5 : 1) * (crouch > .5 ? .6 : 1)); yaw += sway * .25 * (Math.random() < .5 ? -1 : 1);
  }
  function attack(heavy) {
    const w = cur();
    if (!alive || !fighting() || !$('panel').hidden || cd > 0 || draw > 0 || reloading > 0) return;
    if (!w.max) {
      cd = heavy ? .9 : w.rate; stab = heavy; swing = .45; combo ^= 1; shake = .03; snd(heavy ? 350 : 650, .2, .1, 'sawtooth');
      const f = cam.getWorldDirection(new T.Vector3()); f.y = 0; f.normalize();
      const hit = Object.entries(chars).find(([id, c]) => { const d = c.position.clone().sub(pos); d.y = 0; return snap.p[id][6] && teamOf(id) !== teamOf(myId) && d.length() < 2.8 && d.normalize().dot(f) > .5; });
      return toHost({ type: 'shot', w: KN, heavy: !!heavy, hits: hit ? [{ id: hit[0], part: 'body' }] : [] });
    }
    if (!w.ammo) return reload();
    cd = w.rate; shot(w); if (weapons.indexOf(w) === 7) burst = 2;
  }

  function press(c) {
    if (!active) return;
    if (c === 'Backquote') { if (isHost) { net.broadcast({ type: 'tolobby' }); stop(true); } else { stop(false); net.leave(); } return; }
    if (snap && snap.phase === 'over') return;
    if (c === 'KeyB') return menu($('panel').hidden);
    keys[c] = 1;
    const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[c];
    if (n === 2) trick = 1.2;
    if (n !== undefined && n !== slot) { slot = n; draw = .35; reloading = swing = burst = 0; zoom = false; }
    if (c === 'KeyR') reload();
    if (c === 'KeyE' && alive && fighting() && !window.casting && (window.boost || gauge > 2)) { window.boost = !window.boost; window.casting = .6; window.castQ = false; zoom = false; snd(window.boost ? 700 : 300, .3, .1, 'sine'); }
    if (c === 'KeyQ' && alive && fighting() && qcd <= 0 && !proj && !window.casting && $('panel').hidden) {
      qcd = 8; window.casting = .7; window.castQ = true; zoom = false; reloading = burst = 0;
      const d = cam.getWorldDirection(new T.Vector3()), m = glow(new T.SphereGeometry(.22), 0x9b5cff);
      m.position.copy(cam.position).addScaledVector(d, .6); scene.add(m); proj = { m, v: d.multiplyScalar(24) }; snd(400, .3, .1, 'sine');
    }
    if ((c === 'ShiftLeft' || c === 'ShiftRight') && window.boost && slideCd <= 0 && grounded && alive && fighting()) {
      const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), l = Math.hypot(f, r);
      if (l) { sdx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) / l; sdz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) / l; slideT = .7; slideCd = 20; shake = .04; snd(200, .6, .15, 'sawtooth'); }
    }
    if (c === 'Fire') attack();
    if (c === 'Zoom') { if (slot === 2) attack(true); else if (reloading <= 0) zoom = !zoom; }
    if (c === 'Space' && grounded && alive) { vy = 6.2; grounded = false; }
  }

  function move(dt) {
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const duck = keys.ControlLeft || keys.ControlRight || keys.KeyC || slideT > 0;
    crouch += ((duck ? 1 : 0) - crouch) * Math.min(1, dt * 12);
    const speed = (duck ? 2 : window.boost ? 9 : keys.ShiftLeft || keys.ShiftRight ? 2.4 : 5.5) * (slowT > 0 ? .45 : 1);
    const n = speed * dt / (Math.hypot(f, r) || 1), v = (9 + slideT * 10) * dt;
    const dx = slideT > 0 ? sdx * v : (-Math.sin(yaw) * f + Math.cos(yaw) * r) * n, dz = slideT > 0 ? sdz * v : (-Math.cos(yaw) * f - Math.sin(yaw) * r) * n;
    const over = (s, x, z) => x + .4 > s.x1 && x - .4 < s.x2 && z + .4 > s.z1 && z - .4 < s.z2;
    const free = (x, z) => !solids.some(s => s.h > pos.y + .05 && over(s, x, z));
    if (free(pos.x + dx, pos.z)) pos.x += dx;
    if (free(pos.x, pos.z + dz)) pos.z += dz;
    const floorY = Math.max(0, ...solids.filter(s => over(s, pos.x, pos.z) && s.h <= pos.y + .06).map(s => s.h));
    vy -= 17 * dt; pos.y += vy * dt; grounded = pos.y <= floorY; if (grounded) { pos.y = floorY; vy = 0; }
    if ((f || r) && grounded) bob += dt * speed * 1.7;
  }

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if (!active || !snap) return;
    if (alive && fighting() && $('panel').hidden && !window.plant) move(dt);
    cd -= dt; draw = Math.max(0, draw - dt); swing = Math.max(0, swing - dt); trick = Math.max(0, trick - dt); kick *= Math.pow(.001, dt * 3); hurtT -= dt; dirT -= dt; msgT -= dt;
    const w = cur();
    slideT = Math.max(0, slideT - dt); slideCd -= dt; window.slide = slideT; window.casting = Math.max(0, window.casting - dt);
    if (snap.phase !== 'ready') gauge = Math.max(0, Math.min(100, gauge + (window.boost ? -4 : 4) * dt));
    if (!gauge || !alive) window.boost = false;
    qcd -= dt; slowT -= dt; blindT -= dt; if (!alive) slowT = blindT = 0;
    if (proj) fly(dt);
    if (reloading > 0) { reloading -= dt; if (reloading <= 0) { w.ammo = w.max; snd(600, .1); } }
    if (keys.Fire && w.auto) attack();
    if (burst > 0 && cd < w.rate - .08 * (3 - burst)) { if (w.ammo && alive && reloading <= 0) shot(w); burst--; }
    if ((sent += dt) >= .05 && alive) { sent = 0; toHost({ type: 'pos', life, x: pos.x, y: pos.y, z: pos.z, yaw, c: crouch, w: gunIndex(), use: !!(keys.Digit4 || keys.Numpad4) }); }

    for (const id in chars) {
      const c = chars[id], u = c.userData, d = u.to; if (!d) continue;
      c.visible = id !== watching;
      if (!d[6]) { ease(u.rig.rotation, 'x', -1.5, dt * .7); ease(u.rig.position, 'y', .15, dt * .7); continue; }
      const dx = d[0] - c.position.x, dz = d[2] - c.position.z, dist = Math.hypot(dx, dz), k = Math.min(1, dt * 14);
      c.position.x += dx * k; c.position.y += (d[1] - c.position.y) * k; c.position.z += dz * k;
      c.rotation.y = d[3] + Math.PI; u.bar.rotation.y = 0;
      const moving = dist > .08, sp = Math.min(5.5, dist * 14);
      pose(u, dt, moving, !moving || sp < 3, sp, d[4] > .5, now / 1000);
      if (moving && sp > 2 && (u.step -= dt) < 0) { u.step = .38; foot(c); }
    }
    for (let i = fx.length - 1; i >= 0; i--) if ((fx[i][1] -= dt) <= 0) { drop(fx[i][0]); fx.splice(i, 1); }
    if (snow) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) - dt * 1.5; a.setY(i, y < 0 ? 15 : y); } a.needsUpdate = true; }

    shake *= Math.pow(.002, dt * 2); rec *= Math.pow(.02, dt * (keys.Fire ? .5 : 2));
    cam.fov += ((zoom && w.zoom ? w.zoom : window.boost ? 84 : 75) - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix();
    const j = () => (Math.random() - .5) * shake;
    const running = window.boost && alive && grounded && (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD);
    cam.position.set(pos.x + j(), (alive ? pos.y + 1.6 - crouch * .6 + (running ? Math.sin(bob) * .09 : 0) : .4) + j(), pos.z);
    $('speed').style.opacity = running || slideT > 0 ? .8 : 0; $('speed').style.transform = `rotate(${Math.random() * 8}deg)`;
    cam.rotation.set(pitch + rec, yaw, alive ? (slideT > 0 ? .12 : running ? Math.sin(bob / 2) * .015 : 0) : .5, 'YXZ');
    watching = null;
    if (!alive && mode === 'bomb') {
      const mates = Object.keys(chars).filter(id => teamOf(id) === teamOf(myId) && snap.p[id][6]);
      if (mates.length) {
        watching = mates[spec % mates.length];
        const c = chars[watching];
        cam.position.set(c.position.x, c.position.y + 1.65, c.position.z); cam.rotation.set(0, c.rotation.y - Math.PI, 0, 'YXZ');
      }
    }
    cam.updateMatrixWorld();
    Object.assign(window, { grounded, crouch, bob, draw, reloading, kick, swing, stab, combo, trick, zoom });
    viewmodel(); ren.clear(); ren.render(scene, cam); ren.clearDepth(); if (alive) ren.render(vs, vc);
    hud(w);
  }

  function foot(c) {
    const d = Math.hypot(c.position.x - pos.x, c.position.z - pos.z);
    if (d > 20 || !ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(), t = ac.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + .1);
    g.gain.setValueAtTime(.45 * (1 - d / 20), t); g.gain.exponentialRampToValueAtTime(.001, t + .12);
    p.pan.value = Math.sin(rel(c.position.x, c.position.z)); o.connect(g); g.connect(p); p.connect(ac.destination); o.start(); o.stop(t + .12);
  }

  function hud(w) {
    $('edge').hidden = !window.boost; $('blind').hidden = blindT <= 0; $('eg').firstChild.style.width = gauge + '%';
    $('eg').lastChild.textContent = `${window.boost ? '⚡ 가속 중' : 'E 가속'}  |  Q ${qcd > 0 ? Math.ceil(qcd) + '초' : '준비'}  |  슬라이딩 ${slideCd > 0 ? Math.ceil(slideCd) + '초' : '준비'}`;
    $('hp').firstChild.style.width = hp + '%'; $('hp').lastChild.textContent = '체력 ' + hp;
    const me = snap.p[myId], time = snap.time;
    const role = mode === 'bomb' ? `${snap.round}R ${snap.attack === teamOf(myId) ? '공격' : '수비'}  |  ` : '';
    $('top').textContent = `${role}파랑 ${snap.score.blue} : ${snap.score.red} 빨강  |  ${snap.phase === 'ready' ? '준비 ' : snap.phase === 'planted' ? '💣 ' : ''}${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}  |  ${me[9]}처치 ${me[10]}사망`;
    $('ammo').textContent = w.name + (w.max ? ' ' + (reloading > 0 ? '재장전 중' : w.ammo + ' / ' + w.max) : '');
    $('msg').hidden = msgT <= 0 && alive;
    const act = [[snap.plant, '설치', 2], [snap.defuse, '해체', 7]].find(a => a[0]);
    const mine = act && act[0].id === myId;
    if (mine || (act && msgT <= 0)) { $('msg').hidden = false; $('msg').textContent = `${mine ? '' : teamOf(act[0].id) === teamOf(myId) ? '아군 ' : '⚠ 적이 '}${act[1]} 중 ${Math.min(100, Math.round(act[0].p / act[2] * 100))}%`; }
    else if (!alive && msgT <= 0) $('msg').textContent = mode === 'bomb' ? (watching ? `${nameOf(watching)} 시점 (클릭: 다음 사람)` : '라운드가 끝날 때까지 기다려 주세요') : `부활까지 ${me[11]}초 (B: 무기 변경)`;
    else if (msgT <= 0) $('msg').textContent = '';
    $('scope').hidden = !(zoom && w.zoom < 31); $('dot').hidden = !zoom; $('cross').hidden = zoom; $('hurt').hidden = hurtT <= 0;
    const de = $('dir'); de.style.opacity = Math.max(0, Math.min(1, dirT)); de.style.transform = `rotate(${rel(dirFrom[0], dirFrom[1])}rad)`;
    const mc = $('map').getContext('2d'), k = 130 / 62, mx = x => (x + 31) * k;
    mc.fillStyle = '#776f60'; mc.fillRect(0, 0, 130, 130);
    solids.forEach(s => { mc.fillStyle = '#' + s.c.toString(16); mc.fillRect(mx(s.x1), mx(s.z1), (s.x2 - s.x1) * k, (s.z2 - s.z1) * k); });
    mc.fillStyle = '#3af';
    for (const id in chars) if (teamOf(id) === teamOf(myId) && snap.p[id][6]) mc.fillRect(mx(chars[id].position.x) - 2, mx(chars[id].position.z) - 2, 5, 5);
    if (snap.bomb) { mc.fillStyle = '#f22'; mc.fillText('💣', mx(snap.bomb.x) - 6, mx(snap.bomb.z) + 4); }
    else { mc.fillStyle = '#fff'; for (const n in sites) mc.fillText(n, mx(sites[n][0]) - 4, mx(sites[n][1]) + 4); }
    mc.save(); mc.translate(mx(pos.x), mx(pos.z)); mc.rotate(-yaw); mc.fillStyle = '#0ff'; mc.beginPath(); mc.moveTo(0, -6); mc.lineTo(4, 4); mc.lineTo(-4, 4); mc.fill(); mc.restore();
  }

  function start(options) {
    ({ net, isHost, myId, roster, onExit } = options);
    active = true; snap = null; life = -1; alive = true; hp = 100;
    prim = prim ?? 6; side = side ?? 0; slot = 0; yaw = pitch = vy = crouch = cd = draw = reloading = kick = swing = combo = trick = bob = shake = burst = hurtT = dirT = msgT = sent = 0;
    zoom = stab = false; rec = 0; grounded = true; dirFrom = [0, 0]; clear();
    load(+options.state.stage); mode = options.state.mode; spec = 0; watching = null;
    if (bombMesh) drop(bombMesh); bombMesh = null;
    Object.values(chars).forEach(c => drop(c)); chars = {};
    roster.forEach((r, n) => {
      if (r.id === myId) return;
      const c = makeChar(n, r.team === 'blue' ? 0x2f7fe0 : 0xd9363e, r.team === 'blue' ? 0x1f5cab : 0xa8242b);
      c.userData.id = r.id; c.userData.shirt = r.team === 'blue' ? 0x2f7fe0 : 0xd9363e; Object.assign(c.userData, { ph: 0, seed: n, kick: 0, hurt: 0, step: 0, life: -1, to: null });
      c.userData.bar.material.color.set(r.team === 'blue' ? 0x55aaff : 0xff5555);
      chars[r.id] = c;
    });
    $('game').hidden = false; menu(true); $('close').textContent = '무기 선택 완료';
    $('feed').replaceChildren(); fx.splice(0).forEach(f => drop(f[0])); if (proj) { drop(proj.m); proj = null; }
    ren.setSize(innerWidth, innerHeight);
    if (isHost) {
      rules = Rules.create({ roster, guns: weapons.map(w => ({ rate: w.rate, dmg: w.dmg, n: w.n })), los, emit, mode, stage: +options.state.stage });
      ai = Bots.create({ rules, los, level: options.state.level });
      /* 방장 창이 가려져도 심판이 돌도록 워커 타이머 사용 */
      let prev = performance.now();
      const step = () => { const now = performance.now(); const dt = Math.min((now - prev) / 1000, 1); ai.tick(dt); rules.tick(dt); prev = now; emit(rules.snapshot()); };
      try { ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)']))); ticker.onmessage = step; }
      catch (_) { const id = setInterval(step, 50); ticker = { terminate: () => clearInterval(id) }; }
    }
  }
  function stop(toLobby) {
    if (!active) return;
    active = false; if (ticker) ticker.terminate(); ticker = rules = null; clear();
    document.exitPointerLock && document.exitPointerLock();
    $('game').hidden = true;
    if (toLobby && onExit) onExit();
  }

  const lock = () => {
    /* 전체 화면 + 키보드 잠금(크롬·엣지)이면 Ctrl+W로 창이 닫히지 않음 */
    const root = document.documentElement;
    if (root && root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen().then(() => navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyR', 'KeyB', 'KeyE', 'KeyQ', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'ControlLeft', 'ControlRight'])).catch(() => {});
    try { const p = $('view').requestPointerLock(); p && p.catch(() => {}); } catch (_) {} };
  addEventListener('keydown', e => { if (!active || e.code === 'F5' || e.code === 'F12') return; e.preventDefault(); if (!e.repeat) press(e.code); });
  addEventListener('keyup', e => keys[e.code] = 0);
  addEventListener('blur', clear);
  addEventListener('beforeunload', e => { if (active) { e.preventDefault(); e.returnValue = ''; } });
  $('view').addEventListener('mousedown', e => { if (!active) return; e.preventDefault(); if (!document.pointerLockElement) lock(); if (!alive) spec++; press(e.button === 2 ? 'Zoom' : 'Fire'); });
  $('view').addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mouseup', () => keys.Fire = 0);
  addEventListener('mousemove', e => { if (!active || !alive || !(document.pointerLockElement || e.buttons)) return; const k = zoom ? cam.fov / 75 * .003 : .003; yaw -= e.movementX * k; pitch = Math.max(-1.3, Math.min(1.3, pitch - e.movementY * k)); });
  $('close').onclick = () => {
    if (snap && snap.phase === 'over') { if (isHost) press('Backquote'); return; }
    menu(false); lock();
  };
  addEventListener('resize', () => { for (const c of [cam, vc]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); } ren.setSize(innerWidth, innerHeight); });
  /* 그래픽 장치가 끊기면 까만 화면 대신 안내를 띄움 */
  if (ren.domElement.addEventListener) {
    ren.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); $('lost').hidden = false; console.error('CloBomb: 그래픽 연결 끊김', new Date().toLocaleTimeString()); });
    ren.domElement.addEventListener('webglcontextrestored', () => { $('lost').hidden = true; });
  }
  requestAnimationFrame(loop);

  return { start, stop, fromClient, handle, leave: id => rules && rules.leave(id), get active() { return active; }, press };
})();
