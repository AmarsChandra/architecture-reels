// HTML overlay layer: captions + graphic cards. Rebuilt every frame (pure fn of t).

const CAP = { y: 1290, size: 84, maxWords: 3, maxChars: 17, yellow: '#FFD21F', red: '#FF2D4B', white: '#FFFFFF' };

function cleanWord(w) { return w.replace(/[^\p{L}\p{N}'’!?\-]/gu, '').toUpperCase(); }

// Chunk words into caption groups (<= 3 words, break on punctuation).
function buildCaptionChunks(words, opts = {}) {
  const chunks = []; let cur = [];
  const flush = () => { if (cur.length) chunks.push(cur); cur = []; };
  words.forEach((w, i) => {
    if (w.nocap) { flush(); return; }
    const txt = cleanWord(w.w);
    const chars = cur.reduce((a, x) => a + cleanWord(x.w).length + 1, 0) + txt.length;
    if (cur.length >= (opts.maxWords || CAP.maxWords) || chars > CAP.maxChars) flush();
    cur.push({ ...w, i, txt });
    const prev = words[i - 1];
    if (/[.!?,…]$|\.\.\.$/.test(w.w) || (words[i + 1] && words[i + 1].line !== w.line)) flush();
  });
  flush();
  // each chunk visible from first word start until next chunk start (or +0.6s)
  chunks.forEach((c, k) => { c.t0 = c[0].start; c.t1 = chunks[k + 1] ? Math.min(chunks[k + 1][0].start, c[c.length - 1].end + .9) : c[c.length - 1].end + .8; });
  return chunks;
}

function captionHtml(chunks, t, opts = {}) {
  const c = chunks.find(c => t >= c.t0 - .02 && t < c.t1);
  if (!c) return '';
  let html = '';
  let lastShown = -1;
  c.forEach((w, k) => { if (t >= w.start - .03) lastShown = k; });
  c.forEach((w, k) => {
    const shown = k <= lastShown;
    const isNew = k === lastShown;
    const red = !!w.red;
    let col = isNew ? (red ? CAP.red : CAP.yellow) : CAP.white;
    if (red && !isNew) col = CAP.red;
    const age = t - w.start;
    const sc = isNew ? 1 + .08 * Math.max(0, 1 - age / .1) : 1;
    const op = shown ? 1 : 0;
    html += `<span style="color:${col};opacity:${op};display:inline-block;transform:scale(${sc.toFixed(3)});transform-origin:50% 60%">${w.txt}</span>`;
  });
  const y = opts.y ?? CAP.y;
  return `<div class="cap" style="top:${y}px">${html}</div>`;
}

// --- Cards -----------------------------------------------------------------
function popScale(t, t0, dur = .3) { const k = clamp((t - t0) / dur); return Ease.back(k); }
function fadeOut(t, t1, d = .25) { return 1 - clamp((t - t1) / d); }

const OVERLAY = {
  location(o, t) { // {title:'JAPAN', sub:'300 YEARS AGO', t0, t1}
    const s = popScale(t, o.t0, .35), op = fadeOut(t, o.t1);
    if (op <= 0 || t < o.t0) return '';
    return `<div class="loc" style="top:${o.y ?? 150}px;transform:translateX(-50%) scale(${s});opacity:${op}">
      <div class="loc-title">${o.title}</div><div class="loc-sub">${o.sub || ''}</div></div>`;
  },
  day(o, t) { // {from, to, t0, t1, countDur}
    const op = fadeOut(t, o.t1); if (op <= 0 || t < o.t0) return '';
    const k = Ease.out(clamp((t - o.t0) / (o.countDur ?? 1.2)));
    const n = Math.round(lerp(o.from ?? 1, o.to, k));
    const s = popScale(t, o.t0, .3) * (k < 1 ? 1 : 1 + .08 * Math.max(0, 1 - (t - o.t0 - (o.countDur ?? 1.2)) / .2));
    return `<div class="day" style="top:${o.y ?? 140}px;left:${o.x ?? 540}px;transform:translateX(-50%) scale(${s});opacity:${op}"><div class="day-l">DAY</div><div class="day-n">${n.toLocaleString('en-US')}</div></div>`;
  },
  poster(o, t) { // {lines:[['ONLY EAT','w'],['TREES','r']], t0, t1}
    const op = fadeOut(t, o.t1); if (op <= 0 || t < o.t0) return '';
    const s = popScale(t, o.t0, .3);
    return `<div class="poster" style="top:${o.y ?? 120}px;transform:translateX(-50%) scale(${s});opacity:${op}">${o.lines.map(([txt, c], i) => `<div style="color:${c === 'r' ? '#E8253A' : c === 'y' ? '#FFD21F' : '#FFF6E2'};font-size:${o.sizes ? o.sizes[i] : (i ? 170 : 120)}px">${txt}</div>`).join('')}</div>`;
  },
  bubble(o, t) { // {text, x, y, t0, t1, tail:'down'|'left'}
    const op = fadeOut(t, o.t1, .15); if (op <= 0 || t < o.t0) return '';
    const s = popScale(t, o.t0, .25);
    return `<div class="bubble" style="left:${o.x}px;top:${o.y}px;transform:translate(-50%,-100%) scale(${s});opacity:${op};transform-origin:50% 100%">${o.text}<div class="tail"></div></div>`;
  },
  search(o, t) { // {text, t0, t1, typeDur}
    const op = fadeOut(t, o.t1, .3); if (op <= 0 || t < o.t0) return '';
    const s = popScale(t, o.t0, .3);
    const n = Math.floor(clamp((t - o.t0 - .25) / (o.typeDur ?? .9)) * o.text.length);
    const cur = Math.floor(t * 2.5) % 2 ? '|' : '&nbsp;';
    return `<div class="search" style="top:${o.y ?? 150}px;transform:translateX(-50%) scale(${s});opacity:${op}"><svg width="70" height="70" viewBox="0 0 70 70"><circle cx="28" cy="28" r="18" fill="none" stroke="#2b2b2b" stroke-width="8"/><path d="M42 42 L60 60" stroke="#2b2b2b" stroke-width="9" stroke-linecap="round"/></svg><span>${o.text.slice(0, n)}<span style="color:#888">${cur}</span></span></div>`;
  },
  title(o, t) { // {lines:['THE TREE','EATER'], t0, t1}
    const op = fadeOut(t, o.t1, .2); if (op <= 0 || t < o.t0) return '';
    const k = clamp((t - o.t0) / .25); const s = lerp(2.2, 1, Ease.out(k));
    return `<div class="title" style="top:${o.y ?? 1170}px;transform:translateX(-50%) scale(${s});opacity:${op * clamp(k * 3)}"><div>${o.lines[0]}</div><div class="red">${o.lines[1] || ''}</div></div>`;
  },
  label(o, t) { // small yellow label like years/date stamp
    const op = fadeOut(t, o.t1); if (op <= 0 || t < o.t0) return '';
    const s = popScale(t, o.t0, .3);
    return `<div class="loc" style="top:${o.y ?? 160}px;transform:translateX(-50%) scale(${s});opacity:${op}"><div class="loc-title" style="font-size:${o.size ?? 140}px">${o.text}</div></div>`;
  },
  flash(o, t) { const k = 1 - clamp((t - o.t0) / (o.dur ?? .25)); if (t < o.t0 || k <= 0) return ''; return `<div style="position:absolute;inset:0;background:${o.color || '#fff'};opacity:${k * (o.op ?? .8)}"></div>`; },
  fadeblack(o, t) { const k = o.out ? clamp((t - o.t0) / (o.dur ?? .5)) : 1 - clamp((t - o.t0) / (o.dur ?? .5)); if (t < o.t0 && !o.out) return ''; if (t < o.t0) return ''; return `<div style="position:absolute;inset:0;background:#000;opacity:${k}"></div>`; },
};

// Subscribe end card: scene dims, bell swings in and rings, button pops and gets "tapped" (rings again).
OVERLAY.endcard = function (o, t) {
  const lt = t - o.t0, tap = o.tapAt ?? .85;
  const dim = clamp(lt / .2) * .6;
  const inS = Ease.back(clamp(lt / .28));                       // bell pop-in
  const ringA = (q, d) => q < 0 ? 0 : Math.sin(q * 38) * 28 * Math.exp(-q * d);
  const swing = ringA(lt - .15, 3.2) + ringA(lt - tap, 3.6);       // two rings: on entry + on tap
  const wave = k => { const q = (lt - k) / .5; return q < 0 || q > 1 ? '' : `<path d="M-150,-60 Q-185,0 -150,60 M150,-60 Q185,0 150,60 M-185,-95 Q-235,0 -185,95 M185,-95 Q235,0 185,95" fill="none" stroke="#FFD21F" stroke-width="12" stroke-linecap="round" opacity="${(1 - q).toFixed(2)}" transform="scale(${(.85 + q * .35).toFixed(3)})"/>`; };
  const bell = `<svg width="520" height="460" viewBox="-260 -230 520 460" style="overflow:visible">
    <g>${wave(.15)}${wave(.45)}${wave(tap)}${wave(tap + .3)}</g>
    <g transform="rotate(${swing.toFixed(2)} 0 -150)">
      <circle cx="0" cy="-160" r="22" fill="#E8A91C" stroke="#2a1a10" stroke-width="10"/>
      <circle cx="${(-swing * 1.6).toFixed(1)}" cy="120" r="30" fill="#E8A91C" stroke="#2a1a10" stroke-width="10"/>
      <path d="M-120,90 Q-110,-10 -95,-70 Q-75,-145 0,-145 Q75,-145 95,-70 Q110,-10 120,90 Q140,100 140,112 L-140,112 Q-140,100 -120,90Z" fill="#FFD21F" stroke="#2a1a10" stroke-width="12" stroke-linejoin="round"/>
      <path d="M-62,-95 Q-80,-40 -82,30" fill="none" stroke="#fff6c8" stroke-width="16" stroke-linecap="round" opacity=".75"/>
    </g></svg>`;
  const bIn = Ease.back(clamp((lt - .12) / .28));
  const press = lt > tap ? 1 - .1 * Math.sin(clamp((lt - tap) / .18) * Math.PI) : 1;
  const done = lt > tap + .09;
  const sub = clamp((lt - .3) / .25);
  return `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(20,6,12,${(dim * .75).toFixed(2)}),rgba(10,2,6,${dim.toFixed(2)}))"></div>
    <div style="position:absolute;left:50%;top:${o.y ?? 640}px;transform:translate(-50%,-50%) scale(${inS.toFixed(3)});filter:drop-shadow(0 12px 0 rgba(0,0,0,.35))">${bell}</div>
    <div class="ec-btn" style="top:${(o.y ?? 640) + 330}px;transform:translate(-50%,-50%) scale(${(bIn * press).toFixed(3)});background:${done ? '#3a3a3a' : '#E8253A'}">${done ? (o.doneText || 'SUBSCRIBED ✓') : (o.text || 'SUBSCRIBE')}</div>
    <div class="ec-sub" style="top:${(o.y ?? 640) + 480}px;opacity:${sub};transform:translate(-50%,-50%) translateY(${((1 - sub) * 30).toFixed(1)}px)">${o.sub || 'FOR MORE WORST LIVES'}</div>`;
};

const OVERLAY_CSS = `
@font-face{font-family:Mont;src:url(../assets/fonts/Montserrat.ttf);font-weight:100 900}
@font-face{font-family:Anton;src:url(../assets/fonts/Anton.ttf)}
html,body{margin:0;background:#000;overflow:hidden}
#stage{position:relative;width:1080px;height:1920px;overflow:hidden}
#scene,#ov,#fx{position:absolute;inset:0}
.cap{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:36px;font-family:Mont;font-weight:900;font-size:${CAP.size}px;letter-spacing:-1px;line-height:1;
  -webkit-text-stroke:12px #000;paint-order:stroke fill;filter:drop-shadow(0 6px 0 rgba(0,0,0,.6));white-space:nowrap;transform:translateY(-50%)}
.loc{position:absolute;left:50%;text-align:center;white-space:nowrap;font-family:Anton;transform-origin:50% 30%}
.loc-title{font-size:150px;line-height:1;color:#FFF3D9;-webkit-text-stroke:13px #2a1a10;paint-order:stroke fill;filter:drop-shadow(0 6px 0 rgba(0,0,0,.35))}
.loc-sub{font-size:52px;line-height:1.1;color:#FFD21F;-webkit-text-stroke:9px #2a1a10;paint-order:stroke fill;margin-top:6px}
.day{position:absolute;text-align:center;font-family:Anton;transform-origin:50% 40%}
.day-l{font-size:58px;color:#FFD21F;-webkit-text-stroke:9px #2a1a10;paint-order:stroke fill;line-height:1}
.day-n{font-size:180px;color:#FFF;-webkit-text-stroke:14px #2a1a10;paint-order:stroke fill;line-height:1;filter:drop-shadow(0 6px 0 rgba(0,0,0,.4))}
.poster{position:absolute;left:50%;text-align:center;font-family:Anton;line-height:.98;-webkit-text-stroke:13px #1d1210;paint-order:stroke fill;filter:drop-shadow(0 6px 0 rgba(0,0,0,.45));transform-origin:50% 30%;white-space:nowrap}
.bubble{position:absolute;background:#fff;border-radius:42px;padding:26px 36px;font-family:Anton;font-size:64px;line-height:1.05;color:#222;text-align:center;box-shadow:0 8px 0 rgba(0,0,0,.25);max-width:420px}
.bubble .tail{position:absolute;left:50%;bottom:-38px;margin-left:-22px;border:22px solid transparent;border-top:40px solid #fff;border-bottom:0}
.search{position:absolute;left:50%;display:flex;white-space:nowrap;align-items:center;gap:18px;background:#fff;border-radius:70px;padding:16px 50px 16px 34px;min-width:560px;font-family:Anton;font-size:88px;color:#2b2b2b;box-shadow:0 10px 0 rgba(0,0,0,.3);transform-origin:50% 50%}
.ec-btn{position:absolute;left:50%;padding:34px 74px;border-radius:999px;font-family:Mont;font-weight:900;font-size:92px;color:#fff;letter-spacing:1px;white-space:nowrap;
  box-shadow:0 12px 0 rgba(0,0,0,.4), inset 0 -10px 0 rgba(0,0,0,.18);border:8px solid #fff}
.ec-sub{position:absolute;left:50%;font-family:Anton;font-size:76px;color:#FFD21F;-webkit-text-stroke:11px #2a1a10;paint-order:stroke fill;white-space:nowrap;filter:drop-shadow(0 6px 0 rgba(0,0,0,.4))}
.title{position:absolute;left:50%;text-align:center;font-family:Mont;font-weight:900;font-size:128px;line-height:.95;color:#fff;-webkit-text-stroke:16px #fff;paint-order:stroke fill;transform-origin:50% 50%;white-space:nowrap;
  text-shadow:0 0 40px rgba(255,255,255,.35)}
.title>div:first-child{color:#fff;-webkit-text-stroke:14px #1a1a1a}
.title .red{color:#E8253A;-webkit-text-stroke:14px #fff}
`;
