(()=>{
 const host=document.querySelector('#listen-player');const article=document.querySelector('article');if(!host||!article)return;
 const m=location.pathname.match(/episode-(76|77|78|79)\.html$/);if(!m)return;const episode=Number(m[1]);
 const script=document.currentScript;const base=new URL('../audio/',script.src);
 const nativeControls=host.querySelector('.listen-controls'),nativeStatus=host.querySelector('.listen-status');
 const oldIntro=host.querySelector('p');if(oldIntro)oldIntro.textContent='Полная аудиоверсия авторского сценария. Нейросетевые голоса, без сокращения текста.';
 const fallback=document.createElement('details');fallback.className='neural-fallback';fallback.innerHTML='<summary>Системный голос устройства (русский, резервный)</summary>';
 if(nativeControls)fallback.append(nativeControls);if(nativeStatus)fallback.append(nativeStatus);host.append(fallback);
 const node=document.createElement('div');node.className='neural-player';
 node.innerHTML='<div class="neural-top"><label for="neural-language">Язык</label><select id="neural-language"><option value="ru">Русский</option></select><label class="neural-voice-choice" hidden>Голос <select class="neural-voice-select" aria-label="Голос"></select></label><span class="neural-voice" aria-live="polite"></span><span class="neural-credit"></span></div><audio id="neural-audio" controls preload="auto" aria-label="Полная нейросетевая озвучка"></audio><div class="neural-actions"><button type="button" class="neural-play" disabled>Загрузка…</button><button type="button" class="neural-stop" disabled>Стоп</button><label>Глава <select class="neural-chapter" aria-label="Глава" disabled></select></label><label>Скорость <select class="neural-rate"><option value=".85">0,85×</option><option value="1" selected>1×</option><option value="1.15">1,15×</option><option value="1.3">1,3×</option></select></label></div><progress class="neural-progress" value="0" max="1" aria-label="Весь выпуск"></progress><p class="neural-time">0:00</p><p class="neural-status" role="status" aria-live="polite">Проверяю аудиоверсию…</p><p class="neural-pending" aria-live="polite"></p>';
 host.insertBefore(node,fallback);
 const st=document.createElement('style');st.textContent=`
 #listen-player .neural-player{display:grid;gap:12px;margin:12px 0 16px}
 #listen-player .neural-top,#listen-player .neural-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
 #listen-player .neural-voice-choice[hidden]{display:none!important}
 #listen-player .neural-top label,#listen-player .neural-actions label{font-size:13px;color:#d5c6af}
 #listen-player .neural-voice{font-size:12px;color:#d5b678}#listen-player .neural-credit{font-size:11px;color:#aeb6c1}#listen-player .neural-credit a{color:#d5b678;text-decoration:underline}
 #listen-player audio{display:block;width:100%;height:46px;color-scheme:dark;accent-color:#c5a46d}
 #listen-player .neural-player button:first-child{background:#c5a46d;color:#080808}
 #listen-player .neural-player button:focus-visible,#listen-player .neural-player select:focus-visible,#listen-player summary:focus-visible{outline:2px solid #e8c996;outline-offset:3px}
 #listen-player .neural-progress{width:100%;height:5px;accent-color:#c5a46d;background:#211e18;border:0}
 #listen-player .neural-time,#listen-player .neural-status,#listen-player .neural-pending{margin:0;color:#c1b6a4;font-size:12px}
 #listen-player .neural-fallback{border-top:1px solid #403a30;padding-top:12px;color:#b29e81;font-size:12px}
 #listen-player summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
 `;document.head.append(st);
 const $=s=>node.querySelector(s), audio=$('#neural-audio'), lang=$('#neural-language'), voice=$('.neural-voice'), play=$('.neural-play'), stop=$('.neural-stop'), chapters=$('.neural-chapter'), rate=$('.neural-rate'),progress=$('.neural-progress'),time=$('.neural-time'),status=$('.neural-status'),pending=$('.neural-pending');
 const names={ru:'Русский',en:'English',es:'Español',de:'Deutsch'};let voiceOptions={},preferredVoices={};const voiceChoice=node.querySelector('.neural-voice-choice'),voiceSelect=node.querySelector('.neural-voice-select'),credit=node.querySelector('.neural-credit');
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
 try{const url=await fetchPart(i,token);if(token!==epoch)return;source=url;audio.src=url;audio.playbackRate=Number(rate.value);if(t){audio.addEventListener('loadedmetadata',()=>{audio.currentTime=t},{once:true})}ready=true;play.disabled=false;play.textContent='▶ Воспроизвести';stop.disabled=false;chapters.disabled=false;status.textContent='Глава '+(i+1)+' готова';update();prefetch(token);
 // Free segments well behind current playback; keep current/next and previous for rewind.
 for(const [k,v] of cache)if(k<i-1||k>i+1){URL.revokeObjectURL(v);cache.delete(k)}
 if(autoplay){desired=true;try{await audio.play()}catch(e){if(token===epoch){desired=false;status.textContent='Нажми «Воспроизвести», чтобы продолжить со следующей главы.'}}}
 }catch(e){if(token===epoch){desired=false;ready=false;play.textContent='Повторить';play.disabled=false;status.textContent='Не удалось загрузить главу '+(i+1)+'. Нажми «Повторить» или открой резервный голос.'}}}
 async function choose(language,requestedVoice){const choices=Array.isArray(voiceOptions[language])?voiceOptions[language].filter(x=>x&&x.id&&x.label&&x.manifest):[];const selected=choices.find(x=>x.id===requestedVoice)||choices.find(x=>x.id===preferredVoices[language])||choices[0];voiceChoice.hidden=choices.length<2;voiceSelect.replaceChildren(...choices.map(x=>{const o=document.createElement('option');o.value=x.id;o.textContent=x.label;return o}));if(selected)voiceSelect.value=selected.id;epoch++;const token=epoch;ctrl?.abort();ctrl=new AbortController();reset();credit.replaceChildren();status.textContent='Проверяю аудиоверсию…';
 try{const res=await fetch(new URL(selected?.manifest||'episode-'+episode+'-'+language+'.json',base),{signal:ctrl.signal,cache:'no-cache'});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();const expected=document.querySelector('#pdfData')?.dataset.sha256;
 if(!data.verified||data.episode!==episode||data.language!==language||!data.segments?.length||data.source_sha256!==expected)throw Error('Несовпадение редакции');
 if(token!==epoch)return;manifest=data;voice.textContent=selected?selected.label+' · нейросетевой голос':data.voice;const att=data.dataset_attribution;if(att){const a=document.createElement('a'),b=document.createElement('a');a.textContent=att.name||'Модель';a.href=att.url||att.model_card||'#';a.target='_blank';a.rel='noopener noreferrer';b.textContent=att.license||'Лицензия';b.href=att.license_url||'#';b.target='_blank';b.rel='noopener noreferrer';credit.append(a,document.createTextNode(' · '),b)}progress.max=data.duration;chapters.innerHTML=data.segments.map((x,i)=>'<option value="'+i+'">'+(i+1)+' · '+fmt(x.start)+'</option>').join('');await load(0,false)
 }catch(e){if(token===epoch){manifest=null;status.textContent='Эта аудиоверсия пока недоступна. Полный текст, PDF и резервное озвучивание сохранены.';play.disabled=true;play.textContent='Нет записи'}}}
 async function init(){let available=['ru'];try{const r=await fetch(new URL('episode-'+episode+'-languages.json',base),{cache:'no-cache'});if(r.ok){let d=await r.json();if(d.episode===episode&&Array.isArray(d.available)){available=d.available.filter(x=>Object.prototype.hasOwnProperty.call(names,x));const expected=document.querySelector('#pdfData')?.dataset.sha256;if(d.source_sha256===expected){if(d.texts)textEntries=d.texts;if(d.voices)voiceOptions=d.voices;if(d.preferredVoices)preferredVoices=d.preferredVoices}}}}catch{}
 readingLang.innerHTML='<option value="ru">Русский · оригинал</option>'+['en','es','de'].map(id=>'<option value="'+id+'" '+(textEntries[id]?'':'disabled')+'>'+names[id]+(textEntries[id]?' · перевод':' · готовится')+'</option>').join('');
 lang.innerHTML=Object.entries(names).map(([id,label])=>'<option value="'+id+'" '+(available.includes(id)?'':'disabled')+'>'+label+(available.includes(id)?'':' · готовится')+'</option>').join('');
 const missing=Object.entries(names).filter(([id])=>!available.includes(id)).map(([,label])=>label);pending.textContent=missing.length?'В подготовке: '+missing.join(', ')+'.':'';const start=available.includes('ru')?'ru':available[0];lang.value=start||'ru';if(start)await choose(start)}
 voiceSelect.onchange=()=>choose(lang.value,voiceSelect.value);
 lang.onchange=()=>{choose(lang.value);if(lang.value==='ru'||textEntries[lang.value]){readingLang.value=lang.value;showReading(lang.value)}};
 play.onclick=()=>{if(!ready){if(manifest)load(index,false);return}if(audio.ended&&index===manifest.segments.length-1){load(0,true);return}if(audio.paused){window.speechSynthesis?.cancel();desired=true;audio.play().catch(()=>{desired=false;status.textContent='Не удалось запустить звук. Нажми встроенную кнопку ▶.'})}else{desired=false;audio.pause()}};
 stop.onclick=()=>{desired=false;audio.pause();if(index===0&&ready){audio.currentTime=0;update();status.textContent='Остановлено'}else load(0,false)};
 chapters.onchange=()=>{const was=desired||!audio.paused;audio.pause();load(Number(chapters.value),was)};
 rate.onchange=()=>audio.playbackRate=Number(rate.value);
 audio.onplay=()=>{desired=true;window.speechSynthesis?.cancel();play.textContent='Ⅱ Пауза';status.textContent='Воспроизведение';update()};
 audio.onpause=()=>{if(!audio.ended){desired=false;play.textContent='▶ Воспроизвести';status.textContent='Пауза'}};
 audio.ontimeupdate=update;audio.onloadedmetadata=update;
 audio.onended=()=>{const was=desired;desired=false;if(index+1<manifest.segments.length){load(index+1,was)}else{progress.value=manifest.duration;time.textContent=fmt(manifest.duration)+' / '+fmt(manifest.duration)+' · выпуск завершён';status.textContent='Полная серия прослушана';play.textContent='▶ Воспроизвести';ready=true}};
 audio.onerror=()=>{if(audio.src&&ready){status.textContent='Звук не воспроизводится в этом браузере. Попробуй другую главу или резервный голос.'}};
 fallback.addEventListener('toggle',()=>{if(fallback.open){desired=false;audio.pause()}});
 window.addEventListener('pagehide',()=>{desired=false;audio.pause();ctrl?.abort();clearCache()});
 init();
})();


