/* ==========================================================================
 *  Игра по ссылке: прямое соединение браузеров (WebRTC, канал данных).
 *  Своего сервера у игры нет, поэтому браузеры находят друг друга через
 *  публичные WebTorrent-трекеры: гость объявляет в «комнате» предложение
 *  соединения, хозяин отвечает. Трекеры видят только зашифрованный текст:
 *  ключ лежит в ссылке после #, а эта часть адреса на серверы не уходит.
 *  Дальше ходы идут напрямую из браузера в браузер.
 * ========================================================================== */
(function (root) {
  'use strict';
  const LC = root.LC = root.LC || {};

  const TRACKERS = ['wss://tracker.openwebtorrent.com', 'wss://tracker.webtorrent.dev'];
  const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }];
  const OFFER_EVERY = 5000;      // гость повторяет предложение, пока нет связи
  const ANSWER_HOLD = 9000;      // после ответа хозяина гость ждёт соединения, не засыпая трекер
  const ANNOUNCE_EVERY = 20000;  // хозяин напоминает трекерам, что он в комнате
  const PING_EVERY = 4000, DEAD_AFTER = 13000;
  const GATHER_MS = 2500;        // сколько ждать адреса (ICE) перед отправкой предложения
  const OFFLINE_AFTER = 10000;   // ни один трекер недоступен столько времени — «нет сети»

  const enc = new TextEncoder(), dec = new TextDecoder();
  const rand = n => root.crypto.getRandomValues(new Uint8Array(n));
  const b64u = bytes => {
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    return root.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const unb64u = s => {
    const bin = root.atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    return Uint8Array.from(bin, c => c.charCodeAt(0));
  };
  /** 20 печатных символов — в таком виде трекеры ждут info_hash, peer_id и offer_id. */
  const id20 = bytes => String.fromCharCode(...Array.from(bytes.slice(0, 20), b => 33 + (b % 90)));

  /* ----------------------------- Шифрование ----------------------------- */
  const importKey = s => root.crypto.subtle.importKey('raw', unb64u(s), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function seal(key, obj) {
    const iv = rand(12);
    const ct = new Uint8Array(await root.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + ct.length);
    out.set(iv); out.set(ct, 12);
    return b64u(out);
  }
  /** Расшифровать; чужое или испорченное сообщение — null. */
  async function unseal(key, str) {
    try {
      const b = unb64u(String(str));
      const pt = await root.crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12));
      return JSON.parse(dec.decode(pt));
    } catch (e) { return null; }
  }

  /** Дождаться, пока браузер соберёт свои адреса для соединения (но не дольше GATHER_MS). */
  const gathered = pc => new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); res(); } };
    pc.addEventListener('icegatheringstatechange', done);
    setTimeout(res, GATHER_MS);
  });

  /* ------------------------------- Трекер ------------------------------- */
  /** Одно соединение с трекером; после обрыва переподключается с нарастающей паузой. */
  class Tracker {
    constructor(url, onMsg, onState) {
      this.url = url; this.onMsg = onMsg; this.onState = onState;
      this.retry = 0; this.closed = false; this.ws = null;
      this.connect();
    }
    connect() {
      if (this.closed) return;
      let ws;
      try { ws = this.ws = new root.WebSocket(this.url); } catch (e) { this.later(); return; }
      ws.onopen = () => { this.retry = 0; this.onState(this, true); };
      ws.onmessage = e => { let d; try { d = JSON.parse(e.data); } catch (x) { return; } this.onMsg(this, d); };
      ws.onclose = () => { if (this.ws === ws) { this.onState(this, false); this.later(); } };
      ws.onerror = () => {};
    }
    later() { if (!this.closed) setTimeout(() => this.connect(), Math.min(30000, 2000 * 2 ** this.retry++)); }
    get up() { return !!this.ws && this.ws.readyState === 1; }
    send(obj) { if (!this.up) return false; this.ws.send(JSON.stringify(obj)); return true; }
    close() { this.closed = true; if (this.ws) { const ws = this.ws; this.ws = null; try { ws.close(); } catch (e) { /* */ } } }
  }

  /* ------------------------------- Сессия ------------------------------- */
  /**
   * Связь двух игроков. role: 'host' — создал партию и ждёт, 'guest' — открыл ссылку.
   * Состояния (событие 'status'): waiting — хозяин ждёт друга, connecting — идёт соединение,
   * connected — есть прямая связь, lost — связь была и пропала (идёт переподключение),
   * offline — не доступен ни один трекер.
   * События: 'open' (связь есть — можно слать), 'message' (объект от соперника), 'close' (связь пропала).
   */
  class Session {
    constructor(o) {
      this.room = o.room; this.keyStr = o.key; this.role = o.role === 'host' ? 'host' : 'guest';
      this.peerId = id20(rand(20));
      this.status = 'idle';
      this.handlers = {};
      this.pending = new Map();       // гость: offer_id → соединение, ждущее ответа
      this.answered = new Set();      // хозяин: на какие предложения уже ответил
      this.pc = null; this.dc = null;
      this.everConnected = false;
      this.lastSeen = 0; this.lastPing = 0; this.nextOffer = 0; this.nextAnnounce = 0; this.holdUntil = 0;
      this.downSince = Date.now();
      this.closed = false;
    }
    on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); return this; }
    emit(ev, a) { (this.handlers[ev] || []).forEach(fn => { try { fn(a); } catch (e) { console.error(e); } }); }
    setStatus(s) { if (s !== this.status) { this.status = s; this.emit('status', s); } }
    get connected() { return !!this.dc && this.dc.readyState === 'open'; }

    async start() {
      this.key = await importKey(this.keyStr);
      const h = new Uint8Array(await root.crypto.subtle.digest('SHA-256', enc.encode('livingchess:' + this.room)));
      this.hash = id20(h);
      this.setStatus(this.role === 'host' ? 'waiting' : 'connecting');
      this.trackers = TRACKERS.map(u => new Tracker(u, (t, d) => this.onTracker(t, d), (t, up) => this.onTrackerState(t, up)));
      this.timer = setInterval(() => this.tick(), 1000);
      return this;
    }

    /** Отправить объект сопернику; без связи — false (после переподключения стороны сверяются заново). */
    send(body) {
      if (!this.connected) return false;
      try { this.dc.send(JSON.stringify({ k: 'msg', body })); return true; } catch (e) { return false; }
    }

    close() {
      this.closed = true;
      clearInterval(this.timer);
      (this.trackers || []).forEach(t => t.close());
      for (const pc of this.pending.values()) pc.close();
      this.pending.clear();
      if (this.pc) this.pc.close();
      this.pc = null; this.dc = null;
    }

    /* ---- служебное ---- */
    tick() {
      if (this.closed) return;
      const now = Date.now();
      if (this.connected) {
        if (now - this.lastSeen > DEAD_AFTER) { this.drop(); return; }
        if (now - this.lastPing > PING_EVERY) { this.lastPing = now; try { this.dc.send('{"k":"ping"}'); } catch (e) { /* */ } }
        return;
      }
      const up = this.trackers.some(t => t.up);
      if (up) this.downSince = 0;
      else if (!this.downSince) this.downSince = now;
      if (!up) { if (now - this.downSince > OFFLINE_AFTER) this.setStatus('offline'); return; }
      if (this.status === 'offline') this.setStatus(this.everConnected ? 'lost' : this.role === 'host' ? 'waiting' : 'connecting');
      if (this.role === 'host') {
        if (now >= this.nextAnnounce) { this.nextAnnounce = now + ANNOUNCE_EVERY; this.trackers.forEach(t => this.announce(t)); }
      } else if (now >= this.nextOffer && now >= this.holdUntil) {
        this.nextOffer = now + OFFER_EVERY;
        this.offer();
      }
    }

    announce(t) { t.send({ action: 'announce', info_hash: this.hash, peer_id: this.peerId, numwant: 1, offers: [] }); }

    onTrackerState(t, up) {
      if (!up || this.closed || this.connected) return;
      if (this.role === 'host') this.announce(t);
      else this.nextOffer = Math.min(this.nextOffer, Date.now() + 300);
    }

    newPC() {
      const pc = new root.RTCPeerConnection({ iceServers: ICE });
      pc.addEventListener('connectionstatechange', () => {
        if (pc === this.pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed')) this.drop();
      });
      return pc;
    }

    bindDC(pc, dc) {
      dc.onopen = () => {
        if (dc === this.dc) return;   // уже открыт (событие пришло после ручного вызова)
        if (this.closed || (this.connected && this.dc !== dc)) { pc.close(); return; }   // связь уже есть
        if (this.pc && this.pc !== pc) this.pc.close();
        this.pc = pc; this.dc = dc;
        for (const p of this.pending.values()) if (p !== pc) p.close();
        this.pending.clear();
        this.lastSeen = this.lastPing = Date.now();
        this.everConnected = true;
        this.setStatus('connected');
        this.emit('open');
      };
      dc.onmessage = e => {
        if (dc !== this.dc) return;
        this.lastSeen = Date.now();
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m && m.k === 'msg') this.emit('message', m.body);
      };
      dc.onclose = () => { if (dc === this.dc) this.drop(); };
      if (dc.readyState === 'open') dc.onopen();   // хозяин мог получить канал уже открытым
    }

    /** Связь пропала: закрыть соединение и снова искать друг друга через трекеры. */
    drop() {
      if (!this.pc && !this.dc) return;
      const pc = this.pc;
      this.pc = null; this.dc = null;
      if (pc) try { pc.close(); } catch (e) { /* */ }
      if (this.closed) return;
      this.nextOffer = Date.now() + 500; this.nextAnnounce = 0; this.holdUntil = 0;
      this.setStatus(this.everConnected ? 'lost' : this.role === 'host' ? 'waiting' : 'connecting');
      this.emit('close');
    }

    /** Гость: новое предложение соединения в комнату (каждое — своё соединение). */
    async offer() {
      if (this.offering) return;
      this.offering = true;
      try {
        const pc = this.newPC();
        this.bindDC(pc, pc.createDataChannel('game', { ordered: true }));
        await pc.setLocalDescription(await pc.createOffer());
        await gathered(pc);
        if (this.closed || this.connected) { pc.close(); return; }
        const oid = id20(rand(20));
        const sdp = await seal(this.key, { sdp: pc.localDescription.sdp });
        this.pending.set(oid, pc);
        while (this.pending.size > 3) {
          const [k, old] = this.pending.entries().next().value;
          this.pending.delete(k);
          old.close();
        }
        const msg = { action: 'announce', info_hash: this.hash, peer_id: this.peerId, numwant: 1, offers: [{ offer: { type: 'offer', sdp }, offer_id: oid }] };
        this.trackers.forEach(t => t.send(msg));
      } catch (e) { console.warn('online: offer', e); }
      finally { this.offering = false; }
    }

    async onTracker(t, d) {
      if (this.closed || !d || d.info_hash !== this.hash || d.peer_id === this.peerId) return;
      if (d.offer && d.offer_id && this.role === 'host') await this.onOffer(t, d);
      else if (d.answer && d.offer_id && this.role === 'guest') await this.onAnswer(d);
    }

    /** Хозяин: на предложение гостя — ответ (если прямой связи сейчас нет). */
    async onOffer(t, d) {
      if (this.connected || this.answered.has(d.offer_id)) return;
      this.answered.add(d.offer_id);
      const p = await unseal(this.key, d.offer.sdp);
      if (!p || typeof p.sdp !== 'string' || this.connected) return;
      try {
        // прежний ответ, по которому так и не соединились, больше не нужен
        for (const [k, old] of this.pending) { old.close(); this.pending.delete(k); }
        const pc = this.newPC();
        this.pending.set(d.offer_id, pc);
        pc.ondatachannel = e => this.bindDC(pc, e.channel);
        await pc.setRemoteDescription({ type: 'offer', sdp: p.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        await gathered(pc);
        if (this.closed || pc.signalingState === 'closed') return;
        const sdp = await seal(this.key, { sdp: pc.localDescription.sdp });
        t.send({ action: 'announce', info_hash: this.hash, peer_id: this.peerId, to_peer_id: d.peer_id, answer: { type: 'answer', sdp }, offer_id: d.offer_id });
        if (this.status === 'waiting' || this.status === 'lost') this.setStatus(this.everConnected ? 'lost' : 'connecting');
      } catch (e) { console.warn('online: answer', e); }
    }

    /** Гость: ответ хозяина на одно из предложений. */
    async onAnswer(d) {
      const pc = this.pending.get(d.offer_id);
      if (!pc || pc.signalingState !== 'have-local-offer') return;
      const p = await unseal(this.key, d.answer.sdp);
      if (!p || typeof p.sdp !== 'string' || pc.signalingState !== 'have-local-offer') return;
      try {
        this.holdUntil = Date.now() + ANSWER_HOLD;
        await pc.setRemoteDescription({ type: 'answer', sdp: p.sdp });
      } catch (e) { console.warn('online: apply answer', e); }
    }
  }

  /* ----------------------------- Ссылка ----------------------------- */
  const Net = {
    Session,
    /** Новая комната: её имя и ключ шифрования (оба — в ссылке после #). */
    newRoom() { return { room: b64u(rand(9)), key: b64u(rand(16)) }; },
    /** '#play=КОМНАТА.КЛЮЧ' → { room, key } или null. */
    parse(hash) {
      const m = /(?:^#|[#&])play=([A-Za-z0-9_-]{8,32})\.([A-Za-z0-9_-]{22})(?:$|&)/.exec(String(hash || ''));
      return m ? { room: m[1], key: m[2] } : null;
    },
    /** Ссылка-приглашение на эту же страницу. */
    link(r) { return root.location.origin + root.location.pathname + '#play=' + r.room + '.' + r.key; },
    /** Есть ли в браузере всё нужное: WebRTC, WebSocket и шифрование (на http:// без localhost его нет). */
    supported() { return !!(root.RTCPeerConnection && root.WebSocket && root.crypto && root.crypto.subtle); },
    _test: { b64u, unb64u, seal, unseal, importKey, id20 }
  };
  LC.Net = Net;
})(typeof window !== 'undefined' ? window : globalThis);
