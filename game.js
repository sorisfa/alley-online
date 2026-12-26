/* 화면, 조작, 동기화 */
const Game = (() => {
  const keys = {}, pos = new T.Vector3(), ray = new T.Raycaster(), eye = new T.Raycaster(), fx = [];
  let net, isHost, myId, roster, rules, ticker, snap, chars = {}, active = false, onExit;
  Object.assign(window, { casting: 0, castQ: false, plant: 0, boost: false, slide: 0 });
  const KN = 15;
  let rec = 0, prim, side, slot, yaw, pitch, vy, grounded, crouch, cd, draw, reloading, kick, swing, stab, combo, trick, zoom, bob, shake, burst, life, hp, alive, hurtT, dirT, dirFrom, msgT, sent;
  Object.assign(window, { keys });
  const cur = () => slot === 2 ? knife : weapons[slot ? side : prim];
  window.cur = cur;
  const gunIndex = () => slot === 2 ? KN : slot ? side : prim;
  const say = (s, sec = 1.5) => { $('msg').textContent = s; msgT = sec; };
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
      line.textContent = `${nameOf(e.killer)} ${e.head ? '🎯' : '▶'} ${nameOf(e.victim)}`;
      line.className = teamOf(e.killer);
      $('feed').append(line); setTimeout(() => line.remove(), 4000);
      if (e.killer === myId) { const k = $('kill'); k.textContent = `💀 ${e.head ? '헤드샷 ' : ''}처치`; k.className = 'on'; setTimeout(() => k.className = '', 1500); snd(660, .2, .15, 'triangle'); setTimeout(() => snd(990, .35, .15, 'triangle'), 110); }
    } else if (e.type === 'over') result(e);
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
      weapons.forEach(w => w.ammo = w.max); reloading = 0;
    }
    for (const id in chars) {
      const d = s.p[id], c = chars[id], u = c.userData;
      if (u.life !== d[8]) { u.life = d[8]; c.position.set(d[0], d[1], d[2]); c.rotation.y = d[3] + Math.PI; u.rig.rotation.set(0, 0, 0); u.rig.position.y = 0; }
      u.to = d; u.bar.scale.x = Math.max(.001, d[5] / 100);
    }
    if (first && s.phase === 'play') { menu(false); say('시작! 화면을 클릭해 조준하세요. B는 무기 변경', 3); }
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
    if (!alive || snap.phase !== 'play' || !$('panel').hidden || cd > 0 || draw > 0 || reloading > 0) return;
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
    if (c === 'Fire') attack();
    if (c === 'Zoom') { if (slot === 2) attack(true); else if (reloading <= 0) zoom = !zoom; }
    if (c === 'Space' && grounded && alive) { vy = 6.2; grounded = false; }
  }

  function move(dt) {
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    const duck = keys.ControlLeft || keys.ControlRight || keys.KeyC;
    crouch += ((duck ? 1 : 0) - crouch) * Math.min(1, dt * 12);
    const speed = duck ? 2 : keys.ShiftLeft || keys.ShiftRight ? 2.4 : 5.5;
    const n = speed * dt / (Math.hypot(f, r) || 1), dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * n, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * n;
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
    if (alive && snap.phase === 'play' && $('panel').hidden) move(dt);
    cd -= dt; draw = Math.max(0, draw - dt); swing = Math.max(0, swing - dt); trick = Math.max(0, trick - dt); kick *= Math.pow(.001, dt * 3); hurtT -= dt; dirT -= dt; msgT -= dt;
    const w = cur();
    if (reloading > 0) { reloading -= dt; if (reloading <= 0) { w.ammo = w.max; snd(600, .1); } }
    if (keys.Fire && w.auto) attack();
    if (burst > 0 && cd < w.rate - .08 * (3 - burst)) { if (w.ammo && alive && reloading <= 0) shot(w); burst--; }
    if ((sent += dt) >= .05 && alive) { sent = 0; toHost({ type: 'pos', life, x: pos.x, y: pos.y, z: pos.z, yaw, c: crouch, w: gunIndex() }); }

    for (const id in chars) {
      const c = chars[id], u = c.userData, d = u.to; if (!d) continue;
      if (!d[6]) { ease(u.rig.rotation, 'x', -1.5, dt * .7); ease(u.rig.position, 'y', .15, dt * .7); continue; }
      const dx = d[0] - c.position.x, dz = d[2] - c.position.z, dist = Math.hypot(dx, dz), k = Math.min(1, dt * 14);
      c.position.x += dx * k; c.position.y += (d[1] - c.position.y) * k; c.position.z += dz * k;
      c.rotation.y = d[3] + Math.PI; u.bar.rotation.y = 0;
      const moving = dist > .08, sp = Math.min(5.5, dist * 14);
      pose(u, dt, moving, !moving || sp < 3, sp, d[4] > .5, now / 1000);
      if (moving && sp > 3 && (u.step -= dt) < 0) { u.step = .38; foot(c); }
    }
    for (let i = fx.length - 1; i >= 0; i--) if ((fx[i][1] -= dt) <= 0) { scene.remove(fx[i][0]); fx.splice(i, 1); }
    if (snow) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) - dt * 1.5; a.setY(i, y < 0 ? 15 : y); } a.needsUpdate = true; }

    shake *= Math.pow(.002, dt * 2); rec *= Math.pow(.02, dt * (keys.Fire ? .5 : 2));
    cam.fov += ((zoom && w.zoom ? w.zoom : 75) - cam.fov) * Math.min(1, dt * 12); cam.updateProjectionMatrix();
    const j = () => (Math.random() - .5) * shake;
    cam.position.set(pos.x + j(), (alive ? pos.y + 1.6 - crouch * .6 : .4) + j(), pos.z);
    cam.rotation.set(pitch + rec, yaw, alive ? 0 : .5, 'YXZ'); cam.updateMatrixWorld();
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
    $('hp').firstChild.style.width = hp + '%'; $('hp').lastChild.textContent = '체력 ' + hp;
    const me = snap.p[myId], time = snap.time;
    $('top').textContent = snap.phase === 'ready' ? `무기를 고르세요 ${time}` : `파랑 ${snap.score.blue} : ${snap.score.red} 빨강  |  ${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}  |  ${me[9]}처치 ${me[10]}사망`;
    $('ammo').textContent = w.name + (w.max ? ' ' + (reloading > 0 ? '재장전 중' : w.ammo + ' / ' + w.max) : '');
    $('msg').hidden = msgT <= 0 && alive;
    if (!alive) $('msg').textContent = `부활까지 ${me[11]}초 (B: 무기 변경)`;
    else if (msgT <= 0) $('msg').textContent = '';
    $('scope').hidden = !(zoom && w.zoom < 31); $('dot').hidden = !zoom; $('cross').hidden = zoom; $('hurt').hidden = hurtT <= 0;
    const de = $('dir'); de.style.opacity = Math.max(0, Math.min(1, dirT)); de.style.transform = `rotate(${rel(dirFrom[0], dirFrom[1])}rad)`;
    const mc = $('map').getContext('2d'), k = 130 / 62, mx = x => (x + 31) * k;
    mc.fillStyle = '#776f60'; mc.fillRect(0, 0, 130, 130);
    solids.forEach(s => { mc.fillStyle = '#' + s.c.toString(16); mc.fillRect(mx(s.x1), mx(s.z1), (s.x2 - s.x1) * k, (s.z2 - s.z1) * k); });
    mc.fillStyle = '#3af';
    for (const id in chars) if (teamOf(id) === teamOf(myId) && snap.p[id][6]) mc.fillRect(mx(chars[id].position.x) - 2, mx(chars[id].position.z) - 2, 5, 5);
    mc.save(); mc.translate(mx(pos.x), mx(pos.z)); mc.rotate(-yaw); mc.fillStyle = '#0ff'; mc.beginPath(); mc.moveTo(0, -6); mc.lineTo(4, 4); mc.lineTo(-4, 4); mc.fill(); mc.restore();
  }

  function start(options) {
    ({ net, isHost, myId, roster, onExit } = options);
    active = true; snap = null; life = -1; alive = true; hp = 100;
    prim = prim ?? 6; side = side ?? 0; slot = 0; yaw = pitch = vy = crouch = cd = draw = reloading = kick = swing = combo = trick = bob = shake = burst = hurtT = dirT = msgT = sent = 0;
    zoom = stab = false; rec = 0; grounded = true; dirFrom = [0, 0]; clear();
    load(+options.state.stage);
    Object.values(chars).forEach(c => scene.remove(c)); chars = {};
    roster.forEach((r, n) => {
      if (r.id === myId) return;
      const c = makeChar(n, r.team === 'blue' ? 0x2f7fe0 : 0xd9363e, r.team === 'blue' ? 0x1f5cab : 0xa8242b);
      c.userData.id = r.id; Object.assign(c.userData, { ph: 0, seed: n, kick: 0, hurt: 0, step: 0, life: -1, to: null });
      c.userData.bar.material.color.set(r.team === 'blue' ? 0x55aaff : 0xff5555);
      chars[r.id] = c;
    });
    $('game').hidden = false; menu(true); $('close').textContent = '무기 선택 완료';
    $('feed').replaceChildren();
    ren.setSize(innerWidth, innerHeight);
    if (isHost) {
      rules = Rules.create({ roster, guns: weapons.map(w => ({ rate: w.rate, dmg: w.dmg, n: w.n })), los, emit });
      /* 방장 창이 가려져도 심판이 돌도록 워커 타이머 사용 */
      let prev = performance.now();
      const step = () => { const now = performance.now(); rules.tick(Math.min((now - prev) / 1000, 1)); prev = now; emit(rules.snapshot()); };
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
    if (root && root.requestFullscreen && !document.fullscreenElement) root.requestFullscreen().then(() => navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyR', 'KeyB', 'ControlLeft', 'ControlRight'])).catch(() => {});
    try { const p = $('view').requestPointerLock(); p && p.catch(() => {}); } catch (_) {} };
  addEventListener('keydown', e => { if (!active) return; e.preventDefault(); if (!e.repeat) press(e.code); });
  addEventListener('keyup', e => keys[e.code] = 0);
  addEventListener('blur', clear);
  addEventListener('beforeunload', e => { if (active) { e.preventDefault(); e.returnValue = ''; } });
  $('view').addEventListener('mousedown', e => { if (!active) return; e.preventDefault(); if (!document.pointerLockElement) lock(); press(e.button === 2 ? 'Zoom' : 'Fire'); });
  $('view').addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('mouseup', () => keys.Fire = 0);
  addEventListener('mousemove', e => { if (!active || !alive || !(document.pointerLockElement || e.buttons)) return; const k = zoom ? cam.fov / 75 * .003 : .003; yaw -= e.movementX * k; pitch = Math.max(-1.3, Math.min(1.3, pitch - e.movementY * k)); });
  $('close').onclick = () => {
    if (snap && snap.phase === 'over') { if (isHost) press('Backquote'); return; }
    menu(false); lock();
  };
  addEventListener('resize', () => { for (const c of [cam, vc]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); } ren.setSize(innerWidth, innerHeight); });
  requestAnimationFrame(loop);

  return { start, stop, fromClient, handle, leave: id => rules && rules.leave(id), get active() { return active; }, press };
})();
