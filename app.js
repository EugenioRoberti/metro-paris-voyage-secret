const $=(s,p=document)=>p.querySelector(s),$$=(s,p=document)=>[...p.querySelectorAll(s)];
const stations=[
 {name:'Gare du Nord',game:'Memory della valigia',letter:'R',intro:'Prima di partire prepariamo la valigia. Osserva quattro nuove parole.'},
 {name:'Bastille',game:'Puzzle di Parigi',letter:'I',intro:'Osserva la cartolina di Parigi e ricostruiscila.'},
 {name:'République',game:'Le cartoline dei monumenti',letter:'S',intro:'Collega ogni cartolina al nome del monumento.'},
 {name:'Châtelet',game:'Il bistrot delle specialità',letter:'A',intro:'Ascolta l’ordinazione e scegli la specialità francese.'},
 {name:'Trocadéro',game:'Le Couloir Secret',letter:'P',intro:'Segui le indicazioni francesi e trova l’uscita verso la Torre Eiffel.'}
];
const state={name:'',index:0,letters:[],voice:true,sound:true};
let voices=[],audioCtx,ambientOn=false,travelTimers=[];
const fx={
 chime:new Audio('assets/station-chime.mp3'),
 rail:new Audio('assets/rail-loop.mp3'),
 depart:new Audio('assets/train-depart.mp3'),
 arrive:new Audio('assets/train-arrive.mp3'),
 close:new Audio('assets/door-close.mp3'),
 open:new Audio('assets/door-open.mp3'),
 applause:new Audio('assets/finale-applause.mp3')
};
fx.rail.loop=true;
function show(name){$$('.screen').forEach(s=>s.classList.toggle('active',s.dataset.screen===name));scrollTo(0,0)}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1800)}
function loadVoices(){if('speechSynthesis'in window)voices=speechSynthesis.getVoices()}loadVoices();if('speechSynthesis'in window)speechSynthesis.addEventListener('voiceschanged',loadVoices);
function speak(text,lang='it-IT'){if(!state.voice||!('speechSynthesis'in window))return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text),pool=voices.filter(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2).toLowerCase())),bubble=$('#guideVoice');u.lang=lang;u.rate=lang.startsWith('fr')?.82:.94;u.pitch=1.08;u.voice=pool.find(v=>/female|alice|elsa|isabella|amélie|audrey|hortense|julie/i.test(v.name))||pool[0]||null;bubble.classList.add('talking');u.onend=u.onerror=()=>bubble.classList.remove('talking');speechSynthesis.speak(u)}
function speakFr(word){speak(word,'fr-FR')}
function ensureAudio(){if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();audioCtx.resume()}
function tone(freq=440,d=.13,delay=0,type='sine',vol=.04){if(!state.sound)return;ensureAudio();const t=audioCtx.currentTime+delay,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+d)}
function cue(kind){if(kind==='right')[523,659,784].forEach((n,i)=>tone(n,.3,i*.1,'triangle',.06));if(kind==='wrong'){tone(180,.45,0,'sawtooth',.045);tone(120,.55,.18,'sine',.04)}if(kind==='travel'){[220,330,440,660].forEach((n,i)=>tone(n,.5,i*.17,'triangle',.035))}if(kind==='letter')[392,523,659,784].forEach((n,i)=>tone(n,.4,i*.11,'triangle',.065))}
function playFx(name,volume=.7){if(!state.sound)return;const a=fx[name];a.pause();a.currentTime=0;a.volume=volume;a.play().catch(()=>{})}
function stopFx(name){const a=fx[name];a.pause();a.currentTime=0}
function startAmbient(){if(!state.sound||ambientOn)return;ambientOn=true;fx.rail.volume=.16;fx.rail.play().catch(()=>{})}
function stopAmbient(){ambientOn=false;stopFx('rail')}
function clearTravelAudio(){travelTimers.forEach(clearTimeout);travelTimers=[];['depart','arrive','close','open','chime','applause'].forEach(stopFx)}
function updateHud(){$('#playerHud').textContent=state.name||'Esploratore';$('#letterHud').innerHTML=stations.map((s,i)=>`<i class="${state.letters[i]?'won':''}">${state.letters[i]||'?'}</i>`).join('');$('#hud').classList.toggle('show',!!state.name)}
function reset(){Object.assign(state,{name:'',index:0,letters:[]});stopAmbient();clearTravelAudio();if('speechSynthesis' in window)speechSynthesis.cancel();$$('.modal,.travel-overlay').forEach(x=>{x.classList.remove('open');x.setAttribute('aria-hidden','true')});$('#playerName').value='';draftName='';$('#createTicket').disabled=true;$('#hud').classList.remove('show');show('hero')}

