(()=>{
 const script=document.currentScript;
 const frame=new URL('crystal-frame-v3.svg',script.src).href;
 const style=document.createElement('style');
 style.textContent=`
.latest-grid{align-items:start}
.latest-card .crystal-stage{position:relative;aspect-ratio:2/3;width:100%;isolation:isolate;background:transparent}
.latest-card .crystal-stage .poster-link{position:absolute;top:5%;left:12%;width:76%;background:transparent;overflow:visible}
.latest-card .crystal-stage .poster-link img{display:block;width:100%;height:auto;object-fit:contain}
.latest-card .crystal-stage .crystal-overlay{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;z-index:2}
.latest-card .crystal-stage .crystal-action{position:absolute;width:44%;left:28%;z-index:3;display:flex;justify-content:center;align-items:center;color:#f5e1b5;text-decoration:none;font:700 clamp(9px,1vw,12px)/1.1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:.045em;min-height:44px;text-align:center;border-radius:4px;text-shadow:0 1px 5px #000;transition:filter .2s}
.latest-card .crystal-stage .crystal-action span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.latest-card .crystal-stage .crystal-read{left:28%;top:73.4%;height:8.2%}
.latest-card .crystal-stage .crystal-listen{left:31%;width:38%;top:85.7%;height:12.9%}
.latest-card .crystal-stage .crystal-action:hover,.latest-card .crystal-stage .crystal-action:focus-visible{outline:2px solid #e8c996;outline-offset:1px;box-shadow:0 0 15px #e8c99665}
.latest-card figcaption{justify-content:center;padding-top:0}
.latest-card figcaption .poster-action{display:none}
#listen-player{max-width:766px;margin:0 auto 34px;border:1px solid #554535;padding:18px 20px;background:#0b0b0e;scroll-margin-top:15px}
#listen-player h2{color:#d5b678;font-size:21px;font-weight:500;line-height:1.25;margin:0 0 8px}
#listen-player p{font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#c1b6a4;margin:0 0 12px}
#listen-player .listen-controls{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#listen-player button,#listen-player select{min-height:44px;background:#111014;color:#e9dfce;border:1px solid #786444;padding:9px 13px;font:600 13px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;border-radius:3px}
#listen-player button:first-child{background:#c5a46d;color:#080808}
#listen-player button:disabled{opacity:.45}
#listen-player .listen-status{margin:12px 0 0}
@media(max-width:600px){.latest-card .crystal-stage .crystal-action{font-size:12px}.latest-card .crystal-stage{margin:auto}}
`;
 document.head.append(style);
 for(const card of document.querySelectorAll('.latest-card')){
  const cover=card.querySelector('.poster-link');if(!cover)continue;
  const href=cover.getAttribute('href');
  const stage=document.createElement('div');stage.className='crystal-stage';
  card.insertBefore(stage,cover);stage.append(cover);
  const overlay=document.createElement('img');overlay.className='crystal-overlay';overlay.alt='';overlay.setAttribute('aria-hidden','true');overlay.addEventListener('error',()=>{stage.before(cover);stage.remove();card.querySelector('.poster-action').style.display='inline-flex'});overlay.src=frame;stage.append(overlay);
  for(const [role,label,url] of [['read','Читать',href],['listen','Слушать',href+'#listen-player']]){
   const link=document.createElement('a');link.className='crystal-action crystal-'+role;link.href=url;link.setAttribute('aria-label',label+' '+card.id.replace('episode-','серию '));const span=document.createElement('span');span.textContent=label;link.append(span);stage.append(link);
  }
 }
 const article=document.querySelector('article');
 if(!article)return;
 const player=document.createElement('section');player.id='listen-player';player.setAttribute('aria-label','Прослушивание полной серии');
 player.innerHTML='<h2>Слушать серию</h2><p>Озвучивание текста голосом твоего устройства. Выбери удобную скорость.</p><div class="listen-controls"><button type="button" id="listen-start">▶ Слушать</button><button type="button" id="listen-pause" disabled>Пауза</button><button type="button" id="listen-stop" disabled>Стоп</button><label>Скорость <select id="listen-rate"><option value="0.85">0,85×</option><option value="1" selected>1×</option><option value="1.15">1,15×</option><option value="1.3">1,3×</option></select></label></div><p class="listen-status" role="status" aria-live="polite">Готово к прослушиванию</p>';
 article.before(player);
 const link=document.createElement('a');link.href='#listen-player';link.textContent='Слушать';document.querySelector('.actions')?.append(link);
 const start=player.querySelector('#listen-start'),pause=player.querySelector('#listen-pause'),stop=player.querySelector('#listen-stop'),rate=player.querySelector('#listen-rate'),status=player.querySelector('.listen-status');
 if(!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window)){start.disabled=true;status.textContent='В этом браузере озвучивание недоступно. Открой серию в Safari или Chrome.';return}
 const synth=window.speechSynthesis;
 const paragraphs=[...article.querySelectorAll('h2,p')].map(e=>e.innerText.trim().replace(/Небесная коррупция\s*·\s*Серия\s*№?\d+[^\n]*?Page\s+\d+\s+of\s+\d+/g,'').trim()).filter(Boolean);
 const chunks=paragraphs.flatMap(p=>p.match(/.{1,190}(?:[.!?;…]\s|\s|$)|.{1,190}/gu)||[]);
 let i=0,active=false,utterance=null,epoch=0;
 function reset(message){active=false;start.disabled=false;pause.disabled=true;stop.disabled=true;pause.textContent='Пауза';status.textContent=message}
 function next(token){if(token!==epoch||!active)return;if(i>=chunks.length){reset('Серия завершена');return}const u=new SpeechSynthesisUtterance(chunks[i]);utterance=u;u.lang='ru-RU';u.rate=Number(rate.value);const voices=synth.getVoices();const voice=voices.find(v=>v.localService&&v.lang.toLowerCase().startsWith('ru'))||voices.find(v=>v.lang.toLowerCase().startsWith('ru'));if(voice)u.voice=voice;u.onstart=()=>{if(token===epoch)status.textContent='Воспроизведение · '+Math.round(100*i/chunks.length)+'%'};u.onend=()=>{if(token===epoch&&active){i++;next(token)}};u.onerror=e=>{if(token===epoch&&active){reset('Системный голос не запустился в этом браузере. Попробуй Safari или Chrome на устройстве с русским голосом. Текст и PDF доступны.')}};synth.speak(u)}
 start.onclick=()=>{epoch++;synth.cancel();i=0;active=true;start.disabled=true;pause.disabled=false;stop.disabled=false;status.textContent='Запускаю голос…';next(epoch)};
 pause.onclick=()=>{if(!active)return;if(synth.paused){synth.resume();pause.textContent='Пауза';status.textContent='Воспроизведение'}else{synth.pause();pause.textContent='Продолжить';status.textContent='Пауза'}};
 stop.onclick=()=>{epoch++;synth.cancel();reset('Остановлено')};
 window.addEventListener('pagehide',()=>{epoch++;synth.cancel()});
 if(location.hash==='#listen-player')requestAnimationFrame(()=>player.scrollIntoView({block:'start'}));
})();
