(()=>{
 const host=document.querySelector('#listen-player');const article=document.querySelector('article');if(!host||!article)return;
 const m=location.pathname.match(/episode-(76|77|78|79)\.html$/);if(!m)return;const episode=Number(m[1]);
 const script=document.currentScript;const base=new URL('../audio/',script.src);
 const nativeControls=host.querySelector('.listen-controls'),nativeStatus=host.querySelector('.listen-status');
 const oldIntro=host.querySelector('p');if(oldIntro)oldIntro.textContent='Полная аудиоверсия авторского сценария. Нейросетевые голоса, без сокращения текста.';
 const fallback=document.createElement('details');fallback.className='neural-fallback';fallback.innerHTML='<summary>Системный голос устройства (русский, резервный)</summary>';
 if(nativeControls)fallback.append(nativeControls);if(nativeStatus)fallback.append(nativeStatus);host.append(fallback);
 const node=document.createElement('div');node.className='neural-player';
 node.innerHTML='<div class="neural-top"><label for="neural-language">Язык</label><select id="neural-language"><option value="ru">Русский</option></select><span class="neural-voice" aria-live="polite"></span></div><audio id="neural-audio" controls preload="auto" aria-label="Полная нейросетевая озвучка"></audio><div class="neural-actions"><button type="button" class="neural-play" disabled>Загрузка…</button><button type="button" class="neural-stop" disabled>Стоп</button><label>Глава <select class="neural-chapter" aria-label="Глава" disabled></select></label><label>Скорость <select class="neural-rate"><option value=".85">0,85×</option><option value="1" selected>1×</option><option value="1.15">1,15×</option><option value="1.3">1,3×</option></select></label></div><progress class="neural-progress" value="0" max="1" aria-label="Весь выпуск"></progress><p class="neural-time">0:00</p><p class="neural-status" role="status" aria-live="polite">Проверяю аудиоверсию…</p><p class="neural-pending" aria-live="polite"></p>';
 host.insertBefore(node,fallback);
 const st=document.createElement('style');st.textContent=`
 #listen-player .neural-player{display:grid;gap:12px;margin:12px 0 16px}
 #listen-player .neural-top,#listen-player .neural-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
 #listen-player .neural-top label,#listen-player .neural-actions label{font-size:13px;color:#d5c6af}
 #listen-player .neural-voice{font-size:12px;color:#d5b678}
 #listen-player audio{display:block;width:100%;height:46px;color-scheme:dark;accent-color:#c5a46d}
 #listen-player .neural-player button:first-child{background:#c5a46d;color:#080808}
 #listen-player .neural-player button:focus-visible,#listen-player .neural-player select:focus-visible,#listen-player summary:focus-visible{outline:2px solid #e8c996;outline-offset:3px}
 #listen-player .neural-progress{width:100%;height:5px;accent-color:#c5a46d;background:#211e18;border:0}
 #listen-player .neural-time,#listen-player .neural-status,#listen-player .neural-pending{margin:0;color:#c1b6a4;font-size:12px}
 #listen-player .neural-fallback{border-top:1px solid #403a30;padding-top:12px;color:#b29e81;font-size:12px}
 #listen-player summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
 `;document.head.append(st);
 const $=s=>node.querySelector(s), audio=$('#neural-audio'), lang=$('#neural-language'), voice=$('.neural-voice'), play=$('.neural-play'), stop=$('.neural-stop'), chapters=$('.neural-chapter'), rate=$('.neural-rate'),progress=$('.neural-progress'),time=$('.neural-time'),status=$('.neural-status'),pending=$('.neural-pending');
 const names={ru:'Русский',en:'English',es:'Español',de:'Deutsch'};
 const reading=document.createElement('section');reading.id='reading-mode';reading.innerHTML='<label for="reading-language">Язык текста </label><select id="reading-language"><option value="ru">Русский · оригинал</option></select><p class="reading-status" aria-live="polite">Оригинальный русский текст.</p>';
 const translated=document.createElement('article');translated.id='translated-script';translated.hidden=true;article.before(reading);article.after(translated);
 const readingLang=reading.querySelector('select'),readingStatus=reading.querySelector('p');let textEntries={},textEpoch=0;
 const legacyRead=document.querySelector('.actions a[href="#script"]');if(legacyRead)legacyRead.href='#reading-mode';
 const readStyle=document.createElement('style');readStyle.textContent=`#reading-mode{max-width:766px;margin:0 auto 24px;padding:13px 15px;border-bottom:1px solid #554535;color:#d5c6af;font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;scroll-margin-top:16px}#reading-mode select{background:#111014;color:#e9dfce;border:1px solid #786444;padding:6px 12px;min-height:44px;font:600 13px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;border-radius:3px}#reading-mode select:focus-visible{outline:2px solid #e8c996;outline-offset:3px}#reading-mode p{margin:8px 0 0;color:#aeb6c1}#translated-script p{white-space:pre-wrap}#translated-script[hidden],#script[hidden]{display:none!important}`;document.head.append(readStyle);
 async function showReading(language){
 const token=++textEpoch;if(language==='ru'){article.hidden=false;translated.hidden=true;readingStatus.textContent='Оригинальный русский текст.';return}
 const rec=textEntries[language];if(!rec)return;readingStatus.textContent='Загружаю полный перевод…';
 try{const res=await fetch(new URL(rec.path,base));if(!res.ok)throw Error('HTTP '+res.status);const bytes=new Uint8Array(await res.arrayBuffer());if(bytes.length!==rec.bytes)throw Error('Размер перевода отличается');
 if(window.crypto?.subtle&&rec.sha256){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==rec.sha256)throw Error('Контрольная сумма отличается')}
 if(token!==textEpoch)return;translated.replaceChildren();let text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);text.trim().split(/\n\s*\n/u).forEach(block=>{const p=document.createElement('p');p.textContent=block;translated.append(p)});
 translated.lang=language;article.hidden=true;translated.hidden=false;readingStatus.textContent='Полный нейросетевой перевод · '+names[language]+'. Оригинал и PDF сохранены.';
 }catch(e){if(token===textEpoch){readingLang.value='ru';article.hidden=false;translated.hidden=true;readingStatus.textContent='Перевод не загрузился. Оригинальный текст сохранён.'}}}
 readingLang.onchange=()=>showReading(readingLang.value);
 let manifest,index=0,epoch=0,desired=false,ready=false,ctrl=null,cache=new Map(),preparing=new Map(),source=null;
 const fmt=n=>{n=Math.max(0,Math.floor(n||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
 function clearCache(){for(const url of cache.values())URL.revokeObjectURL(url);cache.clear();preparing.clear();source=null}
 function reset(){desired=false;ready=false;audio.pause();audio.removeAttribute('src');audio.load();clearCache();play.disabled=true;play.textContent='Загрузка…';stop.disabled=true;chapters.disabled=true;progress.value=0;time.textContent='0:00'}
 function update(){if(!manifest)return;const segment=manifest.segments[index],elapsed=Math.min(manifest.duration,segment.start+(audio.currentTime||0));progress.value=elapsed;time.textContent=fmt(elapsed)+' / '+fmt(manifest.duration)+' · глава '+(index+1)+' из '+manifest.segments.length}
 async function fetchPart(i,token){if(cache.has(i))return cache.get(i);if(preparing.has(i))return preparing.get(i);const item=manifest.segments[i];if(!item)return null;
 const p=(async()=>{const res=await fetch(new URL(item.path,base),{signal:ctrl.signal});if(!res.ok)throw Error('HTTP '+res.status);const encoded=(await res.text()).trim();const raw=atob(encoded),bytes=new Uint8Array(raw.length);for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n);if(bytes.length!==item.bytes)throw Error('Размер аудио не совпал');
 if(window.crypto?.subtle&&item.sha256){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==item.sha256)throw Error('Контрольная сумма аудио не совпала')}
 if(token!==epoch)throw Error('Отменено');const url=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));cache.set(i,url);return url})().finally(()=>preparing.delete(i));preparing.set(i,p);return p}
 function prefetch(token){if(index+1<manifest.segments.length)fetchPart(index+1,token).catch(()=>{})}
 async function load(i,autoplay,t=0){const token=epoch;index=i;chapters.value=String(i);ready=false;play.disabled=true;play.textContent='Загрузка…';status.textContent='Загружаю главу '+(i+1)+'…';
 try{const url=await fetchPart(i,token);if(token!==epoch)return;source=url;audio.src=url;audio.playbackRate=Number(rate.value);if(t){audio.addEventListener('loadedmetadata',()=>{audio.currentTime=t},{once:true})}ready=true;play.disabled=false;play.textContent='▶ Слушать';stop.disabled=false;chapters.disabled=false;status.textContent='Глава '+(i+1)+' готова';update();prefetch(token);
 // Free segments well behind current playback; keep current/next and previous for rewind.
 for(const [k,v] of cache)if(k<i-1||k>i+1){URL.revokeObjectURL(v);cache.delete(k)}
 if(autoplay){desired=true;try{await audio.play()}catch(e){if(token===epoch){desired=false;status.textContent='Нажми «Слушать», чтобы продолжить со следующей главы.'}}}
 }catch(e){if(token===epoch){desired=false;ready=false;play.textContent='Повторить';play.disabled=false;status.textContent='Не удалось загрузить главу '+(i+1)+'. Нажми «Повторить» или открой резервный голос.'}}}
 async function choose(language){epoch++;const token=epoch;ctrl?.abort();ctrl=new AbortController();reset();status.textContent='Проверяю аудиоверсию…';
 try{const res=await fetch(new URL('episode-'+episode+'-'+language+'.json',base),{signal:ctrl.signal,cache:'no-cache'});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();const expected=document.querySelector('#pdfData')?.dataset.sha256;
 if(!data.verified||data.episode!==episode||data.language!==language||!data.segments?.length||data.source_sha256!==expected)throw Error('Несовпадение редакции');
 if(token!==epoch)return;manifest=data;voice.textContent=data.voice;progress.max=data.duration;chapters.innerHTML=data.segments.map((x,i)=>'<option value="'+i+'">'+(i+1)+' · '+fmt(x.start)+'</option>').join('');await load(0,false)
 }catch(e){if(token===epoch){manifest=null;status.textContent='Эта аудиоверсия пока недоступна. Полный текст, PDF и резервное озвучивание сохранены.';play.disabled=true;play.textContent='Нет записи'}}}
 async function init(){let available=['ru'];try{const r=await fetch(new URL('episode-'+episode+'-languages.json',base),{cache:'no-cache'});if(r.ok){let d=await r.json();if(d.episode===episode&&Array.isArray(d.available)){available=d.available.filter(x=>Object.prototype.hasOwnProperty.call(names,x));const expected=document.querySelector('#pdfData')?.dataset.sha256;if(d.source_sha256===expected&&d.texts)textEntries=d.texts}}}catch{}
 readingLang.innerHTML='<option value="ru">Русский · оригинал</option>'+['en','es','de'].map(id=>'<option value="'+id+'" '+(textEntries[id]?'':'disabled')+'>'+names[id]+(textEntries[id]?' · перевод':' · готовится')+'</option>').join('');\n lang.innerHTML=Object.entries(names).map(([id,label])=>'<option value="'+id+'" '+(available.includes(id)?'':'disabled')+'>'+label+(available.includes(id)?'':' · готовится')+'</option>').join('');
 const missing=Object.entries(names).filter(([id])=>!available.includes(id)).map(([,label])=>label);pending.textContent=missing.length?'В подготовке: '+missing.join(', ')+'.':'';const start=available.includes('ru')?'ru':available[0];lang.value=start||'ru';if(start)await choose(start)}
 lang.onchange=()=>{choose(lang.value);if(lang.value==='ru'||textEntries[lang.value]){readingLang.value=lang.value;showReading(lang.value)}};
 play.onclick=()=>{if(!ready){if(manifest)load(index,false);return}if(audio.ended&&index===manifest.segments.length-1){load(0,true);return}if(audio.paused){window.speechSynthesis?.cancel();desired=true;audio.play().catch(()=>{desired=false;status.textContent='Не удалось запустить звук. Нажми встроенную кнопку ▶.'})}else{desired=false;audio.pause()}};
 stop.onclick=()=>{desired=false;audio.pause();if(index===0&&ready){audio.currentTime=0;update();status.textContent='Остановлено'}else load(0,false)};
 chapters.onchange=()=>{const was=desired||!audio.paused;audio.pause();load(Number(chapters.value),was)};
 rate.onchange=()=>audio.playbackRate=Number(rate.value);
 audio.onplay=()=>{desired=true;window.speechSynthesis?.cancel();play.textContent='Ⅱ Пауза';status.textContent='Воспроизведение';update()};
 audio.onpause=()=>{if(!audio.ended){desired=false;play.textContent='▶ Слушать';status.textContent='Пауза'}};
 audio.ontimeupdate=update;audio.onloadedmetadata=update;
 audio.onended=()=>{const was=desired;desired=false;if(index+1<manifest.segments.length){load(index+1,was)}else{progress.value=manifest.duration;time.textContent=fmt(manifest.duration)+' / '+fmt(manifest.duration)+' · выпуск завершён';status.textContent='Полная серия прослушана';play.textContent='▶ Слушать';ready=true}};
 audio.onerror=()=>{if(audio.src&&ready){status.textContent='Звук не воспроизводится в этом браузере. Попробуй другую главу или резервный голос.'}};
 fallback.addEventListener('toggle',()=>{if(fallback.open){desired=false;audio.pause()}});
 window.addEventListener('pagehide',()=>{desired=false;audio.pause();ctrl?.abort();clearCache()});
 init();
})();