$('#enterBtn').onclick=()=>{show('ticket');speak('Ciao! Sarò la tua guida. Scrivi il tuo nome, puoi usare il pulsante Tastiera, e preparati a scoprire la metropolitana di Parigi.')};
$('#playerName').oninput=e=>$('#createTicket').disabled=e.target.value.trim().length<2;$('#playerName').onkeydown=e=>{if(e.key==='Enter'&&!$('#createTicket').disabled)$('#createTicket').click()};
// Tastiera incorporata: funziona con il touch, il mouse e i tasti fisici.
const nameModal=$('#nameKeyboardModal');
let draftName='';
function updateNameKeyboard(){
 const value=$('#keyboardNameValue');
 value.textContent=draftName||'Il tuo nome';
 value.classList.toggle('empty-name',!draftName);
 $('#confirmName').disabled=draftName.trim().length<2;
 $('#nameHint').textContent=draftName.trim().length<2?'Inserisci almeno 2 caratteri.':draftName.length===18?'Lunghezza massima raggiunta (18 caratteri).':'';
}
function openNameKeyboard(){
 draftName=$('#playerName').value;
 updateNameKeyboard();
 nameModal.classList.add('open');
 nameModal.setAttribute('aria-hidden','false');
 nameModal.querySelector('.name-keyboard-card').focus();
}
function closeNameKeyboard(save){
 if(save){
  if(draftName.trim().length<2)return;
  $('#playerName').value=draftName.trim();
  $('#createTicket').disabled=false;
 }
 nameModal.classList.remove('open');
 nameModal.setAttribute('aria-hidden','true');
 (save?$('#createTicket'):$('#openNameKeyboard')).focus();
}
function nameKey(key,physical=false){
 if(key==='Backspace')draftName=Array.from(draftName).slice(0,-1).join('');
 else if(draftName.length<18){
  const upper=!draftName||/[ '\-]$/.test(draftName);
  draftName+=(physical?key:upper?key.toUpperCase():key.toLowerCase());
 }
 updateNameKeyboard();
}
function makeNameKeys(){
 const groups=[['Q','W','E','R','T','Y','U','I','O','P'],['A','S','D','F','G','H','J','K','L'],['Z','X','C','V','B','N','M'],['À','È','É','Ì','Ò','Ù','Ç','-',"'",' '],['Backspace']];
 const container=$('#nameKeys'); 
 groups.forEach((keys,i)=>{
  const row=document.createElement('div');row.className='name-key-row'+(i===3?' accent-row':'');
  if(i===4)keys.unshift('Space');
  if(i===3)keys=keys.filter(k=>k!==' ');
  keys.forEach(key=>{
   const button=document.createElement('button');button.type='button';
   button.textContent=key==='Backspace'?'⌫ Cancella':key==='Space'?'Spazio':key;
   button.setAttribute('aria-label',key==='Backspace'?'Cancella ultimo carattere':key==='Space'?'Spazio':key);
   if(key==='Space')button.classList.add('space-key');
   if(key==='Backspace')button.classList.add('backspace-key');
   button.onclick=()=>nameKey(key==='Space'?' ':key);
   row.appendChild(button);
  });
  container.appendChild(row);
 });
}
makeNameKeys();
$('#openNameKeyboard').onclick=openNameKeyboard;
$('#clearName').onclick=()=>{draftName='';updateNameKeyboard()};
$('#cancelName').onclick=()=>closeNameKeyboard(false);
$('#confirmName').onclick=()=>closeNameKeyboard(true);
nameModal.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='Escape'){e.preventDefault();closeNameKeyboard(false)}
 else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();closeNameKeyboard(true)}
 else if(e.key==='Backspace'||(e.key.length===1&&/[\p{L}0-9 '\-]/u.test(e.key))){
  if(e.key===' '&&e.target.tagName==='BUTTON')return;
  e.preventDefault();nameKey(e.key,true);
 }
});

$('#createTicket').onclick=()=>{state.name=$('#playerName').value.trim();state.index=0;state.letters=[];updateHud();$('#mapName').textContent=state.name;renderMap();show('map');startAmbient();speak(`Biglietto pronto, ${state.name}. Cinque stazioni ci separano dalla Torre Eiffel.`)};

