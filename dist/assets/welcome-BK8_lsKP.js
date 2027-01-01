const M="modulepreload",w=function(e){return"/"+e},g={},A=function(t,o,c){let n=Promise.resolve();if(o&&o.length>0){let p=function(a){return Promise.all(a.map(d=>Promise.resolve(d).then(h=>({status:"fulfilled",value:h}),h=>({status:"rejected",reason:h}))))};document.getElementsByTagName("link");const s=document.querySelector("meta[property=csp-nonce]"),i=s?.nonce||s?.getAttribute("nonce");n=p(o.map(a=>{if(a=w(a),a in g)return;g[a]=!0;const d=a.endsWith(".css"),h=d?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${a}"]${h}`))return;const l=document.createElement("link");if(l.rel=d?"stylesheet":M,d||(l.as="script"),l.crossOrigin="",l.href=a,i&&l.setAttribute("nonce",i),document.head.appendChild(l),d)return new Promise((v,b)=>{l.addEventListener("load",v),l.addEventListener("error",()=>b(new Error(`Unable to preload CSS for ${a}`)))})}))}function r(s){const i=new Event("vite:preloadError",{cancelable:!0});if(i.payload=s,window.dispatchEvent(i),!i.defaultPrevented)throw s}return n.then(s=>{for(const i of s||[])i.status==="rejected"&&r(i.reason);return t().catch(r)})},L="/assets/first-ticket-OhKo9uMH.webp",k="neonrush:quiet-ui",u=matchMedia("(prefers-reduced-motion: reduce)"),V=document.documentElement;let f=!1;try{f=localStorage.getItem(k)==="1"}catch{}const Z=()=>!f&&!u.matches&&!document.hidden,m=new Set;function H(){const e=f||u.matches;if(V.dataset.rushMotion=e?"quiet":"full",e)for(const t of m)t.cancel();document.querySelectorAll(".effect-option,.cast-preview").forEach(t=>t.dispatchEvent(new Event("rushmotionchange")))}H();u.addEventListener("change",H);document.addEventListener("visibilitychange",()=>{if(document.hidden)for(const e of m)e.cancel()});function P(){const e=document.createElement("button");e.className="effect-option";const t=()=>{e.setAttribute("aria-pressed",String(f||u.matches)),e.textContent="메뉴 연출 줄이기";const o=document.createElement("i");o.textContent=u.matches?"기기 설정":f?"켬":"끔",e.append(o),e.disabled=u.matches};return e.onclick=()=>{f=!f;try{localStorage.setItem(k,f?"1":"0")}catch{}H()},e.addEventListener("rushmotionchange",t),t(),e}const E="cubic-bezier(.16,.8,.25,1)";function S(e,t,o,c=0,n=E){if(!Z()||!e?.isConnected||!e.animate)return;const r=e.animate(t,{duration:o,delay:c,easing:n,fill:c?"backwards":"none"});m.add(r);const s=()=>m.delete(r);return r.addEventListener("finish",s,{once:!0}),r.addEventListener("cancel",s,{once:!0}),r}function B(e,t=1.15,o=0){return S(e,[{scale:".91"},{scale:String(t),offset:.38},{scale:".98",offset:.76},{scale:"1"}],335,o,"ease-out")}const x=`<svg class="rush-mark" viewBox="0 0 452 163" aria-hidden="true">
 <defs>
  <linearGradient id="ice-type" x2="0" y2="1">
   <stop stop-color="#ffffff"/><stop offset=".42" stop-color="#c7fcff"/><stop offset=".44" stop-color="#75ecff"/><stop offset="1" stop-color="#13bdfb"/>
  </linearGradient>
  <linearGradient id="sun-type" x2="0" y2="1">
   <stop stop-color="#fffbb2"/><stop offset=".42" stop-color="#ffe969"/><stop offset=".44" stop-color="#ffcc28"/><stop offset="1" stop-color="#ff8531"/>
  </linearGradient>
  <path id="type-a" fill-rule="evenodd" d="M4 12H23V66H43V84H4ZM34 37H49V7H66V94H49V55H34ZM73 4H91V99H73Z
   M147 3C170 3 182 10 182 25S169 47 147 47 112 40 112 25 124 3 147 3ZM147 18C137 18 131 20 131 25S137 32 147 32 163 30 163 25 157 18 147 18Z
   M103 53H137V43H157V53H191V68H103ZM113 73H133V84H183V99H113Z"/>
  <path id="type-b" d="M206 10H258V54H225V68H258V85H206V38H239V27H206ZM263 37H274V4H294V99H274V55H263Z
   M328 8H347L350 34 371 73 354 83 338 51 321 87 303 77 324 36ZM376 4H396V99H376Z"/>
  <clipPath id="mark-ink"><use href="#type-a"/><use href="#type-b"/></clipPath>
 </defs>
 <g transform="translate(36 17) skewX(-10) rotate(-3 200 70)" stroke-linejoin="round">
  <g fill="#11143a" stroke="#11143a" stroke-width="17">
   <use href="#type-a"/><use href="#type-b"/><use href="#type-a" y="9"/><use href="#type-b" y="9"/>
  </g>
  <g stroke-width="6">
   <use href="#type-a" fill="#3551b1" stroke="#3551b1" y="7"/>
   <use href="#type-b" fill="#d64439" stroke="#d64439" y="7"/>
  </g>
  <g stroke="#121337" stroke-width="6" paint-order="stroke fill">
   <use href="#type-a" fill="url(#ice-type)"/><use href="#type-b" fill="url(#sun-type)"/>
  </g>
  <g clip-path="url(#mark-ink)"><path class="mark-gloss" fill="#fff" d="M-44 0H-6L-28 104H-66ZM-88 0H-66L-88 104H-110Z"/></g>
  <path fill="none" stroke="white" stroke-width="3" opacity=".92" d="M7 40V15H20M77 32V8H88M209 21V13H255M278 30V8H291M380 30V8H393"/>
  <path fill="#11143a" d="M62 104H346L316 139H88Z"/>
  <path fill="#76eaff" d="M34 113H95L100 119H50ZM74 123H104L109 129H87Z"/>
  <path fill="#ffbb37" d="M371 113H310L305 119H355ZM331 123H301L296 129H318Z"/>
  <g fill="white" font-size="21" font-weight="900" letter-spacing="2.2" font-family="Arial,sans-serif" text-anchor="middle">
   <text x="149" y="130">NEON</text><text x="257" y="130">RUSH</text>
  </g>
  <path fill="#ffdb38" stroke="#11143a" stroke-width="3" stroke-linejoin="miter" d="M204 105H222L210 118H220L191 143 199 125H188Z"/>
 </g>
 <path class="mark-star" fill="white" d="M427 4 430 15 442 18 430 21 427 33 424 21 412 18 424 15Z"/><path class="mark-star" fill="white" d="M17 89 20 98 30 101 20 104 17 115 14 104 4 101 14 98Z"/>
</svg>`,C=`<svg viewBox="0 0 18 18" aria-hidden="true">
 <path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.909c1.702-1.567 2.683-3.875 2.683-6.614Z"/>
 <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.957-2.18l-2.91-2.26c-.805.54-1.835.86-3.047.86-2.344 0-4.328-1.584-5.036-3.71H.956v2.332A8.997 8.997 0 0 0 9 18Z"/>
 <path fill="#FBBC05" d="M3.964 10.71a5.41 5.41 0 0 1 0-3.42V4.958H.956a9.01 9.01 0 0 0 0 8.084Z"/>
 <path fill="#EA4335" d="M9 3.58c1.322 0 2.508.455 3.44 1.346l2.58-2.58C13.463.89 11.426 0 9 0A8.997 8.997 0 0 0 .956 4.958L3.964 7.29C4.672 5.164 6.656 3.58 9 3.58Z"/>
</svg>`,q=`<svg viewBox="0 0 40 36" aria-hidden="true" fill="#343052" stroke="#251c3b" stroke-width="2.5" stroke-linejoin="round">
 <path d="M20 8C12 8 7 4 4 15L1.8 26C.9 34 7 34 10 30L14 25H26L30 30C34 34 39 33 38 26L36 15C33 4 28 8 20 8Z"/>
 <path d="M7 16H17M12 11V21" stroke="#fff5c8" stroke-width="3.4" stroke-linecap="round"/>
 <circle cx="27" cy="18" r="2.6" stroke="none" fill="#72eeff"/><circle cx="32" cy="13" r="2.6" stroke="none" fill="#ff748d"/>
</svg>`;function y(e){return e.classList.contains("welcome")||(delete e.dataset.dock,e.hidden=!1,e.className="welcome",e.innerHTML='<div class="rush-sky" aria-hidden="true"><img alt="" fetchpriority="high"><div class="sky-trails"></div></div><h1 aria-label="네온러시">'+x+'</h1><div class="welcome-actions"></div>',e.querySelector("img").src=L),e.querySelector(".welcome-actions")}function N(e,t,o){const c=y(e);if(c.innerHTML='<div class="entry-status" role="status">'+t+'<div class="entry-dots"><i></i><i></i><i></i></div></div>',o){const n=document.createElement("button");n.className="entry-back",n.textContent="돌아가기",n.onclick=o,c.append(n)}}function G(e){const t=y(e);t.innerHTML='<div role="alert">게임을 불러오지 못했어요.</div><button class="entry-guest">다시 불러오기</button>',t.querySelector("button").onclick=()=>location.reload()}function j(e,t,o,c,n=""){const r=y(e);r.innerHTML='<div class="debut-hook"><b>셋이 잘린 날, 공연은 <em>매진</em>됐다.</b><span>우리가 만든 무대에 우리 이름만 없다.</span></div><button class="entry-guest pass-action">'+q+(t?"게스트로 계속하기":"게스트로 시작")+'</button><button class="entry-google">'+C+'Google로 로그인</button><div class="entry-info" role="status">게스트 진행도는 이 브라우저에만 저장돼요</div>';const[s,i]=r.querySelectorAll("button");if(i.onclick=o,s.onclick=c,n){const p=r.querySelector(".entry-info");p.classList.add("entry-error"),p.textContent=n}}function T(e){const t=e?.code;return t==="auth/popup-closed-by-user"||t==="auth/cancelled-popup-request"?"로그인을 취소했어요. 다시 선택해 주세요.":t==="auth/popup-blocked"?"팝업을 허용한 뒤 다시 시도해 주세요.":t==="auth/network-request-failed"||t==="unavailable"||!navigator.onLine?"인터넷 연결을 확인하고 다시 시도해 주세요.":location.protocol==="file:"?"Google 로그인은 웹 버전에서 이용할 수 있어요.":"계정에 연결하지 못했어요. 다시 시도해 주세요."}export{A as _,Z as a,S as b,T as c,G as l,P as m,B as p,N as s,j as w};
