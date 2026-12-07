/* Фоновая проверка «Мой Home» (Capacitor Background Runner).
   Android запускает её примерно раз в 15 минут, даже когда приложение закрыто:
   спрашивает у сервера, что изменилось с прошлого раза, и показывает уведомление
   об изменениях, сделанных на ДРУГИХ устройствах семьи. */

var KINDS = {
  shop: ['🛒', 'покупки'], tasks: ['✅', 'задача'], pays: ['💳', 'платёж'], meters: ['🔢', 'счётчик'],
  cabinets: ['🗂', 'личный кабинет'], monthly: ['🔁', 'ежемесячный платёж'], filters: ['🔧', 'фильтр'],
  tools: ['🧰', 'инструмент'], plants: ['🪴', 'растение'], debts: ['💸', 'долг'], notes: ['📝', 'заметка'],
  bdays: ['🎂', 'день рождения'], goals: ['🎯', 'цель'], expiry: ['⏳', 'срок годности']
};

function loadCfg() {
  try {
    var r = CapacitorKV.get('cfg');
    var v = r && typeof r === 'object' ? r.value : r;
    return v ? JSON.parse(v) : null;
  } catch (e) { return null; }
}
function saveCfg(c) { CapacitorKV.set('cfg', JSON.stringify(c)); }

function describe(row) {
  var p = String(row.key || '').split(':');
  var coll = p[0] === 'h' ? p[2] : (p[0] === 'g' && p.length > 2 ? p[1] : '');
  var k = KINDS[coll];
  if (!k) return '';
  var d = row.data || {};
  if (row.deleted) return k[0] + ' Удалено: ' + k[1];
  var name = String(d.title || d.name || d.who || d.text || '').split('\n')[0].slice(0, 60) || 'без названия';
  if (d.done) return k[0] + ' ' + (coll === 'shop' ? 'Куплено: ' : 'Выполнено: ') + name;
  if (d.paid) return k[0] + ' Оплачено: ' + name;
  return k[0] + ' ' + (coll === 'shop' ? 'Покупки: ' : k[1].charAt(0).toUpperCase() + k[1].slice(1) + ': ') + name;
}

/* приложение передаёт сюда адрес семьи и номер последнего увиденного изменения */
addEventListener('configure', function (resolve, reject, args) {
  try {
    var d = args || {};
    if (!d.on) { saveCfg({ on: false }); resolve(); return; }
    var old = loadCfg();
    var rev = +d.rev || 0;
    if (old && old.on && old.hh === d.hh) rev = Math.max(rev, +old.rev || 0);
    saveCfg({ on: true, url: d.url, key: d.key, hh: d.hh, secret: d.secret, device: d.device, rev: rev });
    resolve();
  } catch (e) { reject(e); }
});

addEventListener('checkChanges', function (resolve, reject) {
  var cfg = loadCfg();
  if (!cfg || !cfg.on) { resolve(); return; }
  fetch(cfg.url + '/rest/v1/rpc/myhome_pull', {
    method: 'POST',
    headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_hh: cfg.hh, p_secret: cfg.secret, p_since: cfg.rev })
  }).then(function (r) {
    if (!r.ok) return null;
    return r.json();
  }).then(function (j) {
    if (!j) { resolve(); return; }
    var items = j.items || [];
    var maxRev = +j.rev || 0;
    var msgs = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (+it.rev > maxRev) maxRev = +it.rev;
      if (it.device === cfg.device) continue;
      var m = describe(it);
      if (m && msgs.indexOf(m) < 0) msgs.push(m);
    }
    var cur = loadCfg();                               /* приложение могло обновить настройки, пока шёл запрос */
    if (cur && cur.on && cur.hh === cfg.hh) { cur.rev = Math.max(+cur.rev || 0, maxRev); saveCfg(cur); }
    if (msgs.length) {
      var title = msgs.length === 1 ? 'Мой Home: изменение от семьи' : 'Мой Home: изменений от семьи — ' + msgs.length;
      var body = msgs.slice(0, 6).join('\n') + (msgs.length > 6 ? '\n…и ещё ' + (msgs.length - 6) : '');
      CapacitorNotifications.schedule([{ id: 7650 + (Math.floor(Date.now() / 1000) % 40), title: title, body: msgs[0] + (msgs.length > 1 ? ' и ещё ' + (msgs.length - 1) : ''), largeBody: body, autoCancel: true, scheduleAt: new Date(Date.now() + 1000) }]);
    }
    resolve();
  }).catch(function (e) { resolve(); });
});
