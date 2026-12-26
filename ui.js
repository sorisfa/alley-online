(function () {
  const $ = id => document.getElementById(id);
  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  const status = text => { $('status').textContent = text; };
  const busy = on => { $('create').disabled = $('join').disabled = on; };
  if (!window.Peer) { status('PeerJS를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'); busy(true); return; }

  let drawn = '';
  const net = Net.create(window.Peer, {
    lobby(state, myId, isHost) {
      if (Game.active) return;
      $('home').hidden = true;
      $('lobby').hidden = false;
      $('code').textContent = state.code;
      ['mode', 'stage', 'level'].forEach(k => { $(k).value = state[k]; $(k).disabled = !isHost; });
      $('start').hidden = !isHost;
      const me = state.players.find(p => p.id === myId);
      /* 사람이나 팀이 바뀔 때만 다시 그림: 누르는 중에 버튼이 사라지지 않도록 */
      const sign = JSON.stringify([myId, state.players.map(p => [p.id, p.name, p.team])]);
      if (sign !== drawn) { drawn = sign; $('teams').replaceChildren(...['blue', 'red'].map(team => {
        const box = el('div', ''), list = document.createElement('ul');
        box.className = 'team ' + team;
        const members = state.players.filter(p => p.team === team);
        members.forEach(p => { const li = el('li', p.name + (p.id === myId ? ' (나)' : '')), ping = el('span', ''); ping.id = 'ping-' + p.id; li.append(ping); list.append(li); });
        for (let i = members.length; i < 3; i++) list.append(el('li', 'AI'));
        const b = el('button', '이 팀으로');
        b.disabled = !me || me.team === team || members.length >= 3;
        b.onclick = () => net.team(team);
        const badge = document.createElement('img');
        badge.src = team + '.svg'; badge.alt = team === 'blue' ? '파랑 팀' : '빨강 팀';
        box.append(badge, list, b);
        return box;
      })); }
      state.players.forEach(p => { const s = $('ping-' + p.id); if (s) s.textContent = p.ping ? ` ${p.ping}ms` : ''; });
      if (!isHost) net.route().then(r => { $('net').textContent = r; });
      else $('net').textContent = '내가 방장이에요. 이 창을 닫으면 방이 사라져요.';
      status(`접속 ${state.players.length}명`);
    },
    start(roster, state) {
      $('menu').hidden = true;
      Game.start({ net, roster, state, ...net.me(), onExit: () => { $('menu').hidden = false; net.back(); } });
    },
    game(m, id) { if (id) Game.fromClient(m, id); else Game.handle(m); },
    left: id => Game.leave(id),
    warn: status,
    closed(message) {
      drawn = '';
      Game.stop(false);
      $('menu').hidden = false;
      $('home').hidden = false;
      $('lobby').hidden = true;
      busy(false);
      status(message);
    }
  });
  const name = () => $('name').value;
  $('create').onclick = () => { busy(true); status('방을 만드는 중…'); net.host(name()); };
  $('join').onclick = () => {
    const code = $('join-code').value.trim();
    if (code.length !== 5) return status('방 코드 5자리를 입력해 주세요.');
    busy(true); status('접속 중…'); net.join(name(), code);
  };
  $('leave').onclick = () => net.leave();
  addEventListener('keydown', e => { if (e.code === 'Backquote' && !Game.active && !$('lobby').hidden) net.leave(); });
  $('start').onclick = () => net.start();
  ['mode', 'stage', 'level'].forEach(k => { $(k).onchange = e => net.setting(k, e.target.value); });
  addEventListener('pagehide', () => net.leave());
})();
