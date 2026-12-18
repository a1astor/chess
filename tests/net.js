/* Проверки игры по ссылке без сети: разбор ссылки, шифрование сообщений.  node tests/net.js */
'use strict';
global.LC = {};
require('../js/net/online.js');
const Net = LC.Net, T = Net._test;
let fails = 0;
const ok = (cond, name, extra) => { console.log((cond ? 'OK   ' : 'FAIL ') + name + (extra !== undefined ? ': ' + JSON.stringify(extra) : '')); if (!cond) fails++; };

(async () => {
  const r = Net.newRoom();
  ok(/^[A-Za-z0-9_-]{12}$/.test(r.room) && /^[A-Za-z0-9_-]{22}$/.test(r.key), 'комната и ключ — в безопасных для ссылки символах', r);
  ok(JSON.stringify(Net.parse('#play=' + r.room + '.' + r.key)) === JSON.stringify(r), 'ссылка разбирается обратно');
  ok(Net.parse('#play=abc.def') === null && Net.parse('') === null && Net.parse('#x=1') === null, 'чужие и битые ссылки — null');
  ok(JSON.stringify(Net.parse('#foo=1&play=' + r.room + '.' + r.key)) === JSON.stringify(r), 'play= среди других параметров');

  const bytes = Uint8Array.from({ length: 50 }, (_, i) => (i * 37) & 255);
  ok(Buffer.from(T.unb64u(T.b64u(bytes))).equals(Buffer.from(bytes)), 'base64url туда и обратно');

  const key = await T.importKey(r.key), other = await T.importKey(Net.newRoom().key);
  const msg = { sdp: 'v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\n', n: 3 };
  const box = await T.seal(key, msg);
  ok(!box.includes('127.0.0.1') && !box.includes('sdp'), 'в зашифрованном не видно содержимого');
  ok(JSON.stringify(await T.unseal(key, box)) === JSON.stringify(msg), 'своим ключом расшифровывается');
  ok(await T.unseal(other, box) === null, 'чужим ключом — null');
  ok(await T.unseal(key, box.slice(0, -2) + (box.endsWith('A') ? 'BB' : 'AA')) === null, 'испорченное сообщение — null');
  ok(await T.unseal(key, 'мусор') === null, 'мусор — null');
  ok(await T.seal(key, msg) !== box, 'одно и то же сообщение шифруется по-разному (случайный IV)');
  ok(T.id20(new Uint8Array(32).fill(255)).length === 20, 'id для трекера — 20 символов');

  console.log(fails ? '\nОшибок: ' + fails : '\nВсе проверки пройдены');
  process.exit(fails ? 1 : 0);
})();
