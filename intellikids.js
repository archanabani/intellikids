/* ═══════════════════════════════════════════════════════════════════
   INTELLIKIDS — shared by every page. Keep it in the same folder as
   index.html.

   STEP 1 (needed for email alerts): deploy notify.gs, then paste its
   web app address between the quotes below.
   ═══════════════════════════════════════════════════════════════════ */
var IKA_SETTINGS = {
  ALERT_URL: 'PASTE_YOUR_ALERT_URL_HERE',
  WHATSAPP:  '918796502497',           // country code + number, digits only

  /* NEW ACADEMIC YEAR OFFER — change the numbers here and every page follows.
     classes-in-pack : percent off.  After ENDS the site goes back to normal
     prices by itself. To stop it sooner, set ON to false. */
  OFFER: { ON: true, ENDS: '2027-04-30', PERCENT: { 4: 20, 8: 30, 16: 40, 32: 50 } },

  /* BOOTCAMP WEEKS — set inside each country's 2027 school holidays.
     [ first day, last day, holiday name, note ]. The marathon is the Saturday
     straight after. Past weeks disappear by themselves. Edit freely. */
  CAMPS: {
    AU: [['2027-01-18','2027-01-22','Summer holidays',''],
         ['2027-04-05','2027-04-09','Autumn holidays','VIC, QLD and NT'],
         ['2027-04-12','2027-04-16','Autumn holidays','NSW, ACT, SA, WA and TAS'],
         ['2027-07-05','2027-07-09','Winter holidays',''],
         ['2027-09-27','2027-10-01','Spring holidays','']],
    NZ: [['2027-01-18','2027-01-22','Summer holidays',''],
         ['2027-04-12','2027-04-16','Term 1 holidays',''],
         ['2027-07-05','2027-07-09','Term 2 holidays',''],
         ['2027-09-27','2027-10-01','Term 3 holidays','']],
    AE: [['2027-04-05','2027-04-09','Spring break',''],
         ['2027-07-05','2027-07-09','Summer holidays','']],
    UK: [['2027-02-15','2027-02-19','February half-term',''],
         ['2027-04-05','2027-04-09','Easter holidays',''],
         ['2027-07-26','2027-07-30','Summer holidays','']],
    US: [['2027-02-15','2027-02-19','Midwinter break','New York City dates'],
         ['2027-04-26','2027-04-30','Spring break','New York City dates'],
         ['2027-07-12','2027-07-16','Summer vacation','']],
    CA: [['2027-03-15','2027-03-19','March break','Ontario and most of BC'],
         ['2027-07-05','2027-07-09','Summer holidays','']],
    SG: [['2027-03-15','2027-03-19','March holidays',''],
         ['2027-06-07','2027-06-11','June holidays','']]
  }
};