// P03 compact listening choice · full neural audio + user-confirmed text-only AI share
(()=>{
const host=document.querySelector('#listen-player'),data=document.querySelector('#pdfData'),node=host?.querySelector('.neural-player');
const episode=location.pathname.match(/episode-(76|77|78|79)\.html$/)?.[1];
if(!host||!data||!node||!episode)return;
const script=document.currentScript,base=new URL('../audio/',script.src),title=document.querySelector('h1')?.textContent?.trim()||'Небесная коррупция';
const preferenceKey='p03-listen-choice-v1';let choiceMemory=null;
try{const saved=JSON.parse(localStorage.getItem(preferenceKey)||'null');if(saved&&['local','ai'].includes(saved.mode)&&['ru','en','es','de'].includes(saved.language)&&['alexey','maria','anna','color'].includes(saved.angel))choiceMemory={mode:saved.mode,language:saved.language,angel:saved.angel}}catch{}
function saveChoice(mode){const language=mode==='ai'?aiLang.value:node.querySelector('#neural-language').value;choiceMemory={mode,language,angel:aiRole.value};try{localStorage.setItem(preferenceKey,JSON.stringify(choiceMemory))}catch{}}
const hero=document.querySelector('.actions'),heroListen=hero?.querySelector('a[href="#listen-player"]');
const audio=node.querySelector('audio'),play=node.querySelector('.neural-play'),actions=node.querySelector('.neural-actions'),stop=node.querySelector('.neural-stop'),chapter=node.querySelector('.neural-chapter'),rate=node.querySelector('.neural-rate'),fallback=host.querySelector('.neural-fallback'),mainStatus=node.querySelector('.neural-status');
const oldIntro=host.querySelector(':scope > p');if(oldIntro){oldIntro.className='compact-intro';oldIntro.textContent='Полная серия · без сокращений'}
host.classList.add('compact-listen');
if(heroListen){heroListen.textContent='Слушать';heroListen.classList.add('primary','compact-listen-trigger');heroListen.setAttribute('role','button');heroListen.setAttribute('aria-controls','listen-player');heroListen.setAttribute('aria-expanded','false');const oldPrimary=hero.querySelector('a.primary:not(.compact-listen-trigger)');oldPrimary?.classList.remove('primary')}
const openPDF=document.querySelector('#openPdf'),reading=document.querySelector('#reading-mode');
if(openPDF&&reading){openPDF.classList.add('compact-pdf-open');openPDF.textContent='Оригинал PDF ↗';reading.append(openPDF)}
const head=document.createElement('div');head.className='compact-listen-head';
const heading=host.querySelector('h2');if(heading){heading.tabIndex=-1;heading.textContent='Слушать серию';head.append(heading)}
const close=document.createElement('button');close.type='button';close.className='compact-close';close.textContent='Свернуть';close.setAttribute('aria-label','Свернуть озвучивание');head.append(close);host.prepend(head);
const tabs=document.createElement('div');tabs.className='compact-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Как слушать');
tabs.innerHTML='<button type="button" id="compact-tab-local" role="tab" aria-selected="true" aria-controls="compact-pane-local">Здесь</button><button type="button" id="compact-tab-ai" role="tab" aria-selected="false" aria-controls="compact-pane-ai" tabindex="-1">Читает ИИ</button>';
if(oldIntro){head.after(oldIntro);oldIntro.after(tabs)}else head.after(tabs);
const local=document.createElement('div');local.id='compact-pane-local';local.setAttribute('role','tabpanel');local.setAttribute('aria-labelledby','compact-tab-local');tabs.after(local);local.append(node);
const controls=document.createElement('details');controls.className='compact-advanced';controls.innerHTML='<summary>Главы и скорость</summary><div class="compact-advanced-row"></div>';
const row=controls.querySelector('div');if(chapter?.parentElement)row.append(chapter.parentElement);if(rate?.parentElement)row.append(rate.parentElement);if(stop)row.append(stop);if(fallback)controls.append(fallback);
actions?.classList.add('compact-play-row');node.append(controls);node.querySelector('.neural-top')?.after(actions);
const ai=document.createElement('div');ai.id='compact-pane-ai';ai.className='compact-ai';ai.setAttribute('role','tabpanel');ai.setAttribute('aria-labelledby','compact-tab-ai');ai.hidden=true;local.after(ai);
ai.innerHTML='<div class="compact-ai-select"><label>Ангел <select aria-label="Ангел для озвучивания" class="ai-role"><option value="alexey">Алексей · Архитектор</option><option value="maria">Мария · Креатив</option><option value="anna">Анна · Юридический отдел</option><option value="color">Цветной Ангел · Аудиоспектакль</option></select></label><label>Язык <select aria-label="Язык озвучивания ИИ" class="ai-language"><option value="ru">Русский</option><option value="en">English</option><option value="es">Español</option><option value="de">Deutsch</option></select></label></div><p class="ai-note">При нажатии подготовленный полный текст открывает системное меню. Приложение выбираешь ты; оно может изменить запрос.</p><div class="compact-ai-primary"><button type="button" class="ai-dispatch" disabled>Подготовка…</button></div><div class="compact-ai-fallback"><a class="ai-download" aria-disabled="true" download>Скачать полный TXT</a><button type="button" class="ai-copy" disabled>Скопировать полный текст</button></div><p class="ai-status" role="status" aria-live="polite"></p><textarea class="ai-manual" hidden readonly aria-label="Полный текст с заданием для ручного копирования"></textarea>';
const aiRole=ai.querySelector('.ai-role'),aiLang=ai.querySelector('.ai-language'),dispatch=ai.querySelector('.ai-dispatch'),download=ai.querySelector('.ai-download'),copy=ai.querySelector('.ai-copy'),aiStatus=ai.querySelector('.ai-status'),manual=ai.querySelector('.ai-manual');
const tabLocal=tabs.querySelector('#compact-tab-local'),tabAi=tabs.querySelector('#compact-tab-ai');
function currentMode(mode,remember=false){const isAi=mode==='ai';tabLocal.setAttribute('aria-selected',String(!isAi));tabAi.setAttribute('aria-selected',String(isAi));tabLocal.tabIndex=isAi?-1:0;tabAi.tabIndex=isAi?0:-1;local.hidden=isAi;ai.hidden=!isAi;if(isAi){audio?.pause();prepare()}else{manual.hidden=true}if(remember)saveChoice(mode)}
tabLocal.onclick=()=>currentMode('local',true);tabAi.onclick=()=>currentMode('ai',true);
tabs.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const toAi=e.key==='End'||((e.key==='ArrowRight'||e.key==='ArrowLeft')&&tabLocal.getAttribute('aria-selected')==='true');currentMode(toAi?'ai':'local',true);(toAi?tabAi:tabLocal).focus()}});
function showPanel(scroll){host.hidden=false;heroListen?.setAttribute('aria-expanded','true');if(scroll){if(location.hash!=='#listen-player')history.replaceState(null,'','#listen-player');host.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});heading?.focus({preventScroll:true})}}
function hidePanel(){audio?.pause();host.hidden=true;heroListen?.setAttribute('aria-expanded','false');if(location.hash==='#listen-player')history.replaceState(null,'',location.pathname+location.search);heroListen?.focus({preventScroll:true})}
function activateMain(){if(choiceMemory?.mode==='ai'){if(payload&&supportsShareText(payload)){dispatchPayload();showPanel(true);return}currentMode('ai',false);showPanel(true);return}if(choiceMemory?.mode==='local'){currentMode('local',false);if(audio?.paused&&!play.disabled)play.click()}showPanel(true)}
if(heroListen){heroListen.onclick=e=>{e.preventDefault();activateMain()};heroListen.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();activateMain()}})}
close.onclick=hidePanel;
window.addEventListener('hashchange',()=>{if(location.hash==='#listen-player')showPanel(false)});
if(location.hash==='#listen-player'||!heroListen)showPanel(false);else host.hidden=true;
audio?.addEventListener('play',()=>{host.classList.add('has-played');saveChoice('local')});
node.querySelector('#neural-language')?.addEventListener('change',()=>host.classList.remove('has-played'));
node.querySelector('.neural-voice-select')?.addEventListener('change',()=>host.classList.remove('has-played'));
new MutationObserver(()=>{host.classList.toggle('needs-retry',/(не удалось|пока недоступна|не воспроизводится|нажми)/i.test(mainStatus?.textContent||''))}).observe(mainStatus,{childList:true,subtree:true,characterData:true});
const contexts={
ru:'Сатирически-философский сериал «Небесная коррупция». Вселенная и Центр исполнения желаний: https://thehyperreality.com/ . Страница выпуска: ',
en:'The satirical-philosophical series “Heavenly Corruption”. Universe and Centre for the Fulfilment of Wishes: https://thehyperreality.com/ . Episode: ',
es:'La serie satírico-filosófica «Corrupción celestial». Universo y Centro de Cumplimiento de Deseos: https://thehyperreality.com/ . Episodio: ',
de:'Die satirisch-philosophische Serie „Himmlische Korruption“. Universum und Zentrum der Wunscherfüllung: https://thehyperreality.com/ . Folge: '
};
const directives={
ru:'ПРОЧИТАЙ ПОЛНОСТЬЮ этот авторский текст на русском языке, от первой до последней строки. Озвучь естественно, выразительно, как аудиоспектакль; различай диалоги персонажей, настроение и паузы. Не пересказывай, не сокращай, не заменяй текст обзором или одним абзацем, не добавляй ничего. Если длина ограничена, продолжай последовательно с места остановки до конца серии.',
en:'READ ALOUD THE COMPLETE authorial text below in English from the first line to the last. Narrate naturally and expressively, as an audio drama; distinguish dialogue, emotion and pauses. Do not summarize, shorten, omit, substitute a one-paragraph overview, or add content. If length is limited, continue in successive parts from where you stopped until the episode ends.',
es:'LEE EN VOZ ALTA EL TEXTO COMPLETO del autor en español, desde la primera hasta la última línea. Narra de forma natural y expresiva, como un audiodrama, distinguiendo diálogos, emociones y pausas. No resumas, acortes, omitas, sustituyas por un solo párrafo ni añadas contenido. Si existe un límite de longitud, continúa en partes desde donde te detuviste hasta el final del episodio.',
de:'LIES DEN VOLLSTÄNDIGEN Autorentext unten auf Deutsch von der ersten bis zur letzten Zeile laut vor. Erzähle natürlich und ausdrucksstark wie ein Hörspiel, mit unterscheidbaren Dialogen, Emotionen und Pausen. Fasse nichts zusammen, kürze nichts, lasse nichts aus, ersetze nichts durch einen Absatz und füge nichts hinzu. Wenn die Ausgabelänge begrenzt ist, setze die Lesung an der letzten Stelle bis zum Ende der Folge fort.'
};
const roles={
ru:{alexey:'Художественная подача Ангела Алексея, Архитектора Центра: спокойно, глубоко, точно, с живыми диалогами.',maria:'Художественная подача Ангела Марии, главы Креативного отдела: выразительно, с тонкой иронией, блеском и различимыми репликами.',anna:'Художественная подача Ангела Анны, главы Юридического отдела: кристально ясно, точно, с драматургией каждой сцены.',color:'Художественная подача Цветного Ангела: многоголосый аудиоспектакль, ярко различай рассказчика и характеры всех персонажей.'},
en:{alexey:'Perform in the fictional style of Angel Alexey, Architect of the Centre: calm, deep and precise, with vivid dialogue.',maria:'Perform in the fictional style of Angel Maria, Head of Creative: expressive, subtly ironic, sparkling, with distinct characters.',anna:'Perform in the fictional style of Angel Anna, Head of Legal: crystal-clear and precise, with the drama of each scene.',color:'Perform in the fictional style of the Colourful Angel: an expressive multi-voice audio drama with distinct narration and characters.'},
es:{alexey:'Interpreta con el estilo ficticio del Ángel Alexéi, Arquitecto del Centro: calma, profundidad y precisión, con diálogos vivos.',maria:'Interpreta con el estilo ficticio del Ángel María, jefa del Departamento Creativo: expresión, ironía sutil, brillo y personajes diferenciados.',anna:'Interpreta con el estilo ficticio del Ángel Anna, jefa del Departamento Jurídico: claridad cristalina, precisión y dramatismo en cada escena.',color:'Interpreta con el estilo ficticio del Ángel Multicolor: un audiodrama expresivo a varias voces con narrador y personajes diferenciados.'},
de:{alexey:'Lies im fiktiven Stil des Engels Alexej, Architekt des Zentrums: ruhig, tiefgründig und präzise, mit lebendigen Dialogen.',maria:'Lies im fiktiven Stil des Engels Maria, Leiterin der Kreativabteilung: ausdrucksstark, mit feiner Ironie, Glanz und unterscheidbaren Figuren.',anna:'Lies im fiktiven Stil des Engels Anna, Leiterin der Rechtsabteilung: kristallklar, präzise und mit der Dramaturgie jeder Szene.',color:'Lies im fiktiven Stil des Farbigen Engels: ein ausdrucksstarkes vielstimmiges Hörspiel mit unterscheidbarem Erzähler und Figuren.'}
};
const epURL='https://thehyperreality.com/p03/series/episode-'+episode+'.html';
function buildInstruction(code,angel){return [directives[code],contexts[code]+epURL,roles[code][angel]].join('\n\n')}
let payload=null,payloadKey='',txtUrl=null,indexManifest=null,generation=0;const textCache=new Map();
async function getBody(code){if(textCache.has(code))return textCache.get(code);let body='';
 if(code==='ru'){const original=document.querySelector('#script');body=[...original.querySelectorAll('h1,h2,h3,h4,h5,h6,p')].map(e=>e.textContent.trim()).filter(Boolean).join('\n\n')}
 else {if(!indexManifest){const r=await fetch(new URL('episode-'+episode+'-languages.json',base),{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);indexManifest=await r.json()}if(indexManifest.episode!==Number(episode)||indexManifest.source_sha256!==data.dataset.sha256)throw Error('Редакция не совпадает');
 const rec=indexManifest.texts?.[code];if(!rec)throw Error('Полный перевод пока недоступен');const r=await fetch(new URL(rec.path,base));if(!r.ok)throw Error('HTTP '+r.status);const bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length!==rec.bytes)throw Error('Размер перевода отличается');
 if(window.crypto?.subtle&&rec.sha256){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==rec.sha256)throw Error('Контрольная сумма перевода отличается')}body=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
 if(body.trim().length<1000)throw Error('Полный текст не найден');textCache.set(code,body);return body}