function renderMap(){const line=$('#metroLine');line.innerHTML=[...stations,{name:'Tour Eiffel',letter:'★'}].map((s,i)=>{const done=i<state.index,current=i===state.index,locked=i>state.index;return `<div class="station-node ${done?'done':''} ${current?'current':''} ${locked?'locked':''}"><div class="dot">${done?'✓':i+1}</div><small>${s.name}</small></div>`}).join('');$('#mapMessage').textContent=state.index<stations.length?`Prossima tappa: ${stations[state.index].name} · ${stations[state.index].game}`:'Hai recuperato tutte le lettere. Raggiungiamo il capolinea segreto.';$('#travelBtn').textContent=state.index<stations.length?(state.index?'Riparti con la metro':'Sali sul treno'):'Scopri il codice finale'}
$('#travelBtn').onclick=()=>state.index<stations.length?travelToStation():openFinalCode();
function travelToStation(){const s=stations[state.index],overlay=$('#travelOverlay');clearTravelAudio();stopAmbient();$('#nextStation').textContent=s.name;overlay.classList.add('open');overlay.setAttribute('aria-hidden','false');playFx('close',.8);travelTimers.push(setTimeout(()=>playFx('depart',.48),350),setTimeout(()=>playFx('rail',.22),650),setTimeout(()=>playFx('chime',.7),2300),setTimeout(()=>speak(`Prochaine station : ${s.name}.`,'fr-FR'),3000),setTimeout(()=>{stopFx('rail');playFx('arrive',.55)},4700),setTimeout(()=>playFx('open',.8),5400),setTimeout(()=>{overlay.classList.remove('open');overlay.setAttribute('aria-hidden','true');openStation()},6200))}
function openStation(){const s=stations[state.index];$('.game-screen').classList.toggle('bistro-stage',state.index===3);$('.game-screen').classList.toggle('memory-stage',state.index===0);$('.game-screen').classList.toggle('direction-stage',state.index===4);$('.game-screen').classList.toggle('post-stage',state.index===2);$('#stationNumber').textContent=`STAZIONE ${state.index+1} DI 5` ;$('#stationName').textContent=s.name;updateHud();show('game');[renderMemory,renderPuzzle,renderMonuments,renderFoods,renderDirections][state.index]()}
function introTemplate(icon,title,text,lesson,button='Inizia la prova'){return `<div class="challenge"><span class="kicker">IMPARA · OSSERVA · GIOCA</span><h3>${icon} ${title}</h3><p>${text}</p>${lesson}<button id="beginGame" class="primary">${button}</button></div>`}

