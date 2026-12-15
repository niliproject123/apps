/* Baby Monitor: animated top-down parents' bedroom at night (tutorial scene 2, sibling of house.js).
   window.drawNight(el) fills el with one responsive inline SVG (viewBox 360x500).
   Story loop (17.5 s): everyone sleeps -> baby stirs asleep, wakes up and cries -> the phone on the nightstand rings ->
   parents wake -> one sits up and feeds him -> the clock runs 10 minutes -> back to bed, all asleep.
   With prefers-reduced-motion the un-animated base styles show the "alert" moment. */
window.drawNight = function (el) {
  var FONT = 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
  var D = '17.5s', ARROW = String.fromCharCode(8594), i;
  /* The story was timed on a 14 s loop. q() stretches it to 17.5 s: +2.5 s before the cry (a long stirring phase,
     eyes still closed) and +1 s so the alert rings longer. Percentages are original-timeline values. */
  var q = function (p) { var s = 14 * p / 100; if (p >= 15) s += 2.5; if (p >= 35) s += 1; return +(s / 17.5 * 100).toFixed(2); };
  var pc = function (sec) { return +(sec / 17.5 * 100).toFixed(2); };
  var kf = function (name, list) { /* list of [[percents], css] in the original timeline */
    var out = '@keyframes ' + name + '{';
    for (var k = 0; k < list.length; k++) out += list[k][0].map(q).join('%,') + '%{' + list[k][1] + '}';
    return out + '}';
  };
  var gate = function (name, a, b) { /* visible only between a% and b% */
    return '@keyframes ' + name + '{0%,' + q(a) + '%{opacity:0}' + q(a + 2) + '%,' + q(b) + '%{opacity:1}' + q(b + 3) + '%,100%{opacity:0}}';
  };
  var hide = function (name, a, b) { /* hidden only between a% and b% */
    return '@keyframes ' + name + '{0%,' + q(a) + '%{opacity:1}' + q(a + 2) + '%,' + q(b) + '%{opacity:0}' + q(b + 3) + '%,100%{opacity:1}}';
  };
  var pop = function (name, a, b) { /* scale in at a%, out at b% */
    return '@keyframes ' + name + '{0%,' + q(a) + '%{transform:scale(0)}' + q(a + 2) + '%{transform:scale(1.18)}' + q(a + 4) + '%,' + q(b) + '%{transform:scale(1)}' + q(b + 3) + '%,100%{transform:scale(0)}}';
  };
  var osc = function (name, a, b, n, x, y, rest) { /* wiggle between x and y from a% to b% */
    var s = '@keyframes ' + name + '{0%,' + q(a) + '%{' + rest + '}';
    for (var k = 1; k < n; k++) s += q(a + (b - a) * k / n) + '%{' + (k % 2 ? x : y) + '}';
    return s + q(b) + '%,100%{' + rest + '}}';
  };
  /* baby (seconds): sleeps, stirs small, then wriggles bigger with eyes still shut, cries from 4.6 s,
     carried to the lap, carried back */
  var HOME = 'transform:translate(0px,0px) rotate(0deg)';
  var babyKf = '@keyframes nt-babymove{0%,' + pc(1.1) + '%{' + HOME + '}';
  for (i = 1; i <= 18; i++) {
    var ts = 1.1 + i * 0.39, big = ts >= 2.8;
    babyKf += pc(ts) + '%{transform:translate(' + (big ? (i % 2 ? 2 : -2) : 0) + 'px,' + (big ? (i % 3 ? 1 : -1) : 0) + 'px) rotate(' + (i % 2 ? 1 : -1) * (big ? 11 : 4) + 'deg)}';
  }
  babyKf += q(35) + '%{' + HOME + '}' + q(41) + '%,' + q(72) + '%{transform:translate(58px,50px) rotate(-40deg)}' + q(78) + '%,100%{' + HOME + '}}';

  var arc = function (cx, cy, r, a0, a1) {
    var p = function (a) { a = a * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); };
    return 'M' + p(a0) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(a1);
  };
  var wave = function (r, n) { /* crying arcs up-left and up-right of the baby */
    return '<path class="nt-wave nt-d' + n + '" d="' + arc(180, 176, r, 196, 236) + arc(180, 176, r, 304, 344) + '"/>';
  };
  var ring = function (r, n) { /* ringing arcs around the phone */
    return '<path class="nt-ringarc nt-d' + n + '" d="' + arc(320, 132, r, 140, 220) + arc(320, 132, r, 300, 350) + arc(320, 132, r, 20, 60) + '"/>';
  };
  var zzz = function (x, y, cls) {
    return '<g class="' + cls + '"><text class="nt-z nt-fx" x="' + x + '" y="' + y + '">z</text><text class="nt-z nt-z2 nt-fx" x="' + (x + 10) + '" y="' + (y - 9) + '">z</text><text class="nt-z nt-z3 nt-fx" x="' + (x + 20) + '" y="' + (y - 18) + '">z</text></g>';
  };
  var heart = function (x, y, cls) {
    return '<g transform="translate(' + x + ' ' + y + ')"><path class="nt-heart nt-fx ' + cls + '" d="M0 5C-11-3-6-12 0-6C6-12 11-3 0 5z" fill="#ff4fa3" stroke="#fff" stroke-width="1.2"/></g>';
  };
  var bang = function (x, y, n) {
    return '<g class="nt-bang nt-d' + n + '" style="transform-origin:' + x + 'px ' + (y + 16) + 'px"><path d="M' + x + ' ' + y + 'v9" stroke="#ff4fa3" stroke-width="4.5" stroke-linecap="round"/><circle cx="' + x + '" cy="' + (y + 16) + '" r="2.6" fill="#ff4fa3"/></g>';
  };

  var css = [
    '.nt-t{font:700 15px ' + FONT + ';fill:#f3eeff}',
    '.nt-cap{font:700 15px ' + FONT + ';fill:#f3eeff}',
    '.nt-z{font:800 15px ' + FONT + ';fill:#bfeaff}',
    '.nt-waaa{font:800 16px ' + FONT + ';fill:#ff6fb5}',
    '.nt-mm{font:800 14px ' + FONT + ';fill:#bfeaff;opacity:0}',
    '.nt-min10{font:800 15px ' + FONT + ';fill:#2a1166}',
    '.nt-fx,.nt-fxc{transform-box:fill-box;transform-origin:center}',
    '.nt-wave{fill:none;stroke:#ff4fa3;stroke-width:3;stroke-linecap:round}',
    '.nt-ringarc{fill:none;stroke:#ffd76a;stroke-width:3;stroke-linecap:round}',
    '.nt-baby{transform-origin:180px 192px}.nt-p1{transform-origin:122px 148px}.nt-p2{transform-origin:238px 148px}',
    '.nt-clock{transform-origin:22px 132px}.nt-min{transform-origin:40px 132px}.nt-beam{transform-origin:180px 10px}',
    '.nt-milk{transform-box:fill-box;transform-origin:50% 100%}',
    /* still frame (also used for reduced motion) = the alert moment */
    '.nt-zz,.nt-zzb,.nt-sleep,.nt-pc,.nt-sit,.nt-bottle,.nt-heart,.nt-lapse{opacity:0}',
    '.nt-phone{transform:rotate(-8deg)}.nt-baby{transform:rotate(8deg)}.nt-glow{opacity:.5}',
    '.nt-p1,.nt-p2{transform:translateY(3px) scale(1.1)}.nt-beam{transform:skewX(12deg)}',
    '@media (prefers-reduced-motion:no-preference){',
    '.nt-zz{animation:nt-h-zz ' + D + ' linear infinite}.nt-zzb{animation:nt-h-zzb ' + D + ' linear infinite}',
    '.nt-z{animation:nt-float 2s ease-in infinite}.nt-z2{animation-delay:-.66s}.nt-z3{animation-delay:-1.33s}',
    '.nt-sleep{animation:nt-h-sleep ' + D + ' linear infinite}.nt-cry{animation:nt-g-cry ' + D + ' linear infinite}',
    '.nt-noise{animation:nt-g-noise ' + D + ' linear infinite}',
    '.nt-baby{animation:nt-babymove ' + D + ' ease-in-out infinite}',
    '.nt-wave{animation:nt-blink 1s ease-in-out infinite}.nt-ringarc{animation:nt-blink .6s ease-in-out infinite}',
    '.nt-d2{animation-delay:.15s}.nt-d3{animation-delay:.3s}',
    '.nt-waaa{animation:nt-yell 1s ease-in-out infinite}',
    '.nt-mm{animation:nt-g-mm ' + D + ' linear infinite}',
    '.nt-tear{animation:nt-drip 1s ease-in infinite}.nt-tear2{animation-delay:-.5s}',
    '.nt-alert{animation:nt-g-alert ' + D + ' linear infinite}.nt-glow{animation:nt-ping 1.2s ease-out infinite}',
    '.nt-phone{animation:nt-shake ' + D + ' ease-in-out infinite}',
    '.nt-bubble{animation:nt-pop ' + D + ' ease-out infinite}',
    '.nt-pc{animation:nt-h-pc ' + D + ' linear infinite}.nt-po{animation:nt-g-po ' + D + ' linear infinite}',
    '.nt-bang{animation:nt-bangpop ' + D + ' ease-out infinite}',
    '.nt-p1{animation:nt-perk ' + D + ' ease-in-out infinite}.nt-p2{animation:nt-situp ' + D + ' ease-in-out infinite}',
    '.nt-sit{animation:nt-g-sit ' + D + ' linear infinite}.nt-bottle{animation:nt-g-bottle ' + D + ' linear infinite}',
    '.nt-milk{animation:nt-drink ' + D + ' linear infinite}',
    '.nt-heart{animation:nt-g-heart ' + D + ' linear infinite,nt-rise 2s ease-out infinite}.nt-h2{animation-delay:0s,-1s}',
    '.nt-clock{animation:nt-grow ' + D + ' ease-in-out infinite}.nt-min{animation:nt-sweep ' + D + ' linear infinite}',
    '.nt-wedge{animation:nt-fill ' + D + ' linear infinite}.nt-lapse{animation:nt-g-lapse ' + D + ' linear infinite}',
    '.nt-pill{animation:nt-pillpop ' + D + ' ease-out infinite}',
    '.nt-beam{animation:nt-moon ' + D + ' ease-in-out infinite}.nt-star{animation:nt-blink 2.4s ease-in-out infinite}',
    '}',
    hide('nt-h-zz', 20, 84), hide('nt-h-zzb', 7, 84), hide('nt-h-sleep', 15, 35), gate('nt-g-cry', 15, 35), gate('nt-g-noise', 16, 34),
    '@keyframes nt-float{0%{transform:translate(0,4px) scale(.6);opacity:0}25%{opacity:1}100%{transform:translate(9px,-16px) scale(1.1);opacity:0}}',
    babyKf,
    '@keyframes nt-blink{0%,100%{opacity:.2}50%{opacity:1}}',
    '@keyframes nt-yell{0%,100%{transform:scale(.9) rotate(-4deg)}50%{transform:scale(1.1) rotate(3deg)}}',
    '@keyframes nt-drip{0%{transform:translateY(-2px);opacity:0}25%{opacity:1}100%{transform:translateY(8px);opacity:0}}',
    '@keyframes nt-ping{0%{transform:scale(.6);opacity:.8}100%{transform:scale(1.5);opacity:0}}',
    gate('nt-g-alert', 20, 35),
    osc('nt-shake', 20, 37, 30, 'transform:rotate(-10deg)', 'transform:rotate(10deg)', 'transform:none'),
    pop('nt-pop', 20, 35), pop('nt-bangpop', 23, 30),
    hide('nt-h-pc', 22, 79), gate('nt-g-po', 22, 79),
    kf('nt-perk', [[[0,22],'transform:none'],[[25,76],'transform:translateY(3px) scale(1.1)'],[[80,100],'transform:none']]),
    kf('nt-situp', [[[0,22],'transform:none'],[[25,34],'transform:translateY(3px) scale(1.1)'],[[40,72],'transform:translateY(34px) scale(1.12)'],[[79,100],'transform:none']]),
    gate('nt-g-sit', 37, 72), gate('nt-g-bottle', 41, 69), gate('nt-g-heart', 43, 69),
    kf('nt-drink', [[[0,43],'transform:scaleY(1)'],[[68,100],'transform:scaleY(.15)']]),
    '@keyframes nt-rise{0%{transform:translateY(4px) scale(.5)}100%{transform:translateY(-22px) scale(1.15)}}',
    kf('nt-grow', [[[0,46],'transform:none'],[[50,66],'transform:scale(1.45)'],[[70,100],'transform:none']]),
    kf('nt-sweep', [[[0,51],'transform:rotate(0deg)'],[[64,88],'transform:rotate(60deg)'],[[96,100],'transform:rotate(0deg)']]),
    kf('nt-fill', [[[0,51],'stroke-dasharray:0 360'],[[64,70],'stroke-dasharray:60 360'],[[71,100],'stroke-dasharray:0 360']]),
    gate('nt-g-lapse', 49, 66), pop('nt-pillpop', 49, 65),
    kf('nt-moon', [[[0,50],'transform:skewX(12deg)'],[[65,88],'transform:skewX(-6deg)'],[[99,100],'transform:skewX(12deg)']]),
    /* "mm..." while the baby stirs asleep */
    '@keyframes nt-g-mm{0%,' + pc(2.2) + '%{opacity:0}' + pc(2.7) + '%,' + pc(4.3) + '%{opacity:1}' + pc(4.6) + '%,100%{opacity:0}}'
  ].join('');

  var grad = function (id, a, b) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  };
  var defs = '<defs>' +
    '<filter id="nt-glowf" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    grad('nt-floor', '#1c2f86', '#231459') + grad('nt-alertg', '#ff4fa3', '#ff3b5f') + grad('nt-blanket', '#9a6bff', '#6f43e0') +
    '<linearGradient id="nt-beamg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfeaff" stop-opacity=".34"/><stop offset="1" stop-color="#bfeaff" stop-opacity="0"/></linearGradient>' +
    '<pattern id="nt-plank" width="34" height="50" patternUnits="userSpaceOnUse"><path d="M0 0V50M17 0V50M0 25H17M17 12H34" fill="none" stroke="#b9a6ff" stroke-width="1" opacity=".13"/></pattern>' +
    '<pattern id="nt-dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="6" cy="7" r="1.8" fill="#ffc94d" opacity=".55"/><circle cx="19" cy="20" r="1.8" fill="#ff9fd2" opacity=".5"/></pattern>' +
    '<clipPath id="nt-clip"><rect x="8" y="8" width="344" height="438" rx="14"/></clipPath>' +
    '</defs>';

  var room = '<g clip-path="url(#nt-clip)">' +
    '<rect x="8" y="8" width="344" height="438" fill="url(#nt-floor)"/><rect x="8" y="8" width="344" height="438" fill="url(#nt-plank)"/>' +
    /* rug, slippers, teddy, plant */
    '<rect x="44" y="326" width="274" height="108" rx="28" fill="#28e0d0" opacity=".13"/><rect x="54" y="336" width="254" height="88" rx="20" fill="none" stroke="#28e0d0" stroke-width="2" opacity=".2"/>' +
    '<rect x="26" y="262" width="13" height="24" rx="6.5" fill="#ff7db8"/><rect x="44" y="266" width="13" height="24" rx="6.5" fill="#ff7db8"/><path d="M26 270h13M44 274h13" stroke="#e0387f" stroke-width="3"/>' +
    '<circle cx="309" cy="283" r="5" fill="#c98a4b"/><circle cx="327" cy="283" r="5" fill="#c98a4b"/><circle cx="318" cy="292" r="11" fill="#e0a868"/><ellipse cx="318" cy="312" rx="12" ry="11" fill="#c98a4b"/>' +
    '<circle cx="314" cy="290" r="1.6" fill="#2a1166"/><circle cx="322" cy="290" r="1.6" fill="#2a1166"/><ellipse cx="318" cy="295" rx="3" ry="2.2" fill="#fff1d6"/>' +
    '<circle cx="38" cy="416" r="13" fill="#3df5a0"/><path d="M38 403V429M25 416H51" stroke="#18a86a" stroke-width="3" stroke-linecap="round"/>' +
    /* nightstands */
    '<rect x="14" y="104" width="54" height="58" rx="10" fill="#4a2f9e" stroke="#7a55d8" stroke-width="2"/><rect x="294" y="104" width="52" height="58" rx="10" fill="#4a2f9e" stroke="#7a55d8" stroke-width="2"/>' +
    /* bed: headboard, sheet, pillows */
    '<rect x="72" y="88" width="218" height="20" rx="8" fill="#ffc94d"/><rect x="78" y="98" width="206" height="312" rx="13" fill="#3f2f9c"/>' +
    '<rect x="90" y="110" width="64" height="48" rx="13" fill="#efe6ff"/><rect x="206" y="110" width="64" height="48" rx="13" fill="#efe6ff"/>' +
    /* pyjama shoulders, then the blanket over them */
    '<ellipse cx="122" cy="178" rx="27" ry="15" fill="#28b8e0"/><ellipse cx="238" cy="178" rx="27" ry="15" fill="#ff7db8"/>' +
    '<rect x="78" y="186" width="206" height="224" rx="13" fill="url(#nt-blanket)"/><rect x="78" y="186" width="206" height="224" rx="13" fill="url(#nt-dots)"/>' +
    '<ellipse cx="122" cy="296" rx="27" ry="92" fill="#fff" opacity=".09"/><ellipse cx="238" cy="296" rx="27" ry="92" fill="#fff" opacity=".09"/>' +
    '<rect x="78" y="186" width="206" height="22" rx="10" fill="#c9b3ff"/>' +
    /* moonlight through the window */
    '<g class="nt-beam"><path d="M128 10H232L262 330H98z" fill="url(#nt-beamg)"/>' +
    '<g filter="url(#nt-glowf)"><path d="M172 30a15 15 0 1 0 17 22a12 12 0 0 1-17-22z" fill="#ffe9a6"/>' +
    '<g fill="#fff"><circle class="nt-star" cx="205" cy="32" r="2.2"/><circle class="nt-star nt-d3" cx="150" cy="48" r="1.8"/><circle class="nt-star nt-d2" cx="216" cy="58" r="1.6"/></g></g></g>' +
    '</g>';

  var walls = '<g fill="none" stroke-linecap="round" filter="url(#nt-glowf)">' +
    '<path d="M296 446H22a14 14 0 0 1-14-14V22a14 14 0 0 1 14-14H338a14 14 0 0 1 14 14V432a14 14 0 0 1-14 14H336" stroke="#9a70ff" stroke-width="5"/>' +
    '<path d="M128 8H232" stroke="#bfeaff" stroke-width="6"/></g>' +
    '<path d="M296 446A40 40 0 0 1 336 406" fill="none" stroke="#ffc94d" stroke-width="1.500" opacity=".5" stroke-dasharray="3 4"/>';

  var parent = function (cx, hair, long, cls) { /* head seen from above, lying on the pillow */
    return '<g class="' + cls + '">' +
      (long ? '<ellipse cx="' + cx + '" cy="143" rx="21" ry="18" fill="' + hair + '"/>' : '') +
      '<circle cx="' + cx + '" cy="148" r="15" fill="#ffd7b5"/>' +
      '<path d="M' + (cx - 15) + ' 147a15 15 0 0 1 30 0q-15-11-30 0z" fill="' + hair + '" stroke="' + hair + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="' + (cx - 9) + '" cy="154" r="3" fill="#ff8fa8" opacity=".7"/><circle cx="' + (cx + 9) + '" cy="154" r="3" fill="#ff8fa8" opacity=".7"/>' +
      '<g class="nt-pc" fill="none" stroke="#6b3a1e" stroke-width="2" stroke-linecap="round"><path d="M' + (cx - 9) + ' 149q3 3 6 0M' + (cx + 3) + ' 149q3 3 6 0M' + (cx - 2.5) + ' 157q2.500 2 5 0"/></g>' +
      '<g class="nt-po"><circle cx="' + (cx - 6) + '" cy="149.500" r="2.600" fill="#3a1e12"/><circle cx="' + (cx + 6) + '" cy="149.500" r="2.600" fill="#3a1e12"/>' +
      '<circle cx="' + (cx - 5.2) + '" cy="148.700" r=".9" fill="#fff"/><circle cx="' + (cx + 6.8) + '" cy="148.700" r=".9" fill="#fff"/><ellipse cx="' + cx + '" cy="157.500" rx="2.400" ry="2" fill="#b3204f"/></g></g>';
  };

  /* the parent who sits up: shoulders and arms appear on top of the blanket */
  var sitBack = '<g class="nt-sit"><ellipse cx="238" cy="190" rx="31" ry="16" fill="#ff7db8"/>' +
    '<path d="M211 192Q198 226 214 244M265 192Q278 200 268 212" fill="none" stroke="#ff7db8" stroke-width="10" stroke-linecap="round"/></g>';
  var sitHands = '<g class="nt-sit"><circle cx="215" cy="245" r="6" fill="#ffd7b5"/><circle cx="267" cy="213" r="6" fill="#ffd7b5"/></g>';

  var baby = '<g class="nt-baby">' +
    '<rect x="167" y="184" width="26" height="36" rx="12" fill="#28e0d0"/><path d="M167 196H193M167 207H193" stroke="#b5fff6" stroke-width="3" opacity=".7"/>' +
    '<circle cx="180" cy="176" r="13" fill="#ffd7b5"/><path d="M174.500 165q5.500-6 11 0" fill="none" stroke="#a0643a" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="172" cy="180" r="2.800" fill="#ff8fa8" opacity=".7"/><circle cx="188" cy="180" r="2.800" fill="#ff8fa8" opacity=".7"/>' +
    '<g class="nt-sleep" fill="none" stroke-width="2" stroke-linecap="round"><path d="M172.500 175q2.500 2.500 5 0M182.500 175q2.500 2.500 5 0" stroke="#6b3a1e"/><path d="M177.500 182q2.500 2 5 0" stroke="#c0506e"/></g>' +
    '<g class="nt-cry"><path d="M172.500 172.500l4.500 2.500-4.500 2.500M187.500 172.500l-4.500 2.500 4.500 2.500" fill="none" stroke="#6b3a1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<ellipse cx="180" cy="182.500" rx="4.500" ry="4" fill="#b3204f"/><ellipse cx="180" cy="184.500" rx="2.500" ry="1.600" fill="#ff7b9c"/>' +
    '<circle cx="164" cy="192" r="4.500" fill="#ffd7b5"/><circle cx="196" cy="192" r="4.500" fill="#ffd7b5"/>' +
    '<path class="nt-tear nt-fx" d="M169 177q-3 4.500 0 6q3-1.500 0-6z" fill="#7fdcff"/><path class="nt-tear nt-tear2 nt-fx" d="M191 177q-3 4.500 0 6q3-1.500 0-6z" fill="#7fdcff"/></g>' +
    /* bottle: nipple at the mouth, milk drains while feeding */
    '<g class="nt-bottle" transform="rotate(95 180 182)"><path d="M176.500 170q3.500 15 7 0z" fill="#ffb37a"/><rect x="173" y="165" width="14" height="6" rx="2.500" fill="#ffc94d"/>' +
    '<rect x="172.500" y="135" width="15" height="31" rx="5.500" fill="#7fdcff" fill-opacity=".35" stroke="#fff" stroke-width="2"/><rect class="nt-milk" x="175" y="139" width="10" height="25" rx="3.500" fill="#fff"/></g>' +
    '</g>';

  var fx = zzz(140, 106, 'nt-zz') + zzz(256, 106, 'nt-zz') + zzz(186, 150, 'nt-zzb') +
    '<text class="nt-mm nt-fx" x="180" y="134" text-anchor="middle">mm...</text>' +
    '<g class="nt-noise">' + wave(21, 1) + wave(29, 2) + '<text class="nt-waaa nt-fx" x="180" y="134" text-anchor="middle">Waaa!</text></g>' +
    bang(98, 108, 1) + bang(262, 108, 2) + heart(288, 232, '') + heart(200, 226, 'nt-h2');

  var phone =
    '<g class="nt-alert"><circle class="nt-glow nt-fx" cx="320" cy="132" r="26" fill="#ff4fa3"/>' + ring(25, 1) + ring(33, 2) + '</g>' +
    '<g class="nt-phone nt-fxc"><rect x="308" y="112" width="24" height="40" rx="5.500" fill="#150a38" stroke="#28e0d0" stroke-width="2.500" filter="url(#nt-glowf)"/>' +
    '<rect x="312" y="117" width="16" height="28" rx="2.500" fill="#28e0d0" opacity=".22"/>' +
    '<g class="nt-alert"><rect x="312" y="117" width="16" height="28" rx="2.500" fill="url(#nt-alertg)"/><path d="M320 123a4.500 4.500 0 0 0-4.500 4.500v5l-1.500 2.500h12l-1.500-2.500v-5A4.500 4.500 0 0 0 320 123zM318 137.500a2 2 0 0 0 4 0z" fill="#fff"/></g></g>' +
    '<g class="nt-bubble" style="transform-origin:318px 100px"><path d="M300 76L318 102L326 76z" fill="url(#nt-alertg)"/>' +
    '<rect x="266" y="48" width="76" height="32" rx="16" fill="url(#nt-alertg)" stroke="#fff" stroke-width="1.500"/>' +
    '<text class="nt-t" x="304" y="69.500" text-anchor="middle" fill="#fff">Alert!</text></g>';

  var clock = '<g class="nt-clock"><circle cx="40" cy="132" r="20" fill="#fff7e0" stroke="#ffc94d" stroke-width="4.500" filter="url(#nt-glowf)"/>' +
    '<circle class="nt-wedge" cx="40" cy="132" r="8" fill="none" stroke="#ff4fa3" stroke-width="16" opacity=".6" pathLength="360" stroke-dasharray="0 360" transform="rotate(-90 40 132)"/>' +
    '<path d="M40 115v4M40 145v4M23 132h4M53 132h4" stroke="#8b5cff" stroke-width="2.200" stroke-linecap="round"/>' +
    '<path d="M40 132H50" stroke="#2a1166" stroke-width="3.500" stroke-linecap="round"/>' +
    '<path class="nt-min" d="M40 132V117" stroke="#2a1166" stroke-width="2.600" stroke-linecap="round"/><circle cx="40" cy="132" r="2.600" fill="#ff4fa3"/></g>' +
    '<g class="nt-lapse"><g class="nt-pill" style="transform-origin:46px 190px"><rect x="14" y="174" width="66" height="30" rx="15" fill="#ffc94d" stroke="#fff" stroke-width="1.500"/>' +
    '<text class="nt-min10" x="47" y="194.500" text-anchor="middle">10 min</text></g></g>';

  var caption = '<rect x="8" y="456" width="344" height="36" rx="18" fill="#8b5cff" opacity=".24"/>' +
    '<text class="nt-cap" x="180" y="479" text-anchor="middle" textLength="236" lengthAdjust="spacingAndGlyphs">Alert ' + ARROW + ' feed ' + ARROW + ' back to sleep.</text>';

  el.innerHTML = '<svg viewBox="0 0 360 500" width="100%" style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" role="img" ' +
    'aria-label="Top-down bedroom at night: the baby sleeping between the parents wiggles and cries, the phone on the nightstand rings an alert, the parents wake up, feed him for ten minutes and everyone goes back to sleep">' +
    '<style>' + css + '</style>' + defs + room + walls +
    parent(122, '#5a2d1e', false, 'nt-p1') + sitBack + parent(238, '#a0643a', true, 'nt-p2') + baby + sitHands + fx + phone + clock + caption + '</svg>';
};