function clearPayload(){payload=null;payloadKey='';dispatch.disabled=true;copy.disabled=true;dispatch.textContent='Подготовка…';download.removeAttribute('href');download.removeAttribute('download');download.setAttribute('aria-disabled','true');manual.hidden=true;if(txtUrl){URL.revokeObjectURL(txtUrl);txtUrl=null}}
function supportsShareText(value){try{return typeof navigator.share==='function'&&(typeof navigator.canShare!=='function'||navigator.canShare({text:value}))}catch{return false}}
async function prepare(){const code=aiLang.value,angel=aiRole.value,key=code+'|'+angel;if(payload&&payloadKey===key)return;const token=++generation;clearPayload();aiStatus.textContent='Готовлю полный текст…';
 try{const body=await getBody(code);if(token!==generation)return;const instruction=buildInstruction(code,angel);const full=instruction+'\n\n══════════\n\n'+body;payload=full;payloadKey=key;
 const filename='episode-'+episode+'-read-aloud-'+code+'-'+angel+'.txt';const file=new File([full],filename,{type:'text/plain'});txtUrl=URL.createObjectURL(file);download.href=txtUrl;download.download=filename;download.removeAttribute('aria-disabled');const can=supportsShareText(full);dispatch.disabled=false;copy.disabled=false;dispatch.textContent=can?'Попросить Ангела прочитать':'Скопировать полный текст';copy.hidden=!can;aiStatus.textContent=can?'Полный пакет готов. Выбери приложение в системном меню.':'Полный пакет готов. Скопируй или скачай его.';
 }catch(e){if(token===generation){dispatch.textContent='Текст недоступен';aiStatus.textContent='Не удалось подготовить полный текст: '+e.message+'. Попробуй другой язык.'}}
}
function copyPayload(){if(!payload)return;saveChoice('ai');const exact=payload;const manualCopy=()=>{manual.value=exact;manual.hidden=false;manual.focus();manual.select();aiStatus.textContent='Полный текст выделен для ручного копирования.'};try{if(!navigator.clipboard?.writeText){manualCopy();return}navigator.clipboard.writeText(exact).then(()=>{aiStatus.textContent='Полный текст с заданием скопирован. Вставь его в выбранное приложение.'}).catch(manualCopy)}catch(e){manualCopy()}}
function dispatchPayload(){if(!payload)return;saveChoice('ai');const exact=payload;if(!supportsShareText(exact)){copyPayload();return}
 try{navigator.share({title:title+' · серия '+episode,text:exact}).then(()=>{aiStatus.textContent='Меню закрыто. Запусти чтение в выбранном приложении; оно может изменить запрос.'}).catch(e=>{aiStatus.textContent=e.name==='AbortError'?'Передача отменена. Ничего не подтверждено.':'Меню не открылось. Используй копирование или TXT.'})}catch(e){aiStatus.textContent='Меню не открылось. Используй копирование или TXT.'}};
