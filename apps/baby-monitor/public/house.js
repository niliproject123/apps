/* Baby Monitor: top-down floor plan for the tutorial's last screen.
   window.drawHouse(el) fills el with one responsive inline SVG. */
window.drawHouse = function (el) {
  var wave = function (r, c) {
    return '<path class="hb-w hb-w' + c + '" d="M118 ' + (100 - r) + 'A' + r + ' ' + r + ' 0 0 1 118 ' + (100 + r) + '"/>';
  };
  el.innerHTML = '<svg viewBox="0 0 360 420" width="100%" style="display:block;width:100%;height:auto" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Floor plan: the baby\'s earbud microphone connects by Bluetooth to your phone in another room">' +
  '<style>' +
  '.hb-t{font:700 15px system-ui,-apple-system,Segoe UI,sans-serif;fill:#f3eeff}' +
  '.hb-s{font:600 13px system-ui,-apple-system,Segoe UI,sans-serif;fill:#d9ccff}' +
  '.hb-link{stroke-dasharray:7 9;animation:hb-dash 1s linear infinite}' +
  '.hb-ring{transform-box:fill-box;transform-origin:center;animation:hb-pulse 2.2s ease-out infinite}' +
  '.hb-w{fill:none;stroke:#ff4fa3;stroke-width:3.5;stroke-linecap:round;animation:hb-blink 1.6s ease-in-out infinite}' +
  '.hb-w2{animation-delay:.25s}.hb-w3{animation-delay:.5s}' +
  '.hb-glowpill{animation:hb-blink 2.4s ease-in-out infinite}' +
  '@keyframes hb-dash{to{stroke-dashoffset:-32}}' +
  '@keyframes hb-pulse{from{transform:scale(.7);opacity:.9}to{transform:scale(2);opacity:0}}' +
  '@keyframes hb-blink{0%,100%{opacity:.25}50%{opacity:1}}' +
  '@media (prefers-reduced-motion:reduce){.hb-link,.hb-ring,.hb-w,.hb-glowpill{animation:none}.hb-ring{opacity:.0}.hb-w{opacity:.9}}' +
  '</style>' +
  '<defs>' +
  '<filter id="hb-glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
  '<linearGradient id="hb-r1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b1d7a"/><stop offset="1" stop-color="#2a1166"/></linearGradient>' +
  '<linearGradient id="hb-r2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f4a68"/><stop offset="1" stop-color="#1b2a72"/></linearGradient>' +
  '<linearGradient id="hb-ear" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9a6ff"/></linearGradient>' +
  '<marker id="hb-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffc94d"/></marker>' +
  '</defs>' +
  /* rooms */
  '<path d="M10 190V24a16 16 0 0 1 16-16H334a16 16 0 0 1 16 16V190z" fill="url(#hb-r1)"/>' +
  '<path d="M10 190H350V344a16 16 0 0 1-16 16H26a16 16 0 0 1-16-16z" fill="url(#hb-r2)"/>' +
  /* rug and sofa */
  '<ellipse cx="250" cy="290" rx="70" ry="38" fill="#3df5a0" opacity=".13"/>' +
  '<rect x="236" y="212" width="98" height="34" rx="14" fill="#ff4fa3"/><rect x="244" y="218" width="82" height="20" rx="9" fill="#ff86c1"/><path d="M285 218V238" stroke="#ff4fa3" stroke-width="2"/>' +
  '<circle cx="322" cy="338" r="13" fill="#3df5a0" opacity=".9"/><circle cx="322" cy="338" r="6" fill="#18a86a"/>' +
  /* walls with doorway */
  '<g fill="none" stroke="#8b5cff" stroke-width="7" stroke-linecap="round" filter="url(#hb-glow)">' +
  '<rect x="10" y="8" width="340" height="352" rx="16"/><path d="M10 190H148M212 190H350"/></g>' +
  '<g fill="#ffc94d"><circle cx="148" cy="190" r="5"/><circle cx="212" cy="190" r="5"/></g>' +
  /* crib + baby */
  '<rect x="26" y="30" width="86" height="128" rx="12" fill="#2a1166" stroke="#ffc94d" stroke-width="5"/>' +
  '<path d="M44 30V158M60 30V158M76 30V158M92 30V158" stroke="#ffc94d" stroke-width="1.5" opacity=".3"/>' +
  '<rect x="34" y="38" width="70" height="112" rx="8" fill="#6a45c8" opacity=".55"/>' +
  '<rect x="55" y="82" width="28" height="42" rx="14" fill="#ff7cc0"/>' +
  '<rect x="40" y="98" width="58" height="46" rx="9" fill="#28e0d0"/><path d="M40 112H98M40 126H98" stroke="#a8fff4" stroke-width="3" opacity=".7"/>' +
  '<circle cx="48" cy="102" r="5" fill="#ffd7b5"/><circle cx="90" cy="102" r="5" fill="#ffd7b5"/>' +
  '<circle cx="69" cy="66" r="17" fill="#ffd7b5"/><path d="M60 52q9-9 18 0" fill="none" stroke="#a0643a" stroke-width="3" stroke-linecap="round"/>' +
  '<path d="M60 64q3 3 6 0M72 64q3 3 6 0" fill="none" stroke="#6b3a1e" stroke-width="2" stroke-linecap="round"/><circle cx="69" cy="73" r="3.5" fill="#e0466e"/>' +
  '<text class="hb-t" x="69" y="177" text-anchor="middle">Baby</text>' +
  /* sound waves */
  '<g>' + wave(14, 1) + wave(26, 2) + wave(38, 3) + '</g>' +
  /* earbud */
  '<circle class="hb-ring" cx="214" cy="104" r="22" fill="none" stroke="#28e0d0" stroke-width="3"/>' +
  '<g filter="url(#hb-glow)"><rect x="207" y="108" width="14" height="40" rx="7" fill="url(#hb-ear)" transform="rotate(14 214 104)"/>' +
  '<circle cx="214" cy="104" r="19" fill="url(#hb-ear)"/><circle cx="214" cy="104" r="9" fill="#8b5cff" opacity=".45"/></g>' +
  '<circle cx="237" cy="134" r="11" fill="#ffc94d" stroke="#150a38" stroke-width="2"/>' +
  '<g fill="none" stroke="#150a38" stroke-width="1.8" stroke-linecap="round"><rect x="234.5" y="127.5" width="5" height="9" rx="2.5" fill="#150a38"/><path d="M231.5 134a5.5 5.5 0 0 0 11 0M237 140v3"/></g>' +
  '<text class="hb-s" x="252" y="139">= microphone</text>' +
  '<text class="hb-t" x="292" y="40" text-anchor="middle">Your earbud</text>' +
  '<path d="M280 48C268 60 252 72 232 88" fill="none" stroke="#ffc94d" stroke-width="3" stroke-linecap="round" marker-end="url(#hb-arr)"/>' +
  /* person with phone */
  '<ellipse cx="90" cy="312" rx="33" ry="16" fill="#8b5cff"/>' +
  '<path d="M64 308L81 290M116 308L99 290" stroke="#8b5cff" stroke-width="9" stroke-linecap="round"/>' +
  '<circle cx="90" cy="306" r="14" fill="#5a2d8a"/><path d="M82 300q8-5 16 0" fill="none" stroke="#8a5bc0" stroke-width="2.5" stroke-linecap="round"/><circle cx="76" cy="307" r="2.5" fill="#ffd7b5"/><circle cx="104" cy="307" r="2.5" fill="#ffd7b5"/>' +
  '<rect x="79" y="256" width="22" height="36" rx="5" fill="#150a38" stroke="#28e0d0" stroke-width="2.5" filter="url(#hb-glow)"/><rect x="83" y="261" width="14" height="24" rx="2" fill="#28e0d0" opacity=".7"/>' +
  '<circle cx="82" cy="290" r="5" fill="#ffd7b5"/><circle cx="98" cy="290" r="5" fill="#ffd7b5"/>' +
  '<text class="hb-t" x="20" y="232">You</text>' +
  '<path d="M42 238C48 252 56 264 66 276" fill="none" stroke="#ffc94d" stroke-width="3" stroke-linecap="round" marker-end="url(#hb-arr)"/>' +
  /* Bluetooth link: earbud -> doorway -> phone */
  '<path d="M217 146C206 172 192 190 180 204C166 232 112 236 91 254" fill="none" stroke="#28e0d0" stroke-width="9" opacity=".18" stroke-linecap="round"/>' +
  '<path class="hb-link" d="M217 146C206 172 192 190 180 204C166 232 112 236 91 254" fill="none" stroke="#6bfff0" stroke-width="3.5" stroke-linecap="round" filter="url(#hb-glow)"/>' +
  /* Bluetooth badge */
  '<g class="hb-glowpill" filter="url(#hb-glow)"><rect x="132" y="296" width="132" height="36" rx="18" fill="#150a38" stroke="#3d8bff" stroke-width="2.5"/></g>' +
  '<circle cx="154" cy="314" r="12" fill="#2f7bff"/>' +
  '<path d="M148.5 308.5L159.500 319.500L154 325V303L159.500 308.500L148.500 319.500" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<text class="hb-t" x="173" y="319">Bluetooth on</text>' +
  /* caption */
  '<rect x="10" y="372" width="340" height="38" rx="19" fill="#8b5cff" opacity=".22"/>' +
  '<text class="hb-t" x="180" y="396" text-anchor="middle" textLength="322" lengthAdjust="spacingAndGlyphs">Earbud = microphone. Works from another room.</text>' +
  '</svg>';
};