const memoryWords=[
 {id:'hat',word:'chapeau',image:'assets/memory-chapeau.webp'},
 {id:'coat',word:'manteau',image:'assets/memory-manteau.webp'},
 {id:'scarf',word:'écharpe',image:'assets/memory-echarpe.webp'},
 {id:'shoes',word:'chaussures',image:'assets/memory-chaussures.webp'}
];
function renderMemory(){
 const lesson=memoryWords.map((x,i)=>`<button class="luggage-photo" style="--i:${i}" data-say="${x.word}" aria-label="Ascolta ${x.word}"><img src="${x.image}" alt="${x.word}"><span><b>${x.word}</b><i aria-hidden="true">🔊</i></span></button>`).join('');
 $('#gameArea').innerHTML=`<div class="challenge memory-scene memory-lesson"><div class="memory-heading"><span class="kicker">GARE DU NORD</span><h3>La valise parisienne</h3><p>Tocca le fotografie per ascoltare i quattro nomi in francese.</p></div><div class="luggage-board"><div class="luggage-handle" aria-hidden="true"></div><div class="memory-previews">${lesson}</div></div><button id="beginGame" class="primary">Apri il memory ›</button></div>`;
 $$('[data-say]').forEach(b=>b.onclick=()=>{speakFr(b.dataset.say);$$('.luggage-photo').forEach(x=>x.classList.toggle('listened',x===b))});$('#beginGame').onclick=startMemory
}
function shuffled(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function startMemory(){
 let deck=shuffled(memoryWords.flatMap(x=>[{...x,copy:1},{...x,copy:2}])),open=[],matched=0,busy=false;
 $('#gameArea').innerHTML=`<div class="challenge memory-scene memory-play"><div class="memory-heading"><span class="kicker">GARE DU NORD · MEMORY</span><h3>Trova le quattro coppie</h3><p>Gira due carte: ascolta il nome e abbina le fotografie uguali.</p></div><div class="luggage-board"><div class="luggage-handle" aria-hidden="true"></div><div id="memoryGrid" class="memory-grid">${deck.map((x,i)=>`<button class="memory-card" style="--i:${i}" data-i="${i}" aria-label="Carta coperta ${i+1}"><span class="card-flip"><span class="card-back" aria-hidden="true"><i class="card-seal">M</i><small>MÉTRO PARIS</small><span class="card-ornament">✦</span></span><span class="face"><img src="${x.image}" alt=""><b>${x.word}</b><i class="match-tick" aria-hidden="true">✓</i></span></span></button>`).join('')}</div></div><div class="memory-status"><div id="memoryFound" class="memory-found" aria-live="polite">Ascolta e cerca la coppia</div><div class="pair-progress" aria-label="Coppie trovate"><b id="pairCount">0 / 4</b><div>${memoryWords.map(()=>'<i></i>').join('')}</div></div></div></div>`;
 $$('.memory-card').forEach(b=>b.onclick=()=>{
  if(busy||b.classList.contains('flipped')||b.classList.contains('matched'))return;
  const i=+b.dataset.i;b.classList.add('flipped');b.setAttribute('aria-label',deck[i].word);speakFr(deck[i].word);open.push({b,i});
  if(open.length===2){busy=true;setTimeout(()=>{if(!b.isConnected)return;const[a,c]=open;
   if(deck[a.i].id===deck[c.i].id&&a.i!==c.i){
    a.b.classList.add('matched');c.b.classList.add('matched');a.b.disabled=c.b.disabled=true;matched++;
    $('#memoryFound').textContent=`✓ Très bien ! ${deck[a.i].word}`;$('#pairCount').textContent=`${matched} / 4`;$$('.pair-progress i').forEach((x,j)=>x.classList.toggle('done',j<matched));cue('right');
    if(matched===4)setTimeout(()=>{if(b.isConnected&&state.index===0&&$('.game-screen').classList.contains('active'))completeStation()},850)
   }else{cue('wrong');a.b.classList.remove('flipped');c.b.classList.remove('flipped');a.b.setAttribute('aria-label',`Carta coperta ${a.i+1}`);c.b.setAttribute('aria-label',`Carta coperta ${c.i+1}`);$('#memoryFound').textContent='Riprova, cerca due carte uguali.'}
   open=[];busy=false
  },850)}
 })
}

function renderPuzzle(){$('#gameArea').innerHTML=`<div class="challenge puzzle-intro"><span class="kicker">BASTILLE · OSSERVA</span><h3>La cartolina di Parigi</h3><p>Memorizza la scena completa: la cartolina si dividerà in 8 tessere.</p><div id="puzzlePreview" class="puzzle-preview"><img src="assets/puzzle-paris.webp" alt="Scena parigina completa"></div><button id="beginGame" class="primary">Scomponi il puzzle</button></div>`;$('#beginGame').onclick=()=>{$('#puzzlePreview').classList.add('splitting');setTimeout(startPuzzle,850)}}
function startPuzzle(){let order=shuffled([0,1,2,3,4,5,6,7]);if(order.every((x,i)=>x===i))order=[1,0,2,3,4,5,6,7];let selected=null,moves=0;const draw=()=>{$('#gameArea').innerHTML=`<div class="challenge"><span class="kicker">BASTILLE · PUZZLE</span><h3>Ricostruisci la cartolina</h3><p>Tocca due tessere per scambiarle. Mosse: <b>${moves}</b></p><div id="puzzle" class="puzzle-grid puzzle-solo eight-pieces">${order.map((tile,pos)=>`<button class="puzzle-piece paris-piece ${selected===pos?'selected':''}" data-pos="${pos}" style="background-position:${(tile%4)*100/3}% ${Math.floor(tile/4)*100}%" aria-label="Tessera ${pos+1}"></button>`).join('')}</div></div>`;$$('.puzzle-piece').forEach(b=>b.onclick=()=>{const p=+b.dataset.pos;if(selected===null){selected=p;draw()}else{[order[selected],order[p]]=[order[p],order[selected]];selected=null;moves++;if(order.every((x,i)=>x===i)){draw();$('#puzzle').classList.add('solved');cue('right');setTimeout(completeStation,900)}else draw()}})};draw()}

const monuments=[
 {id:'eiffel',name:'la Tour Eiffel',kind:'tour',image:'assets/monument-eiffel.webp'},
 {id:'arc',name:'l’Arc de Triomphe',kind:'arc',image:'assets/monument-arc.webp'},
 {id:'louvre',name:'le Louvre',kind:'musée',image:'assets/monument-louvre.webp'},
 {id:'notredame',name:'Notre-Dame',kind:'cathédrale',image:'assets/monument-notredame.webp'}
];
function renderMonuments(){
 const cards=monuments.map((x,i)=>`<button class="postal-photo postal-study" data-say="${x.name}" style="--post-i:${i}" aria-label="Ascolta ${x.name}"><span class="postal-image"><img src="${x.image}" alt="${x.name}"></span><span class="postal-caption"><span><small>${x.kind}</small><b>${x.name}</b></span><i class="postal-listen" aria-hidden="true">♫</i></span></button>`).join('');
 $('#gameArea').innerHTML=`<div class="challenge postal-scene postal-intro">
 <div class="postal-heading"><span class="postal-emblem" aria-hidden="true">✉</span><div><h3>Les cartes postales de Paris</h3><p>Tocca le cartoline per ascoltare i nomi dei monumenti e memorizzarli.</p></div></div>
 <div class="postal-album"><div class="postal-gallery">${cards}</div><div class="postal-album-footer"><button id="beginGame" class="primary postal-start">Consegna le cartoline <span aria-hidden="true">›</span></button></div></div>
 </div>`;
 $$('.postal-study').forEach(b=>b.onclick=()=>{speakFr(b.dataset.say);$$('.postal-study').forEach(x=>x.classList.toggle('listened',x===b))});
 $('#beginGame').onclick=startMonuments;
}
function startMonuments(){
 let selected=null,done=0;
 const tickets=shuffled(monuments).map((x,i)=>`<button class="monument-ticket postal-address" data-id="${x.id}" data-name="${x.name}" aria-pressed="false" style="--post-i:${i}"><span class="address-lines"><small>${x.kind}</small><b>${x.name}</b></span><span class="address-stamp" aria-hidden="true">✉</span></button>`).join('');
 const cards=shuffled(monuments).map((x,i)=>`<button class="postcard postal-photo postal-destination" data-target="${x.id}" aria-label="Fotografia ${i+1} da abbinare" style="--post-i:${i}"><span class="postal-image"><img src="${x.image}" alt=""><span class="postal-delivered" aria-hidden="true"><span>✓</span>LIVRÉE</span></span><span class="postal-caption"><span class="postal-place">PARIS <small>• FRANCE</small></span><span class="postal-destination-number">✉</span></span></button>`).join('');
 $('#gameArea').innerHTML=`<div class="challenge postal-scene postal-play">
 <div class="postal-heading"><span class="postal-emblem" aria-hidden="true">✉</span><div><h3>Consegna le cartoline</h3><p>Scegli il destinatario, poi tocca la fotografia del monumento.</p></div><div class="postal-progress"><span id="postalCount" aria-live="polite">0 / 4</span><small>CONSEGNATE</small><div class="postal-progress-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div></div>
 <div class="postal-album postal-desk"><div class="postal-desk-label">Destinatari</div><div class="postal-addresses">${tickets}</div><div class="postal-status" id="postalStatus" role="status">Scegli un destinatario.</div><div class="postal-gallery postal-destinations">${cards}</div></div>
 </div>`;
 const scene=$('.postal-play'),status=$('#postalStatus');
 $$('.postal-address').forEach(b=>b.onclick=()=>{
  if(b.disabled)return;
  $$('.postal-address').forEach(x=>{x.classList.remove('selected');x.setAttribute('aria-pressed','false')});
  b.classList.add('selected');b.setAttribute('aria-pressed','true');selected=b;
  scene.classList.add('has-address');status.textContent='Consegna a '+b.dataset.name+' : tocca la fotografia corretta.';speakFr(b.dataset.name);
 });
 $$('.postal-destination').forEach(b=>b.onclick=()=>{
  if(b.disabled)return;
  if(!selected){status.textContent='Prima scegli uno dei destinatari.';toast('Scegli prima un destinatario.');return}
  if(selected.dataset.id===b.dataset.target){
   const name=selected.dataset.name;
   b.classList.add('matched');b.disabled=true;b.setAttribute('aria-label','Cartolina consegnata a '+name);
   $('.postal-place',b).textContent=name;selected.classList.add('used');selected.classList.remove('selected');selected.setAttribute('aria-pressed','false');selected.disabled=true;selected=null;
   scene.classList.remove('has-address');done++;
   $('#postalCount').textContent=done+' / '+monuments.length;$$('.postal-progress-dots i').forEach((el,i)=>el.classList.toggle('done',i<done));
   cue('right');status.textContent=done===monuments.length?'Bravo ! Tutte le cartoline sono state consegnate.':'Bravo ! Consegna riuscita. Scegli il prossimo destinatario.';
   if(done===monuments.length)setTimeout(()=>{if(state.index===2&&scene.isConnected&&$('.game-screen').classList.contains('active'))completeStation()},1250);
  }else{
   cue('wrong');b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');setTimeout(()=>b.classList.remove('shake'),450);
   status.textContent='Non è il monumento giusto. Riprova!';
  }
 });
}


const foods=[
 {id:'croissant',word:'croissant',image:'assets/food-croissant.webp'},
 {id:'baguette',word:'baguette',image:'assets/food-baguette.webp'},
 {id:'crepe',word:'crêpe',image:'assets/food-crepe.webp'},
 {id:'macarons',word:'macarons',image:'assets/food-macarons.webp'}
];
let foodRound=0,foodOrder=[];
function renderFoods(){
 const lesson=foods.map((x,i)=>`<button class="bistro-dish" style="--dish-i:${i}" data-say="${x.word}" aria-label="Ascolta ${x.word}"><span class="dish-photo"><img src="${x.image}" alt="${x.word}"></span><b>${x.word}</b><span class="dish-audio" aria-hidden="true">♫</span></button>`).join('');
 $('#gameArea').innerHTML=`<div class="challenge bistro-scene bistro-lesson">
  <div class="bistro-note"><span class="bistro-kicker">LE BISTROT DE PARIS</span><h3>Bienvenue au bistrot !</h3><p>Tocca ogni specialità per ascoltare il nome in francese.</p></div>
  <div class="bistro-counter"><div class="food-preview">${lesson}</div><button id="beginGame" class="primary bistro-start">Prendi le ordinazioni <b>›</b></button></div>
 </div>`;
 $$('[data-say]').forEach(b=>b.onclick=()=>{speakFr(b.dataset.say);$$('.bistro-dish').forEach(x=>x.classList.toggle('listened',x===b));});
 $('#beginGame').onclick=()=>{foodRound=0;foodOrder=shuffled(foods);nextFood()};
}
function nextFood(){
 if(foodRound===foodOrder.length){completeStation();return}
 const target=foodOrder[foodRound];let checking=false;
 $('#gameArea').innerHTML=`<div class="challenge bistro-scene bistro-service">
  <div class="bistro-note"><div class="bistro-order-label"><span class="bistro-kicker">ORDINAZIONE ${foodRound+1} DI 4</span><div class="order-progress" aria-label="Ordinazione ${foodRound+1} di 4">${foods.map((_,i)=>`<i class="${i<foodRound?'done':i===foodRound?'current':''}"></i>`).join('')}</div></div><h3>Qu’est-ce que vous désirez ?</h3><button id="replayFood" class="bistro-replay" aria-label="Riascolta l’ordinazione"><span aria-hidden="true">🔊</span> Ascolta l’ordinazione</button><p id="bistroFeedback" aria-live="polite">Scegli il piatto giusto.</p></div>
  <div class="bistro-counter"><div class="food-game">${shuffled(foods).map((x,i)=>`<button class="bistro-dish" style="--dish-i:${i}" data-food="${x.id}" aria-label="${x.word}"><span class="dish-photo"><img src="${x.image}" alt=""></span><span class="dish-check" aria-hidden="true"></span></button>`).join('')}</div></div>
 </div>`;
 const say=()=>speakFr(target.word);$('#replayFood').onclick=say;setTimeout(say,350);
 $$('.food-game button').forEach(b=>b.onclick=()=>{
  if(checking)return;checking=true;
  const feedback=$('#bistroFeedback');
  if(b.dataset.food===target.id){b.classList.add('served');b.querySelector('.dish-check').textContent='✓';feedback.textContent='Très bien ! Ordinazione servita.';feedback.className='good';cue('right');foodRound++;setTimeout(nextFood,850)}
  else{cue('wrong');b.classList.add('wrong');b.querySelector('.dish-check').textContent='✕';feedback.textContent='Non è il piatto giusto. Riascolta.';feedback.className='bad';setTimeout(()=>{if(!b.isConnected)return;b.classList.remove('wrong');b.querySelector('.dish-check').textContent='';checking=false;say()},750)}
 });
}


const directionWords=[
 {id:'left',label:'à gauche',phrase:'Tournez à gauche',arrow:'←'},
 {id:'straight',label:'tout droit',phrase:'Continuez tout droit',arrow:'↑'},
 {id:'right',label:'à droite',phrase:'Tournez à droite',arrow:'→'}
];
const directionRounds=[
 {dir:'left',image:'assets/corridor-1.webp'},
 {dir:'right',image:'assets/corridor-2.webp'},
 {dir:'left',image:'assets/corridor-3.webp'},
 {dir:'straight',image:'assets/corridor-4.webp'}
];
let directionStep=0;
function renderDirections(){
 const translations={left:'A sinistra',straight:'Dritto',right:'A destra'};
 const signs=directionWords.map((x,i)=>`<button class="metro-way-sign" style="--i:${i}" data-say="${x.phrase}" aria-label="Ascolta ${x.phrase}"><span class="way-arrow" aria-hidden="true">${x.arrow}</span><b>${x.label}</b><small>${translations[x.id]}</small><span class="way-audio">🔊 Ascolta</span></button>`).join('');
 $('#gameArea').innerHTML=`<div class="challenge direction-brief"><div class="brief-header"><span class="brief-metro" aria-hidden="true">M</span><div><span class="kicker">TROCADÉRO · SORTIE</span><h3>Le Couloir Secret</h3><p>Prima di entrare, impara le tre indicazioni. Tocca i cartelli per ascoltarle.</p></div></div><div class="wayfinding-board"><div class="wayfinding-rail" aria-hidden="true"></div><div class="direction-intro">${signs}</div></div><div class="brief-footer"><p>Nel corridoio ascolta Éloïse e scegli la direzione giusta.</p><button id="beginGame" class="primary">Entra nel corridoio ›</button></div></div>`;
 $$('[data-say]').forEach(b=>b.onclick=()=>{speakFr(b.dataset.say);$$('.metro-way-sign').forEach(x=>x.classList.toggle('listened',x===b))});$('#beginGame').onclick=()=>{directionStep=0;nextDirection()}
}
function nextDirection(){if(directionStep===directionRounds.length){completeStation();return}const round=directionRounds[directionStep],target=directionWords.find(x=>x.id===round.dir);let checking=false;$('#gameArea').innerHTML=`<div class="challenge direction-challenge"><span class="kicker">TROCADÉRO · PERCORSO ${directionStep+1}/4</span><h3>Quale strada indica Eloise?</h3><div class="direction-prompt"><button id="replayDirection" aria-label="Riascolta l’indicazione">🔊</button><span>Ascolta l’indicazione in francese</span></div><div id="routeScene" class="route-scene"><img src="${round.image}" alt="Corridoio della metropolitana con tre direzioni"><div class="route-controls">${directionWords.map(x=>`<button data-dir="${x.id}" aria-label="${x.label}"><i>${x.arrow}</i></button>`).join('')}</div><div class="route-progress">${directionRounds.map((_,i)=>`<i class="${i<directionStep?'done':i===directionStep?'current':''}"></i>`).join('')}</div></div></div>`;const say=()=>speakFr(target.phrase);$('#replayDirection').onclick=say;setTimeout(say,350);$$('.route-controls button').forEach(b=>b.onclick=()=>{if(checking)return;checking=true;const scene=$('#routeScene');if(b.dataset.dir===round.dir){cue('right');scene.classList.add('moving',`move-${round.dir}`);directionStep++;setTimeout(nextDirection,900)}else{cue('wrong');scene.classList.add('wrong-turn');toast('Direzione sbagliata. Ascolta ancora.');setTimeout(()=>{scene.classList.remove('wrong-turn');checking=false;say()},750)}})}

function completeStation(){
 const s=stations[state.index];state.letters[state.index]=s.letter;updateHud();cue('letter');
 $('#rewardLetter').textContent=s.letter;$('#rewardTitle').textContent='Lettera conquistata!';
 $('#rewardText').textContent=`Bravo, ${state.name}! Hai completato la stazione e scoperto la lettera ${s.letter}.`;
 $('#rewardModal').classList.add('open');$('#rewardModal').setAttribute('aria-hidden','false');
 speak(`Bravo! Hai conquistato la lettera ${s.letter}.`);
}

$('#continueBtn').onclick=()=>{$('#rewardModal').classList.remove('open');$('#rewardModal').setAttribute('aria-hidden','true');state.index++;renderMap();show('map');speak(state.index<stations.length?'Ora raggiungiamo la prossima stazione.':'Hai tutte le lettere. Ora scopri la destinazione segreta.')};

function openFinalCode(){show('code');const pool=state.letters.length===5?[...state.letters]:['R','I','S','A','P'];$('#codeSlots').innerHTML=Array.from({length:5},()=>'<i></i>').join('');$('#codePool').innerHTML=pool.map((l,i)=>`<button data-letter="${l}" data-i="${i}">${l}</button>`).join('');$('#codeFeedback').textContent='';let built='';$$('#codePool button').forEach(b=>b.onclick=()=>{built+=b.dataset.letter;b.disabled=true;const slots=$$('#codeSlots i');slots[built.length-1].textContent=b.dataset.letter;slots[built.length-1].classList.add('filled');if(!'PARIS'.startsWith(built)){cue('wrong');$('#codeFeedback').textContent='La risposta non è corretta. Le lettere tornano al loro posto.';setTimeout(openFinalCode,1000)}else if(built==='PARIS'){cue('letter');$('#codeFeedback').textContent='Indovinello risolto: PARIS!';setTimeout(showArrival,1000)}});speak('Risolvi l’indovinello e riordina le cinque lettere conquistate.')}

function showArrival(){stopAmbient();show('arrival');$('#arrivalSparks').innerHTML=Array.from({length:46},(_,i)=>`<i style="--x:${4+Math.random()*92}%;--delay:${Math.random()*1.8}s;--size:${4+Math.random()*8}px;--drift:${-70+Math.random()*140}px;--c:${['#ffd36b','#fff8e9','#e43b4f','#4fbfff'][i%4]}"></i>`).join('');playFx('open',.85);setTimeout(()=>playFx('applause',.78),900);setTimeout(showFinale,6000)}

function showFinale(){stopAmbient();show('finale');$('#finalTitle').textContent=`Bienvenue à Paris, ${state.name}!`;$('#finalTitle').classList.toggle('long-name',state.name.length>10);$('#finalMessage').textContent='Hai completato tutte le cinque stazioni e risolto il codice segreto!';buildConfetti();drawPass();const url=`${location.origin}${location.pathname}?pass=${encodeURIComponent(state.name)}`;if(location.protocol==='file:'){$('#qrCode').parentElement.style.display='none'}else{$('#qrCode').parentElement.style.display='';$('#qrCode').src=`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=7&data=${encodeURIComponent(url)}`};cue('letter');setTimeout(()=>speak(`Complimenti ${state.name}! Hai raggiunto la Torre Eiffel e completato il viaggio segreto.`),450)}
function buildConfetti(){const colors=['#ffd36b','#e43b4f','#4fbfff','#fff'];$('#confetti').innerHTML=Array.from({length:70},(_,i)=>`<i style="--x:${Math.random()*100}%;--c:${colors[i%4]};--d:${3+Math.random()*3}s;--delay:${Math.random()*-5}s;--drift:${-100+Math.random()*200}px"></i>`).join('')}
function drawPass(){const c=$('#metroPass'),x=c.getContext('2d'),name=(state.name||'Esploratore').slice(0,18);c.width=1200;c.height=720;const g=x.createLinearGradient(0,0,1200,720);g.addColorStop(0,'#082d66');g.addColorStop(.58,'#1260a5');g.addColorStop(1,'#e43b4f');x.fillStyle=g;x.fillRect(0,0,1200,720);x.fillStyle='#fff8e9';x.beginPath();x.roundRect(45,45,1110,630,35);x.fill();x.fillStyle='#082d66';x.beginPath();x.roundRect(70,70,1060,580,27);x.fill();x.strokeStyle='#ffd36b';x.lineWidth=7;x.stroke();x.fillStyle='#e43b4f';x.beginPath();x.arc(200,245,105,0,Math.PI*2);x.fill();x.strokeStyle='#fff';x.lineWidth=18;x.stroke();x.fillStyle='#fff';x.textAlign='center';x.font='900 110px Arial';x.fillText('M',200,282);x.textAlign='left';x.fillStyle='#ffd36b';x.font='900 27px Arial';x.fillText('MÉTRO PARIS · EXPLORER PASS',350,155);x.fillStyle='#fff';x.font='800 61px Georgia';x.fillText(name,350,245);x.fillStyle='#b9daf7';x.font='700 25px Arial';x.fillText('VOYAGEUR DE LA LIGNE SECRÈTE',350,290);x.fillStyle='#fff8e9';x.fillRect(110,405,980,3);x.fillStyle='#fff';x.font='800 30px Arial';x.fillText(`CODE DESTINAZIONE:  P  A  R  I  S`,110,475);x.fillStyle='#ffd36b';x.font='900 36px Arial';x.fillText('5 STAZIONI COMPLETATE',110,545);x.fillStyle='#b9daf7';x.font='700 22px Arial';x.fillText('OPEN DAY DI FRANCESE · VOYAGE ACCOMPLI · 2026',110,605)}
function showPassOnly(name){state.name=name;$('#hud').classList.remove('show');show('finale');$('#finalTitle').textContent=`La carta di ${name}`;$('#finalMessage').textContent='Métro Paris Explorer · Voyage accompli !';$('#qrCode').parentElement.style.display='none';drawPass()}

$('#downloadPass').onclick=()=>{const a=document.createElement('a'),safe=(state.name||'esploratore').toLowerCase().replace(/[^a-z0-9à-ÿ]+/gi,'-');a.download=`metro-paris-explorer-${safe}.png`;a.href=$('#metroPass').toDataURL('image/png');a.click();toast('Carta scaricata!')};$('#restartBtn').onclick=reset;$('#logo').onclick=reset;
$('#voiceBtn').onclick=()=>{state.voice=!state.voice;$('#voiceBtn').setAttribute('aria-pressed',state.voice);$('#voiceBtn').classList.toggle('on',state.voice);if(!state.voice){if('speechSynthesis' in window)speechSynthesis.cancel()}else speak('Voce attiva.')};$('#soundBtn').onclick=()=>{state.sound=!state.sound;$('#soundBtn').setAttribute('aria-pressed',state.sound);$('#soundBtn').classList.toggle('on',state.sound);if(state.sound)startAmbient();else{stopAmbient();clearTravelAudio()}};$('#fullBtn').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{toast('Schermo intero non disponibile')}};
$('#voiceBtn').classList.add('on');$('#soundBtn').classList.add('on');
const params=new URLSearchParams(location.search),pass=params.get('pass');if(pass)showPassOnly(pass.trim().slice(0,18)||'Esploratore');if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
