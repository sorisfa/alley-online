/* 접속과 대기실. 방장(host)이 대기실 상태의 기준이 됩니다. */
(function (root) {
  const PREFIX = 'sorispa-morning-alley-';
  const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const MAX = 6, TEAM_MAX = 3, VERSION = 3;
  const makeCode = () => Array.from({ length: 5 }, () => CHARS[Math.random() * CHARS.length | 0]).join('');
  const clean = n => String(n || '').trim().slice(0, 10) || '이름없음';

  function create(Peer, on) {
    let peer = null, hostConn = null, timer = null, isHost = false;
    let conns = new Map();
    let state = null, myId = null;

    const count = t => state.players.filter(p => p.team === t).length;
    const smaller = () => (count('blue') <= count('red') ? 'blue' : 'red');
    const send = (c, m) => { if (c && c.open) c.send(m); };
    function publish() {
      conns.forEach((v, id) => send(v.conn, { type: 'lobby', state, you: id }));
      on.lobby(state, myId, isHost);
    }
    function reset(message) {
      if (!peer) return; // 이미 끝난 연결의 뒤늦은 알림은 무시
      clearInterval(timer);
      const old = peer;
      peer = hostConn = state = myId = null;
      conns = new Map();
      isHost = false;
      if (old) old.destroy();
      on.closed(message);
    }
    const errorText = e => ({
      'peer-unavailable': '그 코드의 방이 없어요. 코드를 확인해 주세요.',
      'network': '연결 주선 서버에 접속하지 못했어요. 인터넷을 확인해 주세요.',
      'server-error': '연결 주선 서버에 문제가 있어요. 잠시 후 다시 해주세요.',
      'browser-incompatible': '이 브라우저는 지원하지 않아요. 크롬이나 엣지를 써주세요.'
    }[e.type] || '연결 오류: ' + e.type);

    function drop(id) {
      const v = conns.get(id);
      if (!v) return;
      conns.delete(id);
      if (on.left) on.left(id);
      v.conn.close();
      state.players = state.players.filter(p => p.id !== id);
      publish();
    }
    function fromClient(conn, m) {
      const id = conn.peer;
      if (!m || !state) return;
      if (m.type === 'hello') {
        if (conns.has(id)) return;
        const reason = state.playing ? '지금 게임 중이에요. 끝난 뒤에 들어와 주세요.' : m.version !== VERSION ? '게임 버전이 달라요. 새로고침해 주세요.' : state.players.length >= MAX ? '방이 가득 찼어요.' : null;
        if (reason) return send(conn, { type: 'reject', reason });
        conns.set(id, { conn, seen: Date.now() });
        state.players.push({ id, name: clean(m.name), team: smaller(), ping: null });
        return publish();
      }
      const v = conns.get(id), p = state.players.find(q => q.id === id);
      if (!v || !p) return;
      v.seen = Date.now();
      if (m.type === 'ping') {
        p.ping = Number.isFinite(m.rtt) ? m.rtt : null;
        send(conn, { type: 'pong', t: m.t });
      }
      else if (m.type === 'team') setTeam(p, m.team);
      else if (on.game) on.game(m, id);
    }
    function setTeam(p, team) {
      if ((team !== 'blue' && team !== 'red') || p.team === team || count(team) >= TEAM_MAX) return;
      p.team = team;
      publish();
    }

    function host(name, tries = 0) {
      const code = makeCode();
      isHost = true;
      peer = new Peer(PREFIX + code);
      peer.on('open', id => {
        if (state) return publish();
        myId = id;
        state = { code, mode: 'bomb', stage: '0', level: 'medium', players: [{ id, name: clean(name), team: 'blue', ping: 0 }] };
        publish();
        timer = setInterval(() => {
          conns.forEach((v, cid) => { if (Date.now() - v.seen > 15000) drop(cid); });
          publish();
        }, 2000);
      });
      peer.on('connection', conn => {
        conn.on('data', m => fromClient(conn, m));
        conn.on('close', () => drop(conn.peer));
      });
      peer.on('disconnected', () => { if (peer && !peer.destroyed) peer.reconnect(); });
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && tries < 3) { peer.destroy(); return host(name, tries + 1); }
        if (!state) return reset(errorText(e));
        on.warn(errorText(e));
      });
    }

    function join(name, code) {
      let rtt = null, seen = Date.now();
      isHost = false;
      peer = new Peer();
      peer.on('open', id => {
        if (hostConn) return;
        myId = id;
        hostConn = peer.connect(PREFIX + code.trim().toUpperCase(), { reliable: true });
        hostConn.on('open', () => send(hostConn, { type: 'hello', name, version: VERSION }));
        hostConn.on('data', m => {
          seen = Date.now();
          if (m.type === 'lobby') { state = m.state; myId = m.you; on.lobby(state, myId, false); }
          else if (m.type === 'pong') rtt = Math.round(Date.now() - m.t);
          else if (m.type === 'reject') reset(m.reason);
          else if (m.type === 'start') { state = m.state; on.start(m.roster, m.state); }
          else if (on.game) on.game(m);
        });
        hostConn.on('close', () => reset('방장과 연결이 끊겼어요.'));
      });
      peer.on('error', e => reset(errorText(e)));
      timer = setInterval(() => {
        if (Date.now() - seen > 15000) return reset(state ? '방장이 응답하지 않아요.' : '접속에 실패했어요. 공유기나 방화벽 때문일 수 있어요.');
        send(hostConn, { type: 'ping', t: Date.now(), rtt });
      }, 1000);
    }

    /* 빈자리는 AI로 채워 3:3을 만듭니다. */
    function roster() {
      return ['blue', 'red'].flatMap(team => {
        const list = state.players.filter(p => p.team === team).map(p => ({ id: p.id, name: p.name, team, ai: false }));
        for (let i = 1; list.length < TEAM_MAX; i++) list.push({ id: team + '-ai' + i, name: 'AI ' + i, team, ai: true });
        return list;
      });
    }
    return {
      host, join, roster,
      team(team) {
        if (!state) return;
        if (isHost) setTeam(state.players[0], team);
        else send(hostConn, { type: 'team', team });
      },
      setting(key, value) {
        if (isHost && state && ['mode', 'stage', 'level'].includes(key)) { state[key] = value; publish(); }
      },
      start() {
        if (!isHost || !state) return;
        const list = roster();
        state.playing = true;
        conns.forEach(v => send(v.conn, { type: 'start', roster: list, state }));
        on.start(list, state);
      },
      /* 같은 와이파이 직접 연결인지 확인 */
      async route() {
        const pc = hostConn && hostConn.peerConnection;
        if (!pc) return '';
        const stats = await pc.getStats();
        let pair;
        stats.forEach(s => { if (s.type === 'candidate-pair' && s.state === 'succeeded' && s.nominated) pair = s; });
        if (!pair) return '';
        const local = stats.get(pair.localCandidateId), remote = stats.get(pair.remoteCandidateId);
        const types = [local && local.candidateType, remote && remote.candidateType];
        if (types.includes('relay')) return '중계 서버 경유';
        return types.every(t => t === 'host') ? '같은 네트워크 직접 연결' : '직접 연결';
      },
      toHost(m) { send(hostConn, m); },
      broadcast(m) { conns.forEach(v => send(v.conn, m)); },
      back() { if (isHost && state) { state.playing = false; publish(); } },
      me: () => ({ myId, isHost }),
      leave() { reset(''); }
    };
  }
  root.Net = { create };
  if (typeof module !== 'undefined') module.exports = root.Net;
})(typeof window !== 'undefined' ? window : globalThis);