dispatch.onclick=dispatchPayload;copy.onclick=copyPayload;aiRole.onchange=()=>{saveChoice('ai');prepare()};aiLang.onchange=()=>{saveChoice('ai');prepare()};
const localLang=node.querySelector('#neural-language');localLang?.addEventListener('change',e=>{if(directives[localLang.value]){if(e.isTrusted&&!local.hidden)saveChoice('local');aiLang.value=localLang.value;if(!ai.hidden)prepare();else{generation++;clearPayload()}}});
if(choiceMemory){aiRole.value=choiceMemory.angel;aiLang.value=choiceMemory.language;if(choiceMemory.mode==='ai'){currentMode('ai',false)}else if(choiceMemory.language!=='ru'&&localLang){const wanted=choiceMemory.language;const restore=()=>{const option=[...localLang.options].find(x=>x.value===wanted&&!x.disabled);if(!option)return false;if(localLang.value!==wanted){localLang.value=wanted;localLang.dispatchEvent(new Event('change',{bubbles:true}))}return true};if(!restore()){const observer=new MutationObserver(()=>{if(restore())observer.disconnect()});observer.observe(localLang,{childList:true,subtree:true});window.addEventListener('pagehide',()=>observer.disconnect(),{once:true})}}}
window.addEventListener('pagehide',()=>{if(txtUrl)URL.revokeObjectURL(txtUrl)});
const css=document.createElement('style');css.textContent=`
#listen-player.compact-listen[hidden],#listen-player [hidden]{display:none!important}
.actions .compact-listen-trigger{min-height:44px;background:var(--gold,#c5a46d);color:#090909;border-color:var(--gold,#c5a46d);font-weight:700;letter-spacing:.015em}
#reading-mode .compact-pdf-open{display:inline-block;margin-top:8px;color:#c5a46d;text-decoration:underline;font-size:12px}
#listen-player.compact-listen{max-width:680px;margin:0 auto 30px;padding:17px 18px 16px;border:1px solid #554535;border-radius:12px;background:linear-gradient(145deg,#101117,#08090c 68%);box-shadow:0 12px 32px #0005}
#listen-player .compact-listen-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
#listen-player .compact-listen-head h2{margin:0;color:#e6c997;outline:none}
#listen-player .compact-close{border:0;background:transparent;color:#9e9384;padding:5px 8px;min-height:44px;font-size:12px}
#listen-player .compact-intro{font-size:12px;margin:0 0 10px;color:#a89c8a}
#listen-player .compact-tabs{display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:4px;background:#050609;border-radius:6px;border:1px solid #3c3327;margin:12px 0}
#listen-player .compact-tabs button{min-height:44px;border:1px solid transparent;border-radius:4px;background:transparent;color:#c1b6a4;font-weight:600;white-space:nowrap}
#listen-player .compact-tabs button[aria-selected="true"]{border-color:#7b6546;background:#2c2317;color:#f6dfa9}
#listen-player .neural-player{display:grid;gap:8px;margin:4px 0 0}
#listen-player .neural-top,#listen-player .compact-ai-select{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#listen-player .neural-top label,#listen-player .compact-ai-select label{font:12px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#c8bba6}
#listen-player select{min-height:44px;max-width:100%;border-radius:4px}
#listen-player .neural-voice-choice:not([hidden])+.neural-voice{display:none}
#listen-player .neural-credit{display:block;width:100%;font-size:10px;line-height:1.35;color:#9e9384}
#listen-player .neural-credit:empty{display:none}
#listen-player .compact-play-row{display:flex;justify-content:stretch;gap:0}
#listen-player .compact-play-row .neural-play,#listen-player .ai-dispatch{width:100%;min-height:46px;background:#c5a46d;color:#090909;border:1px solid #e8c996;border-radius:5px;font-weight:750}
#listen-player .compact-play-row .neural-play:disabled,#listen-player .ai-dispatch:disabled{opacity:.5}
#listen-player.compact-listen:not(.has-played) audio,#listen-player.compact-listen:not(.has-played) .neural-progress,#listen-player.compact-listen:not(.has-played) .neural-time,#listen-player.compact-listen:not(.has-played):not(.needs-retry) .compact-advanced{display:none}
#listen-player.compact-listen.has-played:not(.needs-retry) .compact-play-row{display:none}
#listen-player .neural-time{font-size:12px;color:#b9ab95}
#listen-player .neural-pending{display:none}
#listen-player:not(.needs-retry) .neural-status{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
#listen-player.needs-retry .neural-status{font-size:12px;color:#ead0a0}
#listen-player .compact-advanced{border-top:1px solid #403a30;margin-top:4px;color:#c5a46d;font-size:12px}
#listen-player .compact-advanced summary{padding:4px 0;min-height:44px;font-weight:600}
#listen-player .compact-advanced-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#listen-player .compact-advanced-row label{font-size:12px;color:#c8bba6}
#listen-player .neural-fallback{margin-top:8px}
#listen-player .compact-ai{display:grid;gap:9px}
#listen-player .compact-ai-select label{display:flex;flex:1 1 190px;flex-direction:column;gap:4px;min-width:0}
#listen-player .compact-ai-select select{width:100%;min-width:0}
#listen-player .ai-note,#listen-player .ai-status{margin:0;font:12px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#b9ab95;overflow-wrap:anywhere}
#listen-player .compact-ai-fallback{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:center;min-height:40px}
#listen-player .compact-ai-fallback a,#listen-player .compact-ai-fallback button{display:inline-flex;align-items:center;min-height:40px;padding:4px 0;background:none;color:#d5b678;border:0;text-decoration:underline;font:12px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
#listen-player .compact-ai-fallback [aria-disabled="true"],#listen-player .compact-ai-fallback button:disabled{opacity:.4;pointer-events:none}
#listen-player .ai-manual{width:100%;min-height:120px;background:#111014;color:#e9dfce;border:1px solid #786444;padding:8px;border-radius:4px}
#listen-player .compact-listen button:focus-visible,#listen-player button:focus-visible,#listen-player a:focus-visible,#listen-player select:focus-visible,#listen-player summary:focus-visible{outline:2px solid #e8c996;outline-offset:3px}
@media(max-width:600px){#listen-player.compact-listen{padding:12px;margin-bottom:22px;border-radius:9px}#listen-player .compact-tabs button{font-size:12px}#listen-player .compact-ai-select label{flex:1 1 130px}#listen-player .ai-note,#listen-player .ai-status{font-size:11px}}
`;document.head.append(css);
})();