var IKA = (function () {
  'use strict';

  /* ── Where is this family? Read from the device clock, no permission popup.
        To preview a country, or to point an ad at one, add ?region=AE
        (AE GULF AU NZ SG UK US CA DE EU CO IN) to any page address.  ── */
  var R = {
    AE:   { where: 'in the UAE',         cur: 'AED', tz: 'Asia/Dubai',        option: 'UAE',          dial: '+971 50 123 4567' },
    GULF: { where: 'in the Gulf',        cur: 'USD', tz: 'Asia/Riyadh',       option: '',             dial: '+966 50 123 4567' },
    AU:   { where: 'in Australia',       cur: 'AUD', tz: 'Australia/Sydney',  option: 'Australia',    dial: '+61 412 345 678' },
    NZ:   { where: 'in New Zealand',     cur: 'NZD', tz: 'Pacific/Auckland',  option: 'New Zealand',  dial: '+64 21 123 4567' },
    SG:   { where: 'in Singapore',       cur: 'USD', tz: 'Asia/Singapore',    option: 'Singapore',    dial: '+65 8123 4567' },
    UK:   { where: 'in the UK',          cur: 'GBP', tz: 'Europe/London',     option: 'UK',           dial: '+44 7400 123456' },
    US:   { where: 'in the US',          cur: 'USD', tz: 'America/New_York',  option: '',             dial: '+1 555 123 4567' },
    CA:   { where: 'in Canada',          cur: 'CAD', tz: 'America/Toronto',   option: 'Canada',       dial: '+1 555 123 4567' },
    DE:   { where: 'in Germany',         cur: 'USD', tz: 'Europe/Berlin',     option: 'Germany',      dial: '+49 1512 3456789' },
    EU:   { where: 'in Europe',          cur: 'USD', tz: 'Europe/Paris',      option: 'Other Europe', dial: '+353 85 123 4567' },
    CO:   { where: 'in Colombia',        cur: 'COP', tz: 'America/Bogota',    option: 'Colombia',     dial: '+57 300 123 4567' },
    IN:   { where: 'abroad',           cur: 'INR', tz: 'Asia/Kolkata',      option: 'India',        dial: '+91 98765 43210' },
    OTHER:{ where: 'abroad',             cur: 'USD', tz: '',                  option: '',             dial: '+971 50 123 4567' }
  };
  var GULF = { 'Asia/Qatar':'Qatar','Asia/Riyadh':'Saudi Arabia','Asia/Kuwait':'Kuwait','Asia/Bahrain':'Bahrain','Asia/Muscat':'Oman' };
  var CANADA = /^(Canada\/|America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal|Moncton|Glace_Bay|Goose_Bay|Swift_Current|Whitehorse|Yellowknife|Thunder_Bay|Nipigon|Iqaluit|Inuvik|Dawson|Dawson_Creek|Fort_Nelson|Cambridge_Bay|Rankin_Inlet|Resolute|Creston|Atikokan|Blanc-Sablon|Rainy_River|Pangnirtung)$)/;
  var USA = /^(US\/|America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Detroit|Boise|Anchorage|Juneau|Sitka|Nome|Yakutat|Metlakatla|Adak|Menominee|Indiana\/.+|Indianapolis|Kentucky\/.+|Louisville|North_Dakota\/.+)$|Pacific\/Honolulu$)/;

  function param(n) { try { return new URLSearchParams(location.search).get(n) || ''; } catch (e) { return ''; } }
  var deviceTz = '';
  try { deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}

  function regionOf(z) {
    if (z === 'Asia/Dubai') return 'AE';
    if (GULF[z]) return 'GULF';
    if (/^Australia\//.test(z)) return 'AU';
    if (z === 'Pacific/Auckland' || z === 'Pacific/Chatham' || z === 'NZ') return 'NZ';
    if (z === 'Asia/Singapore') return 'SG';
    if (z === 'Europe/London' || z === 'GB') return 'UK';
    if (z === 'Europe/Berlin' || z === 'Europe/Busingen') return 'DE';
    if (/^Europe\//.test(z) && !/Istanbul|Moscow|Minsk|Kaliningrad|Samara|Volgograd|Saratov|Kirov|Ulyanovsk|Astrakhan/.test(z)) return 'EU';
    if (z === 'Asia/Kolkata' || z === 'Asia/Calcutta') return 'IN';
    if (z === 'America/Bogota') return 'CO';
    if (CANADA.test(z)) return 'CA';
    if (USA.test(z)) return 'US';
    return 'OTHER';
  }

  var forced = param('region').toUpperCase();
  var region = R[forced] ? forced : regionOf(deviceTz);
  var info = R[region];
  var tz = (R[forced] && regionOf(deviceTz) !== forced && info.tz) ? info.tz : (deviceTz || 'UTC');

  /* Matches the <option value> texts on the booking forms */
  function countryOption() {
    if (region === 'GULF') return GULF[tz] || '';
    if (region === 'US') {
      var h = offset(tz, new Date()) - offset('America/New_York', new Date());
      if (tz === 'America/Phoenix' || tz === 'America/Denver' || tz === 'America/Boise') return 'USA (Mountain MT)';
      return h === 0 ? 'USA (Eastern ET)' : h === -60 ? 'USA (Central CT)' : h === -180 ? 'USA (Pacific PT)' : h === -120 ? 'USA (Mountain MT)' : 'USA (Alaska / Hawaii)';
    }
    return info.option;
  }

  /* ── Time zones (daylight saving handled by the browser) ── */
  function offset(zone, d) {                      // minutes ahead of UTC
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(d).forEach(function (x) { p[x.type] = +x.value; });
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(d / 60000) * 60000) / 60000);
  }
  function clock(d, zone) {
    return new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit' }).format(d).replace(/\u202f/g, ' ');
  }

  /* Teachers are available round the clock, so times are always the family's own. */
  function replyText() { return 'shortly'; }

  /* The boards named first for each country. Every board is taught. */
  var BOARDS = {
    AE: 'British, American, IB and Indian curriculum schools', GULF: 'British, American, IB and Indian curriculum schools',
    AU: 'the Australian Curriculum and your state syllabus', NZ: 'the New Zealand Curriculum and NCEA', SG: 'the MOE syllabus, IB and IGCSE',
    UK: 'the National Curriculum, GCSE, IGCSE and A level', US: 'Common Core and your state standards', CA: 'your province\'s curriculum',
    DE: 'international, IB and local school curricula', EU: 'international, IB and local school curricula'
  };
  var boards = BOARDS[region] || 'IB, IGCSE, GCSE, Common Core and every other school board';

  /* ── Bootcamp dates ── */
  var NAMES = { AU:'Australia', NZ:'New Zealand', AE:'UAE', UK:'United Kingdom', US:'United States', CA:'Canada', SG:'Singapore' };
  function day(s, add) { var d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + (add || 0)); return d; }
  function dm(d, month) { return d.toLocaleDateString('en-GB', month ? { day: 'numeric', month: 'long', timeZone: 'UTC' } : { day: 'numeric', timeZone: 'UTC' }); }
  function week(c) { var a = day(c[0]), b = day(c[1]); return dm(a, a.getUTCMonth() !== b.getUTCMonth()) + ' – ' + dm(b, true); }
  function marathon(c) { return 'Saturday ' + dm(day(c[1], 1), true); }
  function camps(r) { return (IKA_SETTINGS.CAMPS[r] || []).filter(function (c) { return new Date(c[0] + 'T00:00:00Z') > new Date(); }); }
  function campText(kind) {
    var n = camps(region)[0];
    if (!n) return 'Timed to your school holidays. See the dates by country.';
    return 'Next: ' + (kind === 'marathon' ? marathon(n) : week(n)) + ' (' + n[2] + (n[3] ? ', ' + n[3] : '') + ')';
  }
  function calendar() {
    var order = Object.keys(NAMES).sort(function (a, b) { return (b === region) - (a === region); });
    return order.map(function (r) {
      var list = camps(r); if (!list.length) return '';
      return '<section><h3>' + NAMES[r] + '</h3><ul>' + list.map(function (c) {
        return '<li><b>' + week(c) + '</b><span>' + c[2] + (c[3] ? '<br>' + c[3] : '') + '</span><span>Marathon: ' + marathon(c) + '</span></li>';
      }).join('') + '</ul></section>';
    }).join('');
  }

  /* ── Seasonal line. Changes itself through the year. ── */
  function season() {
    var d = new Date(), m = d.getMonth() + 1, y = d.getFullYear();
    if (region === 'AU' || region === 'NZ') {
      if (m === 1)  return 'Term 1 is almost here. Start ' + y + ' a step ahead';
      if (m <= 3)   return 'Term 1 is on. Close the gaps early';
      if (m === 12) return 'Get ready for the ' + (y + 1) + ' school year';
    }
    if (region === 'SG' && m === 1) return 'New school year, fresh start. Enrolling now';
    if (m <= 3) return 'New year, new term. Enrolling now for ' + y;
    if (m >= 7 && m <= 9 && /^(US|CA|UK|DE|EU)$/.test(region)) return 'New school year. Start it a step ahead';
    return 'Enrolling now for ' + y;
  }

  /* ── WhatsApp ── */
  function waLink(text) { return 'https://wa.me/' + IKA_SETTINGS.WHATSAPP + '?text=' + encodeURIComponent(text); }
  function waMessage(title, rows) {
    return title + '\n' + rows.filter(function (r) { return r[1]; }).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
  }

  /* ── Alerts: posts the form to your own Google script, which emails you ── */
  function alertOwner(form, data) {
    if (!/^https:\/\/script\.google\.com\//.test(IKA_SETTINGS.ALERT_URL)) {
      console.warn('[Intellikids] Email alerts are OFF. Paste your web app address into ALERT_URL in intellikids.js.');
      return Promise.resolve(false);
    }
    var clean = {};
    Object.keys(data).forEach(function (k) { if (/^(string|number|boolean)$/.test(typeof data[k])) clean[k] = data[k]; });
    return limit(fetch(IKA_SETTINGS.ALERT_URL, {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // plain text avoids a CORS pre-check Google can't answer
      body: JSON.stringify({ form: form, page: location.pathname, data: clean })
    }).then(function (r) { return r.json(); }).then(function (j) { return !!(j && j.ok); }), 20000)
      .catch(function (e) { console.error('[Intellikids] Alert failed:', e); return false; });
  }
  function limit(promise, ms) {
    return Promise.race([promise, new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, ms); })]);
  }

  /* Saves to Firestore AND alerts you. Succeeds if either one worked and
     throws if both failed, so a parent never sees "booked" for a lost form. */
  function saveLead(db, collection, data, form) {
    if (form !== 'review') data.timeZone = tz;
    var problem = null;
    var alerted = alertOwner(form, data);
    return limit(db.collection(collection).add(data), 12000)
      .then(function () { return true; }, function (e) { problem = e; console.error('[Intellikids] Database save failed:', e); return false; })
      .then(function (saved) {
        if (saved) return true;
        return alerted.then(function (ok) { if (ok) return true; throw problem; });
      });
  }

  /* ── Offer ── */
  var O = IKA_SETTINGS.OFFER, ends = new Date(O.ENDS + 'T23:59:59+05:30');
  var offerOn = !!O.ON && new Date() <= ends;
  var maxOff = Math.max.apply(null, Object.keys(O.PERCENT).map(function (k) { return O.PERCENT[k]; }));
  function offFor(classes) { return offerOn ? (O.PERCENT[classes] || 0) : 0; }
  function price(per, classes, cur) {              // per-class price after the offer, rounded down
    var v = per * (100 - offFor(classes)) / 100, step = cur === 'INR' ? 1 : cur === 'COP' ? 500 : 0.5;
    return offFor(classes) ? Math.floor(v / step + 1e-9) * step : per;
  }
  function money(v) { return v % 1 ? v.toFixed(2) : v.toLocaleString(region === 'IN' ? 'en-IN' : 'en-US'); }
  var endText = ends.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });

  /* ── Original Intellikids colours, used by the newer sections ── */
  (function () {
    var s = document.createElement('style');
    s.textContent = ':root{--ika-a:#FF6B6B;--ika-b:#FF9F43;--ika-t:#F0EEFF;--ika-d:#1a1a2e;--ika-s:#FDCB6E;}' +
      '.ika-bar{background:linear-gradient(135deg,#FF9F43,#FDCB6E);color:#1a1a2e;text-align:center;font:800 15px/1.4 Nunito,system-ui,sans-serif;padding:10px 16px;}.ika-bar a{color:inherit;margin-left:8px;}';
    document.head.appendChild(s);
  })();

  /* US and Canada say Math */
  function math() {
    if (region !== 'US' && region !== 'CA') return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (/maths/i.test(n.data) && !/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(n.parentNode.nodeName)) n.data = n.data.replace(/\bMaths\b/g, 'Math').replace(/\bmaths\b/g, 'math');
  }

  /* ── Fill in any element marked data-ika="…" ── */
  function fill() {
    var v = { where: info.where, season: season(), boards: boards, camp: campText(), marathon: campText('marathon'), reply: replyText(), year: String(new Date().getFullYear()), off: maxOff + '%', ends: endText };
    document.querySelectorAll('[data-ika]').forEach(function (el) { var t = v[el.getAttribute('data-ika')]; if (t) el.textContent = t; });
    document.querySelectorAll('[data-ika-show]').forEach(function (el) {
      el.style.display = el.getAttribute('data-ika-show').split(' ').indexOf(region) > -1 ? '' : 'none';
    });
    document.querySelectorAll('input[type=tel][data-ika-dial]').forEach(function (el) { el.placeholder = 'e.g. ' + info.dial; });
    document.querySelectorAll('select[data-ika-country]').forEach(function (el) {
      var want = countryOption();
      if (want && [].some.call(el.options, function (o) { return o.value === want; })) el.value = want;
    });
    document.querySelectorAll('[data-ika-offer]').forEach(function (el) { el.style.display = offerOn ? '' : 'none'; });
    document.querySelectorAll('[data-ika-usd]').forEach(function (el) { var q = el.getAttribute('data-ika-usd').split(','); el.textContent = '$' + money(price(+q[1], 32, 'USD')) + ' – $' + money(price(+q[0], 4, 'USD')); });
    var cal = document.getElementById('ika-calendar'); if (cal) cal.innerHTML = calendar();
    math(); window.addEventListener('load', math);
    var a = document.getElementById('ika-your-time');
    if (a) { var tick = function () { a.textContent = clock(new Date(), tz); }; tick(); setInterval(tick, 15000); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();

  return { offFor: offFor, price: price, money: money, region: region, where: info.where, currency: info.cur, tz: tz, param: param, clock: clock, boards: boards, country: info.option || (region === 'US' ? 'USA' : GULF[tz] || ''),
           replyText: replyText, season: season, waLink: waLink, waMessage: waMessage, saveLead: saveLead };
})();
