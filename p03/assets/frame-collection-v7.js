(()=>{
 const script=document.currentScript;
 const frame=new URL('crystal-frame-v6-3.svg',script.src).href;
 const style=document.createElement('style');style.textContent=`
 body{isolation:isolate}
 body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:-1;background:radial-gradient(ellipse at 10% 12%,#8d7f6622,transparent 36%),radial-gradient(ellipse at 84% 72%,#8899a018,transparent 38%),radial-gradient(circle at 30% 34%,#d1c6a592 0 0.6px,transparent 1.2px),radial-gradient(circle at 75% 22%,#abbcc777 0 0.4px,transparent 1px);background-size:100% 100%,100% 100%,191px 251px,293px 337px;opacity:.38;animation:crystalDrift 48s ease-in-out infinite alternate}
 @keyframes crystalDrift{0%{background-position:0 0,0 0,0 0,0 0;opacity:.25}100%{background-position:0 0,0 0,40px -27px,-31px 49px;opacity:.44}}
 @media(prefers-reduced-motion:reduce){body::before{animation:none}.crystal-action .crystal-hit{transition:none!important}}
 .latest-card .crystal-stage{position:relative;aspect-ratio:2/3;width:100%;isolation:isolate;overflow:hidden;background:transparent;container-type:inline-size}
 .latest-card .crystal-mask{position:absolute;inset:0;clip-path:polygon(19.8% 7.3%,80.2% 7.3%,88.3% 12.4%,88.3% 67.1%,79.4% 73.2%,20.6% 73.2%,11.7% 67.1%,11.7% 12.4%);background:#050507}
 .latest-card .crystal-stage .poster-link{position:absolute;left:6.5%;top:3.6%;width:87%;height:77.3%;overflow:hidden;background:#050507}
 .latest-card .crystal-stage .poster-link img{width:100%;height:100%;aspect-ratio:auto;object-fit:cover;transform:translateY(-4%);background:#050507}
 .latest-card .crystal-stage .crystal-overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:2}
 .latest-card .crystal-action{position:absolute;z-index:3;display:block;background:transparent;text-decoration:none;outline:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
 .latest-card .crystal-read{left:23.4%;top:79.275%;width:53.3%;height:max(44px,6.25%);transform:translateY(-50%);clip-path:polygon(12% 0,88% 0,100% 50%,88% 100%,12% 100%,0 50%)}
 .latest-card .crystal-listen{left:30.3%;top:84.2%;width:39.4%;height:13.9%;min-height:44px;clip-path:polygon(0 0,100% 0,50% 100%)}
 .latest-card .crystal-hit{width:100%;height:100%;display:block;overflow:visible;pointer-events:none;opacity:0;transition:opacity .22s}
 .latest-card .crystal-read .crystal-hit{position:absolute;top:50%;height:min(100%,9.375cqw);transform:translateY(-50%)}\n .latest-card .crystal-hit polygon{fill:#e5ca8d0b;stroke:#e5ca8d;stroke-width:1.6;vector-effect:non-scaling-stroke;stroke-linejoin:round;filter:drop-shadow(0 0 3px #fff3cc)}
 .latest-card .crystal-action:hover .crystal-hit{opacity:.68}
 .latest-card .crystal-action:focus-visible .crystal-hit{opacity:1}.latest-card .crystal-action:focus-visible .crystal-hit polygon{stroke:#fff8e0;stroke-width:2.2}
 .latest-card .crystal-action:active .crystal-hit{opacity:1}.latest-card .crystal-action:active .crystal-hit polygon{fill:#f4d69542;stroke:#fff5b4;stroke-width:2.5;filter:drop-shadow(0 0 5px #ffe4a3)}
 .latest-card figcaption{justify-content:center;padding-top:1px}
 .latest-card.enhanced figcaption .poster-action{display:none}
 `;
 document.head.append(style);
 for(const card of document.querySelectorAll('.latest-card')){
 const cover=card.querySelector('.poster-link');if(!cover)continue;const href=cover.getAttribute('href');
 const stage=document.createElement('div');stage.className='crystal-stage';
 const mask=document.createElement('div');mask.className='crystal-mask';
 card.insertBefore(stage,cover);stage.append(mask);mask.append(cover);
 card.classList.add('enhanced');
 const overlay=document.createElement('img');overlay.className='crystal-overlay';overlay.alt='';overlay.setAttribute('aria-hidden','true');overlay.addEventListener('error',()=>{stage.before(cover);stage.remove();card.classList.remove('enhanced')});overlay.src=frame;stage.append(overlay);
 for(const [role,label,url,points] of [['read','Читать',href,'12,5 88,5 98,50 88,95 12,95 2,50'],['listen','Слушать',href+'#listen-player','3,4 97,4 50,97']]){
 const link=document.createElement('a');link.className='crystal-action crystal-'+role;link.href=url;link.setAttribute('aria-label',label+' '+card.id.replace('episode-','серию '));
 link.innerHTML='<svg class="crystal-hit" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="'+points+'"/></svg>';
 stage.append(link);
 }
 }
})();