/* Baby Monitor: animated top-down home for the tutorial's last screen (Hebrew labels, safe inside an RTL page:
   the svg is forced to direction:ltr so the layout is never mirrored, each label sets direction:rtl itself).
   window.drawHouse(el) fills el with one responsive inline SVG (viewBox 360x500).
   Story loop (8 s): baby sleeps -> wakes and cries -> the earbud's microphone hears it ->
   Bluetooth pulses run through the doorways -> the phone in the living room rings.
   With prefers-reduced-motion the un-animated base styles show the "alert" moment. */
window.drawHouse = function (el) {
  var LINK = 'M163 103C192 110 206 136 206 168C206 204 66 184 66 218C66 244 66 268 66 291';
  var FONT = 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif';

  /* keyframe helpers; all percentages are of the 8 s loop */
  var gate = function (name, a, b) { /* visible only between a% and b% */
    return '@keyframes ' + name + '{0%,' + a + '%{opacity:0}' + (a + 2) + '%,' + b + '%{opacity:1}' + (b + 3) + '%,100%{opacity:0}}';
  };
  var osc = function (name, a, b, n, x, y, rest) { /* wiggle between x and y from a% to b% */
    var s = '@keyframes ' + name + '{0%,' + a + '%{' + rest + '}';
    for (var i = 1; i < n; i++) s += (a + (b - a) * i / n).toFixed(1) + '%{' + (i % 2 ? x : y) + '}';
    return s + b + '%,100%{' + rest + '}}';
  };
  var pulseKf = '', pulseCss = '', pulses = '', i;
  for (i = 0; i < 4; i++) { /* four Bluetooth pulses, one after the other */
    var p0 = 33 + i * 9;
    pulseKf += '@keyframes hb-p' + i + '{0%,' + p0 + '%{stroke-dashoffset:7}' + (p0 + 20) + '%,100%{stroke-dashoffset:-101}}';
    pulseCss += '.hb-p' + i + '{animation:hb-p' + i + ' 8s linear infinite}';
    pulses += '<path class="hb-pulse hb-p' + i + '" pathLength="100" d="' + LINK + '" style="stroke-dashoffset:' + (-14 - i * 24) + '"/>';
  }
  var wave = function (r, n) {
    return '<path class="hb-wave hb-d' + n + '" d="M' + (76 + r) + ' ' + (60 - r * 0.8) + 'q' + (r * 0.45) + ' ' + (r * 0.8) + ' 0 ' + (r * 1.6) + '"/>';
  };
  var ring = function (r, n) { /* ringing arcs left and upper-right of the phone */
    var k = r * 0.64, m = r * 0.77;
    return '<path class="hb-ringarc hb-d' + n + '" d="M' + (66 - m) + ' ' + (312 - k) + 'A' + r + ' ' + r + ' 0 0 0 ' + (66 - m) + ' ' + (312 + k) +
      'M' + (66 + r * 0.5) + ' ' + (312 - r * 0.87) + 'A' + r + ' ' + r + ' 0 0 1 ' + (66 + r * 0.98) + ' ' + (312 - r * 0.2) + '"/>';
  };

  var css = [
    '.hb-t{font:700 14px ' + FONT + ';fill:#f3eeff}',
    '.hb-t,.hb-cap,.hb-waaa{direction:rtl;unicode-bidi:embed}',
    '.hb-cap{font:700 15px ' + FONT + ';fill:#f3eeff}',
    '.hb-z{font:800 14px ' + FONT + ';fill:#bfeaff}',
    '.hb-waaa{font:800 15px ' + FONT + ';fill:#ff6fb5}',
    '.hb-fx,.hb-fxc{transform-box:fill-box;transform-origin:center}',
    '.hb-wave{fill:none;stroke:#ff4fa3;stroke-width:3;stroke-linecap:round}',
    '.hb-ringarc{fill:none;stroke:#ffd76a;stroke-width:3;stroke-linecap:round}',
    '.hb-pulse{fill:none;stroke:#eaffff;stroke-width:5;stroke-linecap:round;stroke-dasharray:6 200}',
    '.hb-dash{stroke-dasharray:2 7}',
    /* still frame (also used for reduced motion) = the alert moment */
    '.hb-zz,.hb-sleep{opacity:0}.hb-phone{transform:rotate(-7deg)}.hb-mring{opacity:.55}',
    '@media (prefers-reduced-motion:no-preference){',
    '.hb-zz{animation:hb-calm 8s linear infinite}.hb-sleep{animation:hb-calm 8s linear infinite}',
    '.hb-cry{animation:hb-crying 8s linear infinite}',
    '.hb-z{animation:hb-float 2s ease-in infinite}.hb-z2{animation-delay:-.66s}.hb-z3{animation-delay:-1.33s}',
    '.hb-crib{animation:hb-wob 8s ease-in-out infinite}',
    '.hb-noise{animation:hb-g-noise 8s linear infinite}',
    '.hb-wave{animation:hb-blink 1s ease-in-out infinite}.hb-ringarc{animation:hb-blink .6s ease-in-out infinite}',
    '.hb-d2{animation-delay:.15s}.hb-d3{animation-delay:.3s}',
    '.hb-waaa{animation:hb-yell 1s ease-in-out infinite}',
    '.hb-tear{animation:hb-drip 1s ease-in infinite}.hb-tear2{animation-delay:-.5s}',
    '.hb-mic{animation:hb-g-mic 8s linear infinite}.hb-mring{animation:hb-ping 1.2s ease-out infinite}',
    '.hb-dash{animation:hb-march 1s linear infinite}',
    pulseCss,
    '.hb-alert{animation:hb-g-alert 8s linear infinite}',
    '.hb-phone{animation:hb-shake 8s ease-in-out infinite}',
    '.hb-arms{animation:hb-lift 8s ease-in-out infinite}.hb-head{animation:hb-perk 8s ease-in-out infinite}',
    '.hb-bubble{animation:hb-pop 8s ease-out infinite}',
    '.hb-bt{animation:hb-btglow 2s ease-in-out infinite}',
    '}',
    '@keyframes hb-calm{0%,24%{opacity:1}26%,88%{opacity:0}91%,100%{opacity:1}}',
    '@keyframes hb-crying{0%,24%{opacity:0}26%,88%{opacity:1}91%,100%{opacity:0}}',
    '@keyframes hb-float{0%{transform:translate(0,4px) scale(.6);opacity:0}25%{opacity:1}100%{transform:translate(9px,-16px) scale(1.1);opacity:0}}',
    osc('hb-wob', 26, 86, 12, 'transform:rotate(-2.2deg)', 'transform:rotate(2.2deg)', 'transform:none'),
    gate('hb-g-noise', 26, 84), gate('hb-g-mic', 30, 84), gate('hb-g-alert', 53, 84),
    '@keyframes hb-blink{0%,100%{opacity:.2}50%{opacity:1}}',
    '@keyframes hb-yell{0%,100%{transform:scale(.9) rotate(-5deg)}50%{transform:scale(1.1) rotate(-9deg)}}',
    '@keyframes hb-drip{0%{transform:translateY(-2px);opacity:0}25%{opacity:1}100%{transform:translateY(9px);opacity:0}}',
    '@keyframes hb-ping{0%{transform:scale(.6);opacity:.9}100%{transform:scale(1.9);opacity:0}}',
    '@keyframes hb-march{to{stroke-dashoffset:-18}}',
    pulseKf,
    osc('hb-shake', 53, 85, 16, 'transform:rotate(-9deg)', 'transform:rotate(9deg)', 'transform:none'),
    '@keyframes hb-lift{0%,53%{transform:none}57%,84%{transform:translateY(-4px)}89%,100%{transform:none}}',
    '@keyframes hb-perk{0%,53%{transform:none}57%,84%{transform:translateY(-4px) scale(1.07)}89%,100%{transform:none}}',
    '@keyframes hb-pop{0%,53%{transform:scale(0)}57%{transform:scale(1.18)}60%,84%{transform:scale(1)}88%,100%{transform:scale(0)}}',
    '@keyframes hb-btglow{0%,100%{opacity:.35}50%{opacity:1}}'
  ].join('');

  var grad = function (id, a, b) {
    return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  };
  var defs = '<defs>' +
    '<filter id="hb-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    grad('hb-f-nur', '#5c2396', '#37177c') + grad('hb-f-bath', '#0f5a66', '#12406c') + grad('hb-f-liv', '#17468a', '#1c2c78') +
    grad('hb-f-bed', '#632062', '#3d1663') + grad('hb-f-kit', '#3d2c78', '#2b1f5c') + grad('hb-ear', '#ffffff', '#c3b2ff') +
    grad('hb-alertg', '#ff4fa3', '#ff3b5f') +
    '<pattern id="hb-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="5" cy="6" r="1.6" fill="#ff9fd2" opacity=".22"/><circle cx="16" cy="17" r="1.6" fill="#ffc94d" opacity=".2"/></pattern>' +
    '<pattern id="hb-tile" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="#7ff5ea" stroke-width="1" opacity=".16"/></pattern>' +
    '<pattern id="hb-check" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#ffc94d" opacity=".13"/></pattern>' +
    '<pattern id="hb-plank" width="34" height="50" patternUnits="userSpaceOnUse"><path d="M0 0V50M17 0V50M0 25H17M17 12H34" fill="none" stroke="#b9a6ff" stroke-width="1" opacity=".13"/></pattern>' +
    '<clipPath id="hb-clip"><rect x="8" y="8" width="344" height="438" rx="14"/></clipPath>' +
    '<marker id="hb-arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffc94d"/></marker>' +
    '</defs>';

  var floors = '<g clip-path="url(#hb-clip)">' +
    '<rect x="8" y="8" width="218" height="160" fill="url(#hb-f-nur)"/><rect x="8" y="8" width="218" height="160" fill="url(#hb-dots)"/>' +
    '<rect x="226" y="8" width="126" height="160" fill="url(#hb-f-bath)"/><rect x="226" y="8" width="126" height="160" fill="url(#hb-tile)"/>' +
    '<rect x="8" y="168" width="344" height="50" fill="#2b1d63"/><rect x="8" y="168" width="344" height="50" fill="url(#hb-plank)"/>' +
    '<rect x="8" y="218" width="212" height="228" fill="url(#hb-f-liv)"/>' +
    '<rect x="220" y="218" width="132" height="118" fill="url(#hb-f-bed)"/>' +
    '<rect x="220" y="336" width="132" height="110" fill="url(#hb-f-kit)"/><rect x="220" y="336" width="132" height="110" fill="url(#hb-check)"/>' +
    '</g>';

  var furniture =
    /* nursery: play rug, toy ball */
    '<circle cx="150" cy="100" r="44" fill="#3df5a0" opacity=".1"/><circle cx="150" cy="100" r="30" fill="#3df5a0" opacity=".08"/>' +
    '<circle cx="207" cy="66" r="9" fill="#ffc94d"/><path d="M198 66a9 9 0 0 1 18 0" fill="#ff4fa3"/><circle cx="207" cy="66" r="2.5" fill="#fff"/>' +
    /* bathroom: tub, mat, toilet */
    '<rect x="240" y="20" width="100" height="46" rx="16" fill="#e9fbff"/><rect x="247" y="27" width="86" height="32" rx="12" fill="#28e0d0" opacity=".75"/>' +
    '<circle cx="262" cy="38" r="5" fill="#fff" opacity=".7"/><circle cx="273" cy="46" r="3.5" fill="#fff" opacity=".7"/><circle cx="328" cy="43" r="3" fill="#8b5cff"/>' +
    '<rect x="246" y="78" width="46" height="22" rx="8" fill="#ff4fa3" opacity=".7"/>' +
    '<rect x="330" y="98" width="14" height="32" rx="4" fill="#cfd8ff"/><ellipse cx="316" cy="114" rx="14" ry="11" fill="#e9fbff"/><ellipse cx="315" cy="114" rx="8" ry="6" fill="#7fd9ee"/>' +
    /* hall: runner, plant, doormat */
    '<rect x="238" y="181" width="88" height="24" rx="8" fill="#8b5cff" opacity=".28"/>' +
    '<circle cx="338" cy="193" r="9" fill="#3df5a0"/><circle cx="338" cy="193" r="4" fill="#18a86a"/>' +
    '<rect x="14" y="181" width="16" height="24" rx="4" fill="#ffc94d" opacity=".55"/>' +
    /* bedroom: rug, double bed */
    '<ellipse cx="266" cy="300" rx="30" ry="22" fill="#ff4fa3" opacity=".14"/>' +
    '<rect x="262" y="246" width="82" height="78" rx="9" fill="#efe6ff"/><rect x="262" y="246" width="54" height="78" rx="9" fill="#8b5cff"/><path d="M308 246V324" stroke="#b79cff" stroke-width="5"/>' +
    '<rect x="321" y="252" width="18" height="30" rx="6" fill="#fff"/><rect x="321" y="288" width="18" height="30" rx="6" fill="#fff"/>' +
    /* kitchen: counter with stove and sink, table with stools */
    '<rect x="322" y="344" width="24" height="96" rx="5" fill="#d9ccff"/><rect x="325" y="348" width="18" height="38" rx="4" fill="#2a1a52"/>' +
    '<g fill="none" stroke="#ff6b6b" stroke-width="2"><circle cx="334" cy="358" r="4.5"/><circle cx="334" cy="376" r="4.5"/></g>' +
    '<rect x="326" y="400" width="16" height="30" rx="5" fill="#28e0d0" opacity=".8"/>' +
    '<circle cx="264" cy="368" r="8" fill="#ff4fa3"/><circle cx="286" cy="418" r="8" fill="#ff4fa3"/><circle cx="270" cy="396" r="20" fill="#ffc94d"/><circle cx="270" cy="396" r="14" fill="#ffe08f"/>' +
    /* living room: rug, sofa, lamp, plant */
    '<rect x="24" y="282" width="150" height="80" rx="22" fill="#28e0d0" opacity=".12"/><rect x="34" y="292" width="130" height="60" rx="16" fill="none" stroke="#28e0d0" stroke-width="2" opacity=".2"/>' +
    '<rect x="18" y="372" width="96" height="64" rx="16" fill="#e0387f"/><rect x="26" y="378" width="38" height="36" rx="10" fill="#ff7db8"/><rect x="68" y="378" width="38" height="36" rx="10" fill="#ff7db8"/>' +
    '<circle cx="140" cy="422" r="15" fill="#ffc94d" opacity=".25"/><circle cx="140" cy="422" r="8" fill="#ffc94d"/>' +
    '<circle cx="196" cy="424" r="12" fill="#3df5a0"/><path d="M196 412V436M184 424H208" stroke="#18a86a" stroke-width="3" stroke-linecap="round"/>';

  var walls = '<g fill="none" stroke="#9a70ff" stroke-width="5" stroke-linecap="round" filter="url(#hb-glow)">' +
    '<path d="M8 178V22a14 14 0 0 1 14-14H338a14 14 0 0 1 14 14V432a14 14 0 0 1-14 14H22a14 14 0 0 1-14-14V208"/>' +
    '<path d="M8 168H188M224 168H280M316 168H352M226 8V168M8 218H46M86 218H236M272 218H352M220 218V376M220 416V446M220 336H352"/></g>' +
    '<g fill="none" stroke="#ffc94d" stroke-width="1.5" opacity=".5" stroke-dasharray="3 4"><path d="M280 168A36 36 0 0 1 316 132"/><path d="M236 218A36 36 0 0 0 272 254"/></g>';

  var baby = '<g class="hb-crib hb-fxc">' +
    '<rect x="18" y="26" width="68" height="116" rx="12" fill="#2a1166" stroke="#ffc94d" stroke-width="4.5"/>' +
    '<rect x="25" y="33" width="54" height="102" rx="8" fill="#7a55d8" opacity=".6"/>' +
    '<rect x="40" y="70" width="24" height="34" rx="12" fill="#ff8cc6"/>' +
    '<rect x="30" y="84" width="44" height="44" rx="9" fill="#28e0d0"/><path d="M30 98H74M30 112H74" stroke="#b5fff6" stroke-width="3" opacity=".7"/>' +
    '<circle cx="52" cy="60" r="16" fill="#ffd7b5"/><path d="M45 46q7-8 14 0" fill="none" stroke="#a0643a" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="42" cy="65" r="3.4" fill="#ff8fa8" opacity=".7"/><circle cx="62" cy="65" r="3.4" fill="#ff8fa8" opacity=".7"/>' +
    '<g class="hb-sleep"><path d="M43 59q3 3 6 0M55 59q3 3 6 0" fill="none" stroke="#6b3a1e" stroke-width="2" stroke-linecap="round"/><path d="M49 68q3 2.5 6 0" fill="none" stroke="#c0506e" stroke-width="2" stroke-linecap="round"/></g>' +
    '<g class="hb-cry"><path d="M43 56l5 3-5 3M61 56l-5 3 5 3" fill="none" stroke="#6b3a1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<ellipse cx="52" cy="68" rx="5.5" ry="5" fill="#b3204f"/><ellipse cx="52" cy="70.500" rx="3" ry="2" fill="#ff7b9c"/>' +
    '<circle cx="31" cy="78" r="5" fill="#ffd7b5"/><circle cx="73" cy="78" r="5" fill="#ffd7b5"/>' +
    '<path class="hb-tear hb-fx" d="M39 62q-3.500 5 0 6.500q3.500-1.500 0-6.500z" fill="#7fdcff"/><path class="hb-tear hb-tear2 hb-fx" d="M65 62q-3.500 5 0 6.500q3.500-1.500 0-6.500z" fill="#7fdcff"/></g>' +
    '</g>' +
    '<g class="hb-zz"><text class="hb-z hb-fx" x="72" y="46">z</text><text class="hb-z hb-z2 hb-fx" x="82" y="38">z</text><text class="hb-z hb-z3 hb-fx" x="92" y="30">z</text></g>' +
    '<g class="hb-noise">' + wave(18, 1) + wave(27, 2) + wave(36, 3) + '<text class="hb-waaa hb-fx" x="52" y="160" text-anchor="middle">בואה!</text></g>';

  var earbud =
    '<text class="hb-t" x="158" y="34" text-anchor="middle">אוזנייה או אוזניות</text>' +
    '<path d="M130 41V66" fill="none" stroke="#ffc94d" stroke-width="3" stroke-linecap="round" marker-end="url(#hb-arr)"/><path d="M190 41V66" fill="none" stroke="#ffc94d" stroke-width="3" stroke-linecap="round" marker-end="url(#hb-arr)"/>' +
    '<g transform="translate(-20 0)"><g class="hb-mic"><circle class="hb-mring hb-fx" cx="150" cy="96" r="20" fill="none" stroke="#3df5a0" stroke-width="3"/><circle cx="150" cy="96" r="21" fill="#3df5a0" opacity=".3"/></g>' +
    '<g filter="url(#hb-glow)"><rect x="144" y="98" width="12" height="32" rx="6" fill="url(#hb-ear)" transform="rotate(-16 150 96)"/>' +
    '<circle cx="150" cy="94" r="16" fill="url(#hb-ear)"/><circle cx="150" cy="94" r="7.500" fill="#8b5cff" opacity=".5"/></g>' +
    '<circle cx="171" cy="116" r="11" fill="#ffc94d" stroke="#2a1166" stroke-width="2"/>' +
    '<g fill="none" stroke="#2a1166" stroke-width="1.8" stroke-linecap="round"><rect x="168.500" y="109.500" width="5" height="9" rx="2.500" fill="#2a1166"/><path d="M165.500 116a5.500 5.500 0 0 0 11 0M171 122v3"/></g></g>' +
    /* headphones: band + two cups, glowing like the earbud while it listens */
    '<g class="hb-mic"><circle class="hb-mring hb-fx" cx="190" cy="98" r="22" fill="none" stroke="#3df5a0" stroke-width="3"/><circle cx="190" cy="98" r="23" fill="#3df5a0" opacity=".3"/></g>' +
    '<g filter="url(#hb-glow)"><path d="M173 102C173 76 207 76 207 102" fill="none" stroke="url(#hb-ear)" stroke-width="5.500" stroke-linecap="round"/>' +
    '<rect x="167" y="95" width="12" height="22" rx="6" fill="url(#hb-ear)"/><rect x="201" y="95" width="12" height="22" rx="6" fill="url(#hb-ear)"/>' +
    '<rect x="170" y="100" width="6" height="12" rx="3" fill="#8b5cff" opacity=".55"/><rect x="204" y="100" width="6" height="12" rx="3" fill="#8b5cff" opacity=".55"/></g>' +
    '<path d="M146 112L160 106M178 118L164 106" fill="none" stroke="#6bfff0" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 5" opacity=".8"/>' +
    '<text class="hb-t" x="158" y="153" text-anchor="middle">= מיקרופון</text>';

  var link = '<path d="' + LINK + '" fill="none" stroke="#28e0d0" stroke-width="9" opacity=".16" stroke-linecap="round"/>' +
    '<path class="hb-dash" d="' + LINK + '" fill="none" stroke="#6bfff0" stroke-width="2.5" stroke-linecap="round" opacity=".75"/>' +
    '<g filter="url(#hb-glow)">' + pulses + '</g>';

  var person =
    '<ellipse cx="66" cy="370" rx="31" ry="15" fill="#8b5cff"/>' +
    '<g class="hb-arms">' +
    '<path d="M41 366L57 334M91 366L75 334" stroke="#8b5cff" stroke-width="9" stroke-linecap="round"/>' +
    '<g class="hb-alert">' + ring(21, 1) + ring(29, 2) + '</g>' +
    '<g class="hb-phone hb-fxc"><rect x="54" y="292" width="24" height="40" rx="5.500" fill="#150a38" stroke="#28e0d0" stroke-width="2.500" filter="url(#hb-glow)"/>' +
    '<rect x="58" y="297" width="16" height="28" rx="2.500" fill="#28e0d0" opacity=".75"/>' +
    '<g class="hb-alert"><rect x="58" y="297" width="16" height="28" rx="2.500" fill="url(#hb-alertg)"/><path d="M66 303a4.500 4.500 0 0 0-4.500 4.500v5l-1.500 2.500h12l-1.500-2.500v-5A4.500 4.500 0 0 0 66 303zM64 317.500a2 2 0 0 0 4 0z" fill="#fff"/></g></g>' +
    '<circle cx="56" cy="332" r="5" fill="#ffd7b5"/><circle cx="76" cy="332" r="5" fill="#ffd7b5"/></g>' +
    '<g class="hb-head hb-fxc"><circle cx="66" cy="364" r="14" fill="#5a2d1e"/><path d="M57 357q9-6 18 0" fill="none" stroke="#8a5a3c" stroke-width="2.500" stroke-linecap="round"/>' +
    '<circle cx="52" cy="364" r="2.800" fill="#ffd7b5"/><circle cx="80" cy="364" r="2.800" fill="#ffd7b5"/></g>' +
    '<text class="hb-t" x="164" y="377" text-anchor="middle">את/ה</text>' +
    '<path d="M144 372H108" fill="none" stroke="#ffc94d" stroke-width="3" stroke-linecap="round" marker-end="url(#hb-arr)"/>' +
    /* Bluetooth badge */
    '<rect class="hb-bt" x="98" y="304" width="118" height="32" rx="16" fill="none" stroke="#5aa2ff" stroke-width="5" filter="url(#hb-glow)"/>' +
    '<rect x="98" y="304" width="118" height="32" rx="16" fill="#150a38" stroke="#5aa2ff" stroke-width="2"/>' +
    '<circle cx="115" cy="320" r="11" fill="#2f7bff"/>' +
    '<path d="M110 315L120 325L115 330V310L120 315L110 325" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<text class="hb-t" x="170" y="325" text-anchor="middle" style="font-size:13px">בלוטות׳ פעיל</text>' +
    /* alert bubble */
    '<g class="hb-bubble" style="transform-origin:96px 286px"><path d="M100 268L84 290L116 276z" fill="url(#hb-alertg)"/>' +
    '<rect x="96" y="246" width="74" height="30" rx="15" fill="url(#hb-alertg)" stroke="#fff" stroke-width="1.500"/>' +
    '<text class="hb-t" x="133" y="266" text-anchor="middle" fill="#fff">התראה!</text></g>';

  var caption = '<rect x="8" y="456" width="344" height="36" rx="18" fill="#8b5cff" opacity=".24"/>' +
    '<text class="hb-cap" x="180" y="479" text-anchor="middle">אוזנייה או אוזניות = מיקרופון. עובד מחדר אחר.</text>';

  el.innerHTML = '<svg viewBox="0 0 360 500" width="100%" style="display:block;width:100%;height:auto;direction:ltr" lang="he" xmlns="http://www.w3.org/2000/svg" role="img" ' +
    'aria-label="מבט מלמעלה על הבית: התינוק בוכה בחדר התינוק, אוזנייה או אוזניות ליד העריסה משמשות כמיקרופון ושולחות את הקול בבלוטות׳ לטלפון שלך בסלון, והוא מצלצל בהתראה">' +
    '<style>' + css + '</style>' + defs + floors + furniture + walls + baby + earbud + link + person + caption + '</svg>';
};
