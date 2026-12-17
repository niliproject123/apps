/* Baby Monitor tutorial: auto-playing overlay with a fake app replica and a mock hand.
   API: window.Tutorial = { start(), stop() }. Self-contained, no dependencies. */
(() => {
"use strict";
const CSS = `
#tut{direction:ltr;position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;color:#f3eeff;font:600 18px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:radial-gradient(120% 70% at 20% 0,#3a1670 0,#190b44 45%,#0a0a26 100%);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}
#tut *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#tut button{font:inherit;color:inherit;border:0;cursor:pointer;background:none;padding:0}
#tut .top{position:relative;z-index:11;width:100%;max-width:440px;height:48px;flex:none;display:flex;align-items:center;justify-content:center}
#tut .dots{display:flex;gap:8px}
#tut .dots i{position:relative;width:9px;height:9px;border-radius:5px;background:#ffffff33;transition:all .3s;cursor:pointer}
#tut .dots i::after{content:"";position:absolute;inset:-14px -4px}
#tut .dots i.d{background:#8b5cff}
#tut .dots i.on{width:26px;background:linear-gradient(90deg,#28e0d0,#ff4fa3);box-shadow:0 0 12px #28e0d088}
#tut .skip{position:absolute;top:max(8px,env(safe-area-inset-top));right:12px;z-index:13;height:36px;padding:0 16px!important;border-radius:18px;background:#ffffff1f!important;border:1px solid #ffffff2a!important;font-size:15px;font-weight:700}
#tut .cap{position:absolute;left:0;top:0;z-index:10;pointer-events:none;white-space:nowrap;display:none}
#tut .cap span{display:block;padding:8px 18px;border-radius:22px;border:3px solid transparent;font-size:21px;font-weight:900;line-height:1.1;color:#fff;background:linear-gradient(#0c0420,#0c0420) padding-box,linear-gradient(90deg,#28e0d0,#ffd76a,#ff4fa3,#8b5cff,#28e0d0) border-box;background-size:100% 100%,300% 100%;box-shadow:0 0 0 2px #0c0420,0 0 26px #28e0d0aa,0 8px 22px #000b;text-shadow:0 0 12px #8b5cffcc;animation:tpop .5s cubic-bezier(.2,1.6,.4,1),tshim 2.6s linear infinite}
@keyframes tpop{from{opacity:0;transform:scale(.3) translateY(14px)}}
@keyframes tshim{to{background-position:0 0,-300% 0}}
#tut .stg{flex:1 1 0;min-height:0;width:100%;max-width:444px;padding:0 12px 14px}
#tut .fp{position:relative;height:100%;border-radius:30px;overflow:hidden;display:flex;flex-direction:column;gap:9px;padding:12px;background:radial-gradient(120% 70% at 20% 0,#3a1670 0,#190b44 45%,#0a0a26 100%);border:1px solid #ffffff2a;box-shadow:0 18px 60px #000a,0 0 0 4px #ffffff0a}
#tut .hd{display:flex;gap:7px;align-items:center;flex:none;direction:ltr}
#tut .mn{width:68px;height:46px;border-radius:15px;background:#ffffff14!important;border:1px solid #ffffff1f!important;color:#a89bd6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;transition:color .2s}
#tut .mn small{font-size:11px;font-weight:800;letter-spacing:.06em;line-height:1}
#tut .sw{position:relative;width:40px;height:22px;border-radius:11px;background:#ffffff26;transition:background .2s,box-shadow .2s}
#tut .sw::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .2s}
#tut.on .mn{color:#3df5a0}
#tut.on .sw{background:linear-gradient(90deg,#1fe08f,#3df5a0);box-shadow:0 0 16px #3df5a0aa}
#tut.on .sw::after{transform:translateX(18px)}
#tut .gr{width:42px;height:46px;flex:none;border-radius:15px;background:#ffffff14;border:1px solid #ffffff1f;display:flex;align-items:center;justify-content:center}
#tut .gr svg{width:22px;height:22px}
#tut .gr.hp{font-size:22px;font-weight:800;color:#28e0d0}
#tut .sb{flex:1;min-width:0;height:46px;box-sizing:border-box;padding:0 4px;border-radius:23px;border:1px solid #ffffff26;background:#ffffff0d;display:flex;align-items:center;justify-content:space-evenly}
#tut .mb{width:36px;height:36px;border-radius:50%;background:#ffffff14;border:1px solid #ffffff22;color:#a89bd6;display:flex;align-items:center;justify-content:center;transition:background .15s,color .15s,box-shadow .15s}
#tut .mb svg{width:20px;height:20px}
#tut .mb.sel{color:#fff;border-color:transparent}
#tut .mb[data-m=sound].sel{background:linear-gradient(135deg,#28e0d0,#8b5cff);box-shadow:0 0 16px #8b5cff77}
#tut .mb[data-m=vib].sel{background:linear-gradient(135deg,#ff4fa3,#8b5cff);box-shadow:0 0 16px #ff4fa388}
#tut .mb[data-m=mute].sel{background:linear-gradient(135deg,#ffd76a,#ff9f43);color:#3a2200;box-shadow:0 0 18px #ffc94dcc}
#tut .stt{flex:none;height:28px;display:flex;align-items:center;gap:8px;font-size:16px;color:#a89bd6}
#tut .stt .st{flex:1;text-align:center}
#tut .bkb{display:none;flex:none;height:26px;padding:0 12px!important;border-radius:13px;background:#3a2a7a!important;border:1px solid #8b5cff88!important;color:#fff;font-size:13px;font-weight:800;align-items:center;gap:5px}
#tut .bkb svg{width:14px;height:14px}
#tut .fp.cf .bkb{display:flex}
#tut .fp.cf .cfb{display:none}
#tut .pl{display:inline-block;padding:2px 12px;border-radius:12px;font-weight:800;font-size:14px;color:#fff;background:#ff3d7f}
#tut .pl.r{animation:tblink 1s steps(1) infinite}
@keyframes tblink{50%{background:#7a0016}}
#tut .cd{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:10px;padding:10px 12px;border-radius:22px;background:linear-gradient(160deg,#ffffff18,#ffffff08);border:1px solid #ffffff1f}
#tut .gs{flex:1 1 0;min-height:0;display:flex;flex-direction:column}
#tut .gs>*{flex:none}
#tut .lb{display:flex;justify-content:space-between;align-items:center;font-size:15px;margin-bottom:7px}
#tut .lb b{color:#ff4fa3;font-size:17px}
#tut .lv,#tut .pv{direction:ltr;unicode-bidi:isolate}
#tut .lb.c b{color:#28e0d0}
#tut .gs>canvas{flex:1 1 0;min-height:30px;width:calc(100% - 8px);margin:12px 4px 0;border-radius:14px;background:#0a0624aa;display:block}
#tut .mt,#tut .pbar{position:relative;margin:0 4px;border-radius:13px;background:#ffffff14}
#tut .mt{height:42px}
#tut .pbar{height:34px;background:#ffffff10}
#tut .lvl{position:absolute;inset:0 auto 0 0;width:0;border-radius:13px;background:linear-gradient(90deg,#28e0d0,#8b5cff 60%,#ff4fa3);box-shadow:0 0 16px #8b5cff88;transition:width .08s}
#tut.al .lvl{box-shadow:0 0 24px #ff4fa3cc}
#tut .thr{position:absolute;top:-6px;bottom:-6px;width:0;text-decoration:none}
#tut .thr::before{content:"";position:absolute;top:0;bottom:0;left:-3px;width:6px;border-radius:3px;background:#ff4fa3;box-shadow:0 0 10px #ff4fa3}
#tut .thr em{position:absolute;left:-17px;top:calc(50% - 17px);width:34px;height:34px;border-radius:50%;background:#ff4fa3;border:4px solid #150a38;box-shadow:0 0 14px #ff4fa3aa}
#tut .bd{position:absolute;top:0;bottom:0;background:#28e0d044;text-decoration:none;border-radius:8px}
#tut .h1,#tut .h2{position:absolute;top:0;bottom:0;width:0;text-decoration:none}
#tut .pbar em{position:absolute;left:-14px;top:calc(50% - 14px);width:28px;height:28px;border-radius:50%;background:#28e0d0;border:3px solid #150a38;box-shadow:0 0 12px #28e0d088}
#tut .al{position:absolute;inset:0;z-index:3;display:none;flex-direction:column;align-items:center;justify-content:space-between;padding:9% 7% 7%;text-align:center;background:#ff3d7f;animation:tflash 1s steps(1) infinite}
#tut .al.on{display:flex}
@keyframes tflash{50%{background:#5a0010}}
#tut .al h2{margin:0;font-size:clamp(30px,10vw,42px);line-height:1.1;font-weight:900}
#tut .al p{margin:8px 0 0;font-size:19px;opacity:.9}
#tut .stop{width:100%;height:38%;border-radius:30px;background:#fff!important;color:#a00018;font-size:clamp(44px,15vw,64px);font-weight:900;box-shadow:0 10px 36px #0007}
#tut .nav{flex:none;width:100%;max-width:444px;height:58px;padding:0 14px 10px;display:flex;align-items:center;justify-content:space-between;position:relative;z-index:9}
#tut .nav button{height:44px;min-width:104px;padding:0 18px!important;border-radius:22px;background:#ffffff22!important;border:1px solid #ffffff44!important;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;color:#fff}
#tut .nav button:active{background:#ffffff40!important}
#tut .nav svg{width:18px;height:18px}
#tut.w .nav{display:none}
#tut .nav .pp{min-width:44px;width:44px;padding:0!important;border-radius:50%}
#tut .nav .pp svg{width:20px;height:20px}
#tut:not(.pz) .pp .pl2,#tut.pz .pp .ps{display:none}
#tut.rd .nav .pp{visibility:hidden}
#tut.pz *{animation-play-state:paused!important}
#tut .pzb{position:absolute;top:58px;left:50%;transform:translateX(-50%);z-index:14;padding:5px 14px;border-radius:16px;background:#000b;border:1px solid #ffffff44;font-size:14px;font-weight:800;display:none;pointer-events:none}
#tut.pz .pzb{display:block}
#tut .zm{position:fixed;z-index:5;pointer-events:none;background:radial-gradient(120% 70% at 20% 0,#3a1670 0,#190b44 45%,#0a0a26 100%);border:3px solid #28e0d0;box-shadow:0 0 30px #28e0d0aa;box-sizing:border-box}
#tut.rd .nav .nx{visibility:hidden}
#tut .scn{position:relative}
#tut .ttl{position:absolute;inset:0;z-index:4;display:none;align-items:center;justify-content:center;text-align:center;background:radial-gradient(90% 60% at 50% 50%,#190b44f2,#0a0a26f5)}
#tut .scn.tt .ttl{display:flex}
#tut .ttl h2{margin:0;font-size:clamp(40px,13vw,60px);font-weight:900;line-height:1.1;text-shadow:0 0 30px #8b5cffcc}
#tut .cr{flex:none;display:grid;grid-template-columns:minmax(0,1fr) 52%;align-items:center;gap:10px;min-height:44px}
#tut .cr .lbx{display:flex;flex-direction:column;font-size:15px;line-height:1.15}
#tut .cr .lbx b{color:#28e0d0;font-size:18px}
#tut .rg{position:relative;height:30px;margin:0 14px 0 4px}
#tut .rg::before{content:"";position:absolute;left:0;right:0;top:10px;height:10px;border-radius:5px;background:#ffffff22}
#tut .rg .rf{position:absolute;left:0;top:10px;height:10px;border-radius:5px;background:linear-gradient(90deg,#28e0d0,#8b5cff);width:0}
#tut .rg u{position:absolute;top:0;bottom:0;width:0;text-decoration:none}
#tut .rg u em{position:absolute;left:-14px;top:1px;width:28px;height:28px;border-radius:50%;background:#fff;box-shadow:0 2px 10px #0008,0 0 12px #8b5cff88}
#tut.zmo .stg{display:block!important;position:absolute;left:0;right:0;margin:0 auto;z-index:6;flex:none}
#tut .cd{position:relative}
#tut .fp:not(.cf) :is(.lb,.mt,.g2,.cr){display:none}
#tut .fp:not(.cf) .gs>canvas{margin:0;flex:1 1 0}
#tut .om{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:16px;border-radius:22px;background:linear-gradient(#150a38e6,#150a38f5)}
#tut .om .pw{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#ffffff14;border:2px solid #3df5a0;color:#3df5a0;box-shadow:0 0 28px #3df5a077}
#tut .om .pw svg{width:32px;height:32px}
#tut .om b{font-size:28px;font-weight:900;line-height:1.1}
#tut .omb{min-width:180px;height:54px;border-radius:27px;background:linear-gradient(90deg,#28e0d0,#3df5a0)!important;color:#06142b;font-size:22px;font-weight:900;box-shadow:0 8px 28px #3df5a066}
#tut .cfb{flex:none;height:50px;border-radius:18px;background:#ffffff14!important;border:1px solid #ffffff1f!important;color:#fff;font-size:19px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:9px}
#tut .cfb svg{width:22px;height:22px}
#tut .cb{position:absolute;left:10px;top:64px;z-index:2;width:92px;height:92px;opacity:0;transform:scale(.6);transition:opacity .15s,transform .15s;pointer-events:none}
#tut .cb.on{opacity:1;transform:none}
#tut .cb.on svg{animation:tcry .28s ease-in-out infinite}
@keyframes tcry{50%{transform:translateY(-2px) rotate(2deg)}}
#tut .cb .sa{fill:none;stroke:#ff4fa3;stroke-width:3;stroke-linecap:round;animation:tarc .7s ease-out infinite}
#tut .cb .sb{animation-delay:.25s}
#tut .cb .td{fill:#5cc8ff;animation:ttear .7s ease-in infinite}
@keyframes ttear{0%{transform:translateY(-4px);opacity:0}30%{opacity:1}100%{transform:translateY(16px);opacity:0}}
#tut .intro{display:none;flex:1 1 0;width:100%;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px;padding:0 10px}
#tut .scn.it .intro{display:flex}
#tut .scn.it .house{display:none}
#tut .intro h2{margin:0;font-size:clamp(34px,11vw,52px);font-weight:900;line-height:1.1;text-shadow:0 0 30px #8b5cffcc}
#tut .intro h2 em{display:inline-block;white-space:nowrap;font-style:normal;margin:0 .14em}
#tut .intro p{margin:14px 0 0;font-size:clamp(19px,5.4vw,24px);font-weight:700;color:#d9ccff;max-width:20em;animation:tz .7s cubic-bezier(.2,1.5,.4,1) 1s both}
#tut .scn,#tut .rdy{display:none;flex:1 1 0;min-height:0;width:100%;max-width:460px;flex-direction:column;align-items:center;gap:16px;padding:6px 16px 22px}
#tut.sc .scn{display:flex}
#tut.rd .rdy{display:flex;justify-content:center}
#tut.sc .stg,#tut.rd .stg{display:none}
#tut.rd .skip{display:none}
#tut .rdy img{width:104px;height:104px;border-radius:26px;box-shadow:0 0 44px #8b5cffaa,0 12px 30px #0008;animation:tz .9s cubic-bezier(.2,1.5,.4,1) both,tfl 3.2s ease-in-out .9s infinite}
#tut .rdy h2{margin:10px 0 18px;font-size:clamp(38px,12vw,56px);font-weight:900;line-height:1.05;text-shadow:0 0 30px #8b5cffcc}
#tut .ttl h2 span,#tut .intro h2 span,#tut .rdy h2 span{display:inline-block;color:hsl(calc(170 + var(--i)*17),95%,72%);animation:tz .7s cubic-bezier(.2,1.7,.4,1) both;animation-delay:calc(.4s + var(--i)*.07s)}
#tut.rd .start{animation:tz .6s cubic-bezier(.2,1.5,.4,1) 1.2s both,tpl 1.8s ease-in-out 2s infinite}
@keyframes tpl{50%{transform:scale(1.05);box-shadow:0 8px 40px #3df5a0aa}}
#tut .spk{width:84px;height:72px;margin:0 auto 8px;display:block;color:#fff;overflow:visible;animation:tbeat .5s ease-in-out infinite}
#tut .spk .b{fill:currentColor}
#tut .spk path:not(.b){fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;animation:tarc 1s ease-out infinite;opacity:0}
#tut .spk .a2{animation-delay:.18s!important}#tut .spk .a3{animation-delay:.36s!important}
@keyframes tarc{0%{opacity:0}35%{opacity:1}100%{opacity:0}}
@keyframes tbeat{50%{transform:scale(1.12)}}
#tut .hand.zi svg{animation:hz .8s cubic-bezier(.2,1.5,.4,1)}
@keyframes hz{from{transform:scale(0) rotate(-30deg);opacity:0}}
#tut .house{flex:1 1 0;min-height:0;width:100%;display:flex;align-items:center;justify-content:center}
#tut .house>*{max-width:100%;max-height:100%}
#tut .ph0{width:100%;height:80%;border:3px dashed #ffffff55;border-radius:24px;display:flex;align-items:center;justify-content:center;font-size:30px;color:#a89bd6}
#tut .start{flex:none;width:min(320px,100%);height:64px;border-radius:32px;background:linear-gradient(90deg,#28e0d0,#3df5a0)!important;color:#06142b;font-size:26px;font-weight:900;box-shadow:0 8px 30px #3df5a066}
#tut .hand{position:absolute;left:0;top:0;z-index:8;width:0;height:0;pointer-events:none;transition:opacity .3s}
#tut .hand svg{position:absolute;left:-23px;top:-4px;width:64px;height:84px;overflow:visible;filter:drop-shadow(0 8px 8px #0008);transform-origin:23px 4px;transition:transform .12s}
#tut .hand.dn svg{transform:scale(.86)}
#tut .rip{position:absolute;z-index:7;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 18px #28e0d0;pointer-events:none;animation:trip .6s ease-out forwards}
@keyframes trip{from{transform:scale(.2);opacity:1}to{transform:scale(1.5);opacity:0}}
#tut .wel{position:absolute;inset:0;z-index:12;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:0 16px;background:radial-gradient(110% 70% at 50% 35%,#4a1c8c 0,#190b44 55%,#0a0a26 100%);transition:opacity .5s}
#tut.w .wel{display:flex}
#tut.w .top,#tut.w .cap,#tut.w .stg,#tut.w .hand{visibility:hidden}
#tut .wel.wo{opacity:0}
#tut .wel img{width:112px;height:112px;border-radius:28px;box-shadow:0 0 50px #8b5cffaa,0 12px 30px #0008;animation:tz .9s cubic-bezier(.2,1.5,.4,1) both,tfl 3.2s ease-in-out .9s infinite}
#tut .wel p{margin:6px 0 0;font-size:26px;font-weight:700;color:#d9ccff;animation:tz .7s cubic-bezier(.2,1.5,.4,1) .35s both}
#tut .wel h1{margin:0;font-size:clamp(40px,13vw,60px);line-height:1.05;font-weight:900;letter-spacing:-.01em;text-shadow:0 0 30px #8b5cffcc}
#tut .wel h1 span{display:inline-block;color:hsl(calc(170 + var(--i)*13),95%,72%);animation:tz .7s cubic-bezier(.2,1.7,.4,1) both;animation-delay:calc(.6s + var(--i)*.07s)}
#tut .wel b{position:absolute;width:14px;height:14px;background:#fff;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:ttw 1.6s ease-in-out infinite;opacity:0}
@keyframes tz{from{transform:scale(0) rotate(-14deg);opacity:0;filter:blur(8px)}70%{filter:blur(0)}to{transform:none;opacity:1}}
@keyframes tfl{50%{transform:translateY(-8px) scale(1.04)}}
@keyframes ttw{50%{opacity:1;transform:scale(1.6) rotate(45deg)}}
#tut .snd{position:absolute;top:max(8px,env(safe-area-inset-top));left:12px;z-index:13;width:36px;height:36px;border-radius:18px;background:#ffffff1f!important;border:1px solid #ffffff2a!important;display:flex;align-items:center;justify-content:center}
#tut .snd svg{width:19px;height:19px}
#tut .snd .xm{display:none}
#tut .snd.off .sp{display:none}
#tut .snd.off .xm{display:block}
@media (prefers-reduced-motion:reduce){#tut .wel *{animation:none!important;opacity:1!important}}
@media (max-height:640px){#tut .nav{height:50px;padding-bottom:6px}#tut .nav button{height:38px}#tut .cap span{font-size:18px;padding:6px 14px}#tut .top{height:42px}#tut .stg{padding-bottom:8px}#tut .fp{gap:6px;padding:9px}#tut .stt{height:22px;font-size:14px}#tut .cd{gap:6px;padding:7px 10px}#tut .mt{height:36px}#tut canvas{margin-top:9px}#tut .al h2{font-size:28px}#tut .stop{font-size:42px}#tut .start{height:54px}}
@media (prefers-reduced-motion:reduce){#tut .al,#tut .pl.r,#tut .cap span,#tut .spk,#tut .spk path,#tut.rd .start{animation:none!important}#tut .spk path{opacity:1!important}}
`;
const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="#f3eeff" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
const SPK = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const HAND = '<svg viewBox="0 0 64 84"><g stroke="#d99a7c" stroke-width="2" stroke-linejoin="round" fill="#ffe3cf"><rect x="10" y="36" width="46" height="46" rx="18"/><ellipse cx="9" cy="54" rx="7" ry="11" transform="rotate(-18 9 54)"/><rect x="16" y="3" width="14" height="50" rx="7"/></g><rect x="17.5" y="34" width="11" height="14" fill="#ffe3cf"/><path d="M36 44v9M44 44v9" stroke="#d99a7c" stroke-width="2" stroke-linecap="round"/></svg>';
const letters = t => [...t].map((c, i) => `<span style="--i:${i}">${c === " " ? "&nbsp;" : c}</span>`).join("");
const WORD = letters("Baby Monitor"), READY = letters("You're all set!");
const SND = `<button class="snd" aria-label="Music"><svg class="sp" viewBox="0 0 24 24" ${SPK}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg><svg class="xm" viewBox="0 0 24 24" ${SPK}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg></button>`;
const HTML = `<div class="top"><div class="dots"></div></div><button class="skip">Skip</button>${SND}
<div class="wel"><img src="/icon.svg" alt=""><p>Welcome</p><h1>${WORD}</h1><b style="left:16%;top:22%"></b><b style="right:14%;top:30%;animation-delay:.5s"></b><b style="left:22%;bottom:24%;animation-delay:1s"></b><b style="right:20%;bottom:18%;animation-delay:.3s"></b></div><div class="cap"></div>
<div class="stg"><div class="fp">
<div class="hd"><div class="mn"><small>OFF</small><i class="sw"></i></div><div class="sb"><i class="mb" data-m="mute" data-v="2"><svg viewBox="0 0 24 24" ${SPK}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg></i><i class="mb" data-m="vib" data-v="1"><svg viewBox="0 0 24 24" ${SPK}><rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8v8M2 10.5v3M19.5 8v8M22 10.5v3"/></svg></i><i class="mb" data-m="sound" data-v="0"><svg viewBox="0 0 24 24" ${SPK}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></i></div><div class="gr">${GEAR}</div><div class="gr hp">?</div></div>
<div class="stt"><button class="bkb"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Back</button><span class="st"></span></div>
<div class="cd"><div class="om"><div class="pw"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 3v9"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/></svg></div><b>Off</b><button class="omb">Turn on</button></div><div class="cb"><svg viewBox="0 0 100 100"><path class="sa" d="M14 40q-8 14 0 28"/><path class="sa sb" d="M5 34q-13 20 0 40"/><path class="sa" d="M86 40q8 14 0 28"/><path class="sa sb" d="M95 34q13 20 0 40"/><circle cx="50" cy="54" r="30" fill="#ffd9b8" stroke="#d99a7c" stroke-width="2"/><path d="M44 25q4-12 12 0" fill="none" stroke="#7a4a2a" stroke-width="3" stroke-linecap="round"/><path d="M33 44l11 5-11 5M67 44l-11 5 11 5" fill="none" stroke="#5a3a2a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="30" cy="62" r="5" fill="#ff9fb8" opacity=".6"/><circle cx="70" cy="62" r="5" fill="#ff9fb8" opacity=".6"/><ellipse cx="50" cy="70" rx="10" ry="9" fill="#7a1a2a"/><ellipse cx="50" cy="75" rx="6" ry="3.5" fill="#ff7a8a"/><path class="td" d="M33 56q-4 6 0 8q4-2 0-8z"/><path class="td" style="animation-delay:.3s" d="M67 56q-4 6 0 8q4-2 0-8z"/></svg></div>
<div class="gs g1"><div class="lb"><span>Alarm line</span><b class="lv"></b></div><div class="mt"><i class="lvl"></i><u class="thr"><em></em></u></div><canvas class="gv"></canvas></div>
<div class="gs g2"><div class="lb c"><span>Pitch</span><b class="pv"></b></div><div class="pbar"><s class="bd"></s><u class="h1"><em></em></u><u class="h2"><em></em></u></div><canvas class="gp"></canvas></div>
<div class="cr"><div class="lbx"><span>Count</span><b class="cv"></b></div><div class="rg"><i class="rf rfc"></i><u class="kc"><em></em></u></div></div>
<div class="cr"><div class="lbx"><span>Window</span><b class="wv"></b></div><div class="rg"><i class="rf rfw"></i><u class="kw"><em></em></u></div></div>
</div>
<button class="cfb">${GEAR}<span>Settings</span></button>
<div class="al"><div><svg class="spk" viewBox="0 0 28 24"><path class="b" d="M11 5 6 9H3v6h3l5 4z"/><path class="a1" d="M15.5 8.5a5 5 0 0 1 0 7"/><path class="a2" d="M18.5 5.5a9 9 0 0 1 0 13"/><path class="a3" d="M21.5 2.5a13 13 0 0 1 0 19"/></svg><h2>Baby is crying</h2><p>Alarm!</p></div><button class="stop">STOP</button></div>
</div></div>
<div class="scn"><div class="intro"><h2></h2></div><div class="ttl"><h2></h2></div><div class="house"></div></div><div class="rdy"><img src="/icon.svg" alt=""><h2>${READY}</h2><button class="start">Start</button></div>
<div class="pzb">Paused</div><div class="nav"><button class="bk" aria-label="Back"><svg viewBox="0 0 24 24" ${SPK}><path d="m15 5-7 7 7 7"/></svg>Back</button><button class="pp" aria-label="Pause"><svg class="ps" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg><svg class="pl2" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8 5v14l11-7z"/></svg></button><button class="nx" aria-label="Next">Next<svg viewBox="0 0 24 24" ${SPK}><path d="m9 5 7 7-7 7"/></svg></button></div>
<div class="hand">${HAND}</div>`;
const WIN = 8000, STEP = 90, N = 5;
const rm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
const sp = rm ? .45 : 1;
let kill = null;

function stop() { if (kill) kill(); kill = null; }

function start() {
  stop();
  const css = document.createElement("style"); css.textContent = CSS;
  const el = document.createElement("div"); el.id = "tut"; el.innerHTML = HTML;
  document.head.appendChild(css); document.body.appendChild(el);
  const $ = s => el.querySelector(s);
  const hand = $(".hand"), cap = $(".cap"), dots = $(".dots"), alEl = $(".al");
  dots.innerHTML = "<i></i>".repeat(N);
  const S = { cfg: 0, lr: -1e9, on: 0, line: .5, pmin: .15, pmax: .85, sm: 0, cry: 0, cv: 0, al: 0, sil: 0, latch: 0, cf: 2 / 9, wf: 2 / 59, tr: [], wo: 0, H: [], last: 0, lv: 0 };
  const CNT = () => Math.round(1 + S.cf * 9), WINS = () => Math.round(1 + S.wf * 59);
  let paused = 0, pAt = 0, pOff = 0, musicWas = 0;
  const vnow = () => (paused ? pAt : performance.now()) - pOff;
  let lastSt = "", tok = 0, cur = 0, alive = 1, hx = innerWidth / 2, hy = innerHeight + 60, raf = 0;
  const rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const place = () => {
    if (cap.style.display === "none") return;
    const w = cap.offsetWidth || 200, h = cap.offsetHeight || 40;
    const bm = innerHeight - 66; let y = hy + 88; if (y + h > bm) y = hy - h - 22;
    cap.style.left = clamp(hx - w / 2, 8, innerWidth - w - 8) + "px"; cap.style.top = clamp(y, 56, bm - h) + "px";
  };
  const put = () => { hand.style.transform = `translate(${hx}px,${hy}px)`; place(); };
  const ctr = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const hue = k => { const A = [40, 224, 208], M = [139, 92, 255], P = [255, 79, 163], m = (x, y, t) => x.map((v, i) => Math.round(v + (y[i] - v) * t)); return `rgb(${(k < .5 ? m(A, M, k * 2) : m(M, P, (k - .5) * 2)).join(",")})`; };

  // ---- fake data ----
  function sample(t) {
    S.cv += (S.cry - S.cv) * .22;
    const n = rnd() - .5, v = clamp(.1 + n * .06 + S.cv * (.58 + .1 * Math.sin(t / 110) + n * .12), .02, 1);
    const hz = S.cv > .25 ? clamp(.55 + .22 * Math.sin(t / 430) + .08 * Math.sin(t / 130) + n * .04, .03, .97) : null;
    const over = v > S.line, rise = over && !S.wo && t - S.lr > 450; S.wo = over; if (rise) S.lr = t;
    if (!over) S.latch = 0;
    if (rise) S.tr.push(t);
    S.tr = S.tr.filter(x => t - x <= WINS() * 1000);
    if (S.tr.length >= CNT() && !S.latch && !S.al && !S.sil) { S.tr = []; if (S.sm) S.sil = 1; else S.al = 1; }
    S.H.push({ t, v, hz, a: S.al || S.sil ? 1 : 0, trig: rise });
    S.lv = v;
  }
  function prefill(T) {
    S.H = []; S.cv = 0;
    for (let t = T - WIN; t < T; t += STEP) { const n = rnd() - .5; S.H.push({ t, v: .1 + n * .06, hz: null, a: 0, trig: false }); }
    S.last = T;
  }

  // ---- drawing ----
  function draw(cv, vol, T) {
    const cw = cv.clientWidth, ch = cv.clientHeight; if (!ch) return;
    const d = devicePixelRatio || 1, W = Math.round(cw * d), H = Math.round(ch * d);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext("2d"), X = t => W - (T - t) / WIN * W, Y = v => H - 3 * d - v * (H - 6 * d);
    g.clearRect(0, 0, W, H); g.lineJoin = g.lineCap = "round";
    g.fillStyle = "#ff4fa338";
    for (const e of S.H) if (e.a) g.fillRect(X(e.t), 0, W * STEP / WIN + 1, H);
    if (!vol) {
      g.strokeStyle = "#28e0d0"; g.lineWidth = 2 * d; g.setLineDash([7 * d, 6 * d]);
      for (const f of [S.pmin, S.pmax]) { g.beginPath(); g.moveTo(0, Y(f)); g.lineTo(W, Y(f)); g.stroke(); }
      g.setLineDash([]);
      let p = null;
      for (const e of S.H) {
        if (e.hz == null) { p = null; continue; }
        const x = X(e.t), y = Y(e.hz), c = hue(e.hz), inr = e.hz >= S.pmin && e.hz <= S.pmax;
        g.strokeStyle = c;
        if (p) { g.globalAlpha = inr ? 1 : .35; g.lineWidth = 2.6 * d; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(x, y); g.stroke(); }
        p = [x, y];
      }
      g.globalAlpha = 1; return;
    }
    const pts = S.H.map(e => [X(e.t), Y(e.v)]);
    if (pts.length > 1) {
      const fg = g.createLinearGradient(0, 0, 0, H), lg = g.createLinearGradient(0, 0, 0, H);
      fg.addColorStop(0, "rgba(255,79,163,.85)"); fg.addColorStop(.5, "rgba(139,92,255,.55)"); fg.addColorStop(1, "rgba(40,224,208,.08)");
      lg.addColorStop(0, "#ff7ac0"); lg.addColorStop(.5, "#b58cff"); lg.addColorStop(1, "#28e0d0");
      g.fillStyle = fg; g.beginPath(); g.moveTo(pts[0][0], H); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(pts[pts.length - 1][0], H); g.fill();
      g.strokeStyle = lg;
      for (const [w, al] of [[7, .18], [2.6, 1]]) { g.globalAlpha = al; g.lineWidth = w * d; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts) g.lineTo(x, y); g.stroke(); }
      g.globalAlpha = 1;
    }
    const ly = Y(S.line);
    g.strokeStyle = "#ff4fa3"; g.lineWidth = 2 * d; g.setLineDash([7 * d, 6 * d]);
    g.beginPath(); g.moveTo(0, ly); g.lineTo(W, ly); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(20 * d, ly, 13 * d, 0, 7); g.fillStyle = "#ff4fa3"; g.fill(); g.lineWidth = 3.5 * d; g.strokeStyle = "#190b44"; g.stroke();
    g.strokeStyle = "#fff"; g.lineWidth = 2 * d; g.beginPath(); g.moveTo(20 * d, ly - 6 * d); g.lineTo(20 * d, ly + 6 * d); g.moveTo(16.5 * d, ly - 2.5 * d); g.lineTo(20 * d, ly - 6 * d); g.lineTo(23.5 * d, ly - 2.5 * d); g.moveTo(16.5 * d, ly + 2.5 * d); g.lineTo(20 * d, ly + 6 * d); g.lineTo(23.5 * d, ly + 2.5 * d); g.stroke();
    g.fillStyle = "#fff";
    for (const e of S.H) if (e.trig) { g.beginPath(); g.arc(X(e.t), ly, 4.5 * d, 0, 7); g.fill(); g.stroke(); }
    const big = !S.cfg, fs = big ? 26 : 12; g.font = `800 ${fs * d}px system-ui,sans-serif`; g.textAlign = "right"; g.fillStyle = S.tr.length >= CNT() ? "#ff4fa3" : "#b58cff"; g.fillText(`${S.tr.length} / ${CNT()}`, W - 10 * d, (big ? 62 : fs + 6) * d);
  }

  // ---- per-frame UI ----
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const T = vnow();
    if (S.on) { if (T - S.last > 1000) S.last = T - STEP; while (T - S.last >= STEP) { S.last += STEP; sample(S.last); } }
    el.classList.toggle("on", !!S.on); el.classList.toggle("al", !!S.al);
    $(".mn small").textContent = S.on ? "ON" : "OFF";
    const sth = S.sil ? `<span class="pl"><svg viewBox="0 0 24 24" ${SPK} style="width:14px;height:14px;vertical-align:-2px;margin-inline-end:5px"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>${S.sm === 1 ? "Alarm (vibrate)" : "Alarm (silent)"}</span>` : S.al ? `<span class="pl r"><svg viewBox="0 0 24 24" ${SPK} style="width:14px;height:14px;vertical-align:-2px;margin-inline-end:5px"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>Crying!</span>` : S.on ? "Listening..." : "Off";
    if (sth !== lastSt) $(".st").innerHTML = lastSt = sth;
    alEl.classList.toggle("on", !!S.al);
    if (S.al && cap.style.display !== "none") cap.style.display = "none";
    $(".fp").classList.toggle("cf", !!S.cfg); $(".om").style.display = S.on ? "none" : "flex"; $(".cb").classList.toggle("on", S.cry > .5 && !!S.on && !S.al);
    el.querySelectorAll(".mb").forEach(b => b.classList.toggle("sel", +b.dataset.v === S.sm));
    $(".lvl").style.width = (S.on ? S.lv * 100 : 0) + "%";
    $(".thr").style.left = S.line * 100 + "%";
    $(".lv").textContent = Math.round(30 + S.line * 70) + " dB";
    $(".bd").style.cssText = `left:${S.pmin * 100}%;width:${(S.pmax - S.pmin) * 100}%`;
    $(".h1").style.left = S.pmin * 100 + "%"; $(".h2").style.left = S.pmax * 100 + "%";
    const hzf = f => Math.round((200 + f * 800) / 10) * 10;
    $(".pv").textContent = hzf(S.pmin) + "-" + hzf(S.pmax) + " Hz";
    $(".cv").textContent = CNT() + (CNT() === 1 ? " time" : " times"); $(".wv").textContent = WINS() + (WINS() === 1 ? " second" : " seconds");
    $(".kc").style.left = $(".rfc").style.width = S.cf * 100 + "%"; $(".kw").style.left = $(".rfw").style.width = S.wf * 100 + "%";
    draw($(".gv"), true, T); draw($(".gp"), false, T);
  }

  // ---- animation helpers (stale-safe: reject when step changed) ----
  const mk = id => {
    const chk = () => { if (id !== tok || !alive) throw "stale"; };
    const w = ms => new Promise((ok, no) => { const t0 = vnow(), d = ms * sp; const f = () => { if (id !== tok || !alive) return no("stale"); vnow() - t0 >= d ? ok() : setTimeout(f, 30); }; f(); });
    const tw = (ms, f) => new Promise((ok, no) => {
      const t0 = vnow(), d = ms * sp;
      const fr = () => {
        if (id !== tok || !alive) return no("stale");
        const t = clamp((vnow() - t0) / d, 0, 1);
        f(t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        t < 1 ? requestAnimationFrame(fr) : ok();
      };
      requestAnimationFrame(fr);
    });
    const mv = (e, ms = 800, dx = 0, dy = 0) => { const [x, y] = ctr(e), x0 = hx, y0 = hy; return tw(ms, k => { hx = x0 + (x + dx - x0) * k; hy = y0 + (y + dy - y0) * k; put(); }); };
    const down = () => { hand.classList.add("dn"); return w(130); };
    const up = () => { hand.classList.remove("dn"); return w(130); };
    const tap = async (e, fn) => {
      await mv(e); await down(); chk();
      const r = document.createElement("i"); r.className = "rip"; r.style.cssText = `left:${hx}px;top:${hy}px`; el.appendChild(r); setTimeout(() => r.remove(), 700);
      fn && fn(); await up();
    };
    const drag = async (e, from, to, ms, set) => {
      await mv(e, 800); await down();
      await tw(ms, k => { set(from + (to - from) * k); const [x, y] = ctr(e); hx = x; hy = y; put(); });
      await up();
    };
    return { w, tw, mv, tap, drag, chk, until: async f => { while (!f()) await w(60); } };
  };

  // ---- the steps ----
  const words = t => { let i = 0; return t.split(" ").map(w => "<em>" + [...w].map(c => `<span style="--i:${i++}">${c}</span>`).join("") + "</em>").join(" "); };
  const zoomIn = async h => { // FLIP: the real app grows out of the phone on the nightstand; the scene itself is never scaled
    const ph = $(".house .nt-phone rect"); if (!ph) return;
    const r = ph.getBoundingClientRect(), scn = $(".scn"), stg = $(".stg");
    const tb = $(".top").getBoundingClientRect().bottom, nt = $(".nav").getBoundingClientRect().top;
    el.classList.add("zmo"); stg.style.cssText = `top:${tb}px;height:${nt - tb}px;transform-origin:0 0;opacity:0`;
    const f = $(".fp").getBoundingClientRect(), sr = stg.getBoundingClientRect();
    const s0 = Math.min(r.width / f.width, r.height / f.height), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const ox = f.left + f.width / 2 - sr.left, oy = f.top + f.height / 2 - sr.top;
    stg.style.transformOrigin = `${ox}px ${oy}px`;
    const dx = cx - (f.left + f.width / 2), dy = cy - (f.top + f.height / 2);
    await h.tw(1600, k => {
      const z = Math.pow(s0, 1 - k);
      stg.style.opacity = String(Math.min(1, k * 6)); stg.style.transform = `translate(${dx * (1 - k)}px,${dy * (1 - k)}px) scale(${z})`;
      scn.style.opacity = String(1 - clamp((k - .2) / .8, 0, 1));
    });
    el.classList.remove("zmo", "sc"); stg.style.cssText = ""; scn.style.opacity = "";
  };
  const scene = (fn, ms, title, zoom) => async h => {
    const hs = $(".house"), scn = $(".scn"); hs.innerHTML = "";
    $(".intro h2").innerHTML = words(title); scn.classList.add("it");
    await h.w(2600); scn.classList.remove("it");
    try { if (typeof window[fn] !== "function") throw 0; window[fn](hs); } catch (e) { hs.innerHTML = '<div class="ph0">scene</div>'; }
    await h.w(ms);
    if (zoom) await zoomIn(h);
  };
  const say = t => { cap.innerHTML = `<span>${t}</span>`; cap.style.display = "block"; place(); };
  const SEQ = [
    scene("drawHouse", 6500, "Remotely alerts when the baby cries"),
    scene("drawNight", 16500, "Feeding while sleeping", 1),
    async h => { // demo: ONE big volume graph; three crossings of the line = alert
      const burst = async (n, on = 550, off = 650) => { for (let i = 0; i < n && !S.al; i++) { S.cry = 1; await h.w(on); S.cry = 0; await h.w(off); } };
      await h.w(700); say("Turn on");
      await h.tap($(".omb"), () => { S.on = 1; prefill(vnow()); S.H = []; });
      hand.style.opacity = 0; { const q = $(".stt").getBoundingClientRect(); hx = innerWidth / 2; hy = q.top - 60; put(); }
      await h.w(1400); say("3 times above the line = alert"); await h.w(900);
      await burst(3); await h.until(() => S.al); cap.style.display = "none"; await h.w(2400);
       hand.style.opacity = 1; hand.classList.remove("zi"); void hand.offsetWidth; hand.classList.add("zi");
      await h.tap($(".stop"), () => { S.al = 0; S.latch = 1; S.sil = 0; }); await h.w(900);
      hand.style.opacity = 0; await h.w(500);
    },
    async h => { // settings: title card, then expand configuration and tweak everything
      const scn = $(".scn"); $(".house").innerHTML = ""; $(".intro h2").innerHTML = words("Settings"); scn.classList.add("it");
      await h.w(2400); scn.classList.remove("it"); el.classList.remove("sc");
      const burst = async (n, on = 550, off = 650) => { for (let i = 0; i < n; i++) { S.cry = 1; await h.w(on); S.cry = 0; await h.w(off); } };
      hx = innerWidth * .5; hy = innerHeight * .6; hand.style.opacity = 1; hand.classList.remove("zi"); void hand.offsetWidth; hand.classList.add("zi"); put();
      await h.w(600); say("Open settings");
      await h.tap($(".cfb"), () => { S.cfg = 1; }); await h.w(900);
      say("Alarm line");
      await h.drag($(".thr em"), .5, .3, 1100, v => S.line = v);
      await burst(1); await h.w(200);
      say("Only these pitches count");
      await h.drag($(".h1 em"), .12, .38, 900, v => S.pmin = v);
      await h.drag($(".h2 em"), .88, .68, 900, v => S.pmax = v);
      await burst(1); await h.w(200);
      say("How many times");
      await h.drag($(".kc em"), S.cf, 4 / 9, 900, v => S.cf = v);
      say("Within how many seconds");
      await h.drag($(".kw em"), S.wf, 12 / 59, 900, v => S.wf = v);
      await h.w(400); say("Mute");
      await h.tap($('.mb[data-m="mute"]'), () => { S.sm = 2; }); await h.w(900);
      say("Vibrate");
      await h.tap($('.mb[data-m="vib"]'), () => { S.sm = 1; }); await h.w(900);
      say("Sound");
      await h.tap($('.mb[data-m="sound"]'), () => { S.sm = 0; }); await h.w(700);
      say("Back to graph");
      await h.tap($(".bkb"), () => { S.cfg = 0; }); await h.w(1800);
    },
    async h => { await h.w(1); }, // ready
  ];
  const SETUP = [{ on: 0 }, { on: 0 }, { on: 0 }, { on: 1 }, { on: 0 }];

  function setPause(v) {
    v = v ? 1 : 0; if (v === paused) return;
    if (v) { pAt = performance.now(); paused = 1; } else { pOff += performance.now() - pAt; paused = 0; }
    el.classList.toggle("pz", !!paused); $(".pp").setAttribute("aria-label", paused ? "Resume" : "Pause");
    try { const m = M(); if (paused) { musicWas = m && m.isOn() ? 1 : 0; if (musicWas) m.toggle(); } else if (musicWas) { musicWas = 0; m && m.toggle(); } } catch (e) {}
    sndUi();
  }
  function finish() { try { localStorage.setItem("tutDone", "1"); } catch (e) {} stop(); }
  const M = () => window.TutorialMusic, snd = $(".snd"), wel = $(".wel");
  const sndUi = () => snd.classList.toggle("off", !(M() && M().isOn()));
  let wt = 0, wt2 = 0;
  function begin() { clearTimeout(wt); clearTimeout(wt2); if (cur >= 0) return; el.classList.remove("w"); go(0); }
  function welcome() {
    cur = -1; el.classList.add("w");
    wt = setTimeout(() => wel.classList.add("wo"), 3300 * sp); wt2 = setTimeout(begin, 3800 * sp);
  }
  function go(n) {
    if (n >= N) return finish();
    setPause(0); cur = n; const id = ++tok;
    el.querySelectorAll(".zm").forEach(z => { z.style.transition = "opacity .5s"; z.style.opacity = 0; setTimeout(() => z.remove(), 550); });
    { const sc = $(".scn"); sc.style.transform = sc.style.opacity = ""; }
    if (n > 0) try { M() && M().ding(); } catch (e) {}
    Object.assign(S, { cfg: 0, lr: -1e9, line: .5, cry: 0, cv: 0, al: 0, sil: 0, latch: 0, wo: 0, tr: [], cf: 2 / 9, wf: 2 / 59, sm: 0, pmin: .15, pmax: .85, lv: 0, H: [] }, SETUP[n]);
    if (S.on) prefill(vnow());
    const demo = n === 2; $(".scn").classList.remove("it", "tt"); $(".stg").style.cssText = ""; $(".scn").style.opacity = ""; el.classList.remove("zmo");
    el.classList.toggle("sc", n < 2 || n === 3); el.classList.toggle("rd", n === N - 1);
    hand.style.opacity = demo ? 1 : 0;
    [...dots.children].forEach((d, i) => d.className = i === n ? "on" : i < n ? "d" : "");
    cap.innerHTML = ""; cap.style.display = "none";
    if (n === 2) { hx = innerWidth * .5; hy = innerHeight * .6; hand.classList.remove("zi"); void hand.offsetWidth; hand.classList.add("zi"); put(); } else place();
    (async () => {
      try { await SEQ[n](mk(id)); if (n < N - 1) { await mk(id).w(700); go(n + 1); } }
      catch (e) { if (e !== "stale") console.error(e); }
    })();
  }

  const jump = n => { if (cur < 0) { clearTimeout(wt); clearTimeout(wt2); el.classList.remove("w"); cur = 0; } hand.classList.remove("dn"); go(clamp(n, 0, N - 1)); };
  const onClick = e => { if (e.target.closest(".snd")) { try { M() && M().toggle(); } catch (x) {} return sndUi(); } if (e.target.closest(".skip")) return finish();
    if (e.target.closest(".nav .pp")) return setPause(!paused); if (e.target.closest(".nav .bk")) return jump(cur - 1); if (e.target.closest(".nav .nx")) return jump(cur + 1);
    const dt = e.target.closest(".dots i"); if (dt) return jump([...dots.children].indexOf(dt)); if (cur < 0) return begin(); if (e.target.closest(".start")) return finish(); if (cur < N - 1) setPause(!paused); };
  const onKey = e => { if (e.key === "Escape") finish(); else if (e.key === " ") { e.preventDefault(); if (cur >= 0 && cur < N - 1) setPause(!paused); } else if (e.key === "ArrowRight") jump(cur + 1); else if (e.key === "ArrowLeft") jump(cur - 1); };
  let rt = 0; const onResize = () => { clearTimeout(rt); rt = setTimeout(() => alive && go(cur), 250); };
  el.addEventListener("click", onClick); addEventListener("keydown", onKey); addEventListener("resize", onResize);
  kill = () => { alive = 0; tok++; clearTimeout(wt); clearTimeout(wt2); try { M() && M().stop(); } catch (e) {} cancelAnimationFrame(raf); clearTimeout(rt); removeEventListener("keydown", onKey); removeEventListener("resize", onResize); el.remove(); css.remove(); };
  put(); raf = requestAnimationFrame(frame);
  try { M() && M().start(); } catch (e) {}
  sndUi(); welcome();
}

window.Tutorial = { start, stop };
})();
