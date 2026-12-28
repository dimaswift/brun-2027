'use strict';
const $=id=>document.getElementById(id);
const c=$('scene'),ctx=c.getContext('2d'), stage=$('stage'), start=$('start');
const head=new Image(),dizzyHead=new Image(),fruit=new Image();
head.src='brun.webp';dizzyHead.src='stunned.webp';fruit.src='mandarin.svg';
const stunDuration=3,stunSpeed=.2;
const {sin,cos,PI,abs,min,max,random}=Math;
const clamp=(v,l,h)=>min(h,max(l,v));
let w,h,lane,x=0,goal=0,dir=0,clock=0,step=0,lean=0,mode='intro',time=0,score=0,series=0,best=0;
let items=[],particles=[],next=0,index=0,bump=0,stun=0,toast=0,pet=0,audio,sound=true;
try{best=Number(localStorage.brunLunaBest)||0}catch{}
function fit(){
 w=stage.clientWidth;h=stage.clientHeight;lane=min(w,h*.62);
 const d=min(2.5,devicePixelRatio||1);
 c.width=w*d;c.height=h*d;ctx.setTransform(d,0,0,d,0,0);
}
fit();window.addEventListener('resize',fit);
function beep(freq,end,len=.13,type='sine'){
 if(!sound)return;
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+len);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.085,t+.015);
  g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+len);
 }catch{}
}
$('sound').onclick=()=>{
 sound=!sound;$('sound').setAttribute('aria-pressed',String(sound));
 $('sound').setAttribute('aria-label',sound?'Выключить звук':'Включить звук');beep(330,760)
};
const bark=$('bark'),fine=matchMedia('(pointer:fine)').matches;
const target=18,duration=36;
let cooldown=0,wave=0,saucer=null,phase=0,flight=0,barks=0,saves=0,hits=0,quip=0,quipNo=0;
const previous=new Map();
function pick(lines){
 const i=previous.has(lines)?(previous.get(lines)+1+Math.floor(random()*(lines.length-1)))%lines.length:Math.floor(random()*lines.length);
 previous.set(lines,i);return lines[i]
}
const chatter={
 boot:['−2. По шлему. ГОСТ соблюдён.','−2. Размер мой. Место странное.','−2. Полина, вас теперь две.','−2. Посылка от бабушки.','−2. О, новые созвездия!'],
 miss:['Упал. Правило пяти секунд?','Этот оставим на развод.','Это был спутник. Наверное.','Минус один повод чистить кожуру.'],
 catch:['Полина, а где мясной отдел?','Я на диете. Ты чистишь.','Шлем есть. Салфеток нет.','Начальник склада — я.','Кожуру под коврик?','Пахнет Новым годом. Через шлем.'],
 repel:['Улетели жаловаться Полине.','Переговоры прошли громко.','Зря они нажали на звонок.','Дипломатия. Краткий курс.','Первый контакт. И последний.'],
 empty:['Эхо умнее. Оно промолчало.','На всякий случай.','Район должен знать, кто здесь.','Гавкнул в научных целях.'],
 shoe:['Обувь снята с орбиты.','Валенок вернулся к бабушке.','На Землю. В прихожую.'],
 pet:['Полина, шлем в отпечатках!','Ещё за ушком. Левее.','Мне за это положен сыр.','Я вообще-то на службе.','Да, это кнопка «хороший мальчик».'],
 pause:['Сел. Мне сказали «сидеть».\nЯ решил не уточнять, кто именно.','Проверяю запасы кислорода.\nИ сыра. Кислород пока есть.','Вышел на пять минут.\nПо местному времени это две недели.'],
 win:['Облетел всю галактику.\nЛучшее место во Вселенной —\nрядом с тобой на диване.','Мандарины доставил. Орден не надо.\nПочеши за ушком. Только шлем\nсначала сними.','Ты загадывай желание.\nЯ своё уже загадал. Ты, я и ещё\nпять минуточек на улице.'],
 lose:['Полина, мы почти успели!\nОстальные мандарины я закопал.\nКарту тоже.','Нас подвела гравитация.\nКстати, дома я тоже ничего\nсо стола не ронял.','План не выполнен. Зато Луна\nтеперь пахнет мандаринами.\nИ немного мной.']
};
function woof(){
 beep(390,85,.15,'triangle');
 setTimeout(()=>beep(300,78,.17,'triangle'),105);
}
function screen(s){
 mode=s;stage.dataset.mode=s;dir=0;goal=x;
 $('intro').hidden=s!=='intro';$('hud').hidden=$('controls').hidden=$('phase').hidden=s!=='play';
 $('letter').hidden=s!=='end'&&s!=='pause';start.hidden=s==='play';
 $('toast').hidden=$('quip').hidden=true;toast=quip=0;
 start.textContent=s==='pause'?'Вперёд, Бруныч!':s==='end'?'Ещё виток!':'На прогулку!';
}
let priority=0;
function say(s,sec=1.65,level=1){
 if(toast>0&&level<priority)return;
 $('toast').textContent=s;$('toast').hidden=false;toast=sec;priority=level;
}
let renderedStats='';
function stats(){
 const seconds=Math.ceil(stun);
 const key=[score,Math.ceil(duration-time),phase,seconds,Math.ceil(cooldown*10),!!saucer,saucer?.fired].join();
 if(key===renderedStats)return;
 renderedStats=key;
 $('score').textContent=score+' / '+target;$('timer').textContent=Math.ceil(max(0,duration-time));
 const ready=cooldown<=0,hot=saucer&&saucer.age<2.1;
 $('phase').textContent=seconds?'✦ ОГЛУШЁН • '+seconds+' с ✦':['I  •  ЛУННЫЙ ШАГ','II  •  БОКОВОЙ СНОС','III  •  ЗВЕЗДОПАД'][phase];
 bark.classList.toggle('cool',!ready);bark.classList.toggle('alert',ready&&!!hot);
 bark.style.setProperty('--ready',(100-100*cooldown/6.5)+'%');
 bark.firstElementChild.textContent=ready?'Гав!':(Math.ceil(10*cooldown)/10).toFixed(1).replace('.',',')+' с';
 bark.lastElementChild.textContent=ready?(fine?'Пробел':'Отпугнуть'):'Вдыхаю';
 bark.setAttribute('aria-disabled',String(!ready))
}
function begin(){
 beep(280,690);start.blur();
 if(mode==='pause'){screen('play');stats();if(saucer&&!saucer.fired)say('Уйди из луча!',1.5,5);return}
 items=[];particles=[];x=time=next=score=series=index=stun=pet=bump=0;
 phase=cooldown=wave=flight=barks=hits=saves=0;saucer=null;
 screen('play');stats();say(fine?'Мышь или стрелки. Пробел — гав!':'Веди пальцем. Лови шлемом!',2.25)
}
start.onclick=begin;
function pause(){
 if(mode!=='play')return;
 screen('pause');$('rank').textContent='ЦЕНТР УПРАВЛЕНИЯ ПРОГУЛКОЙ';$('greet').textContent='Технический нюх';
 $('words').innerText=pick(chatter.pause);$('record').textContent='Собрано '+score+' из '+target;
}
$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>{dir=0;if(mode==='play')pause()});
function finish(){
 const win=score>=target;
 best=max(score,best);try{localStorage.brunLunaBest=best}catch{}
 screen('end');items=[];stun=0;lean=0;saucer=null;wave=0;
 $('rank').textContent=score>=26?'ГЕРОЙ ДИВАННОЙ СИСТЕМЫ':win?(saves>=3?'ГРОЗА ЛЕТАЮЩИХ ТАРЕЛОК':'ЗАСЛУЖЕННЫЙ ПЁС ЛУНЫ'):hits>2?'ЛЁТЧИК-ИСПЫТАТЕЛЬ ВАЛЕНОК':'ПОЧЁТНЫЙ ПАССАЖИР';
 $('greet').innerText='С Новым годом,\nПолина!';
 $('words').innerText=pick(win?chatter.win:chatter.lose)+'\nТвой Брун Бруныч';
 $('record').textContent='Мандарины '+score+' / 18   •   Рекорд '+best+'   •   Гав × '+barks;
 beep(280,win?1100:480,.4);
 burst(-.34,.59,win?35:10);burst(.34,.59,win?35:10);
}
function shout(){
 if(mode!=='play'||cooldown>0)return;
 cooldown=6.5;wave=.58;barks++;woof();
 const remove=items.filter(a=>a.boot&&!a.miss);
 for(const a of remove)burst(a.x,a.y,12);
 items=items.filter(a=>!a.boot||a.miss);
 if(saucer&&saucer.age<2.1){
  burst(saucer.x,.32,30);saucer=null;saves++;say(pick(chatter.repel),1.85,6)
 }else say(pick(remove.length?chatter.shoe:chatter.empty),1.65,3);
 stats()
}
bark.onclick=()=>{bark.blur();shout()};
function point(e){
 goal=clamp((e.clientX-w/2)/lane,-.4,.4);
}
let steeringId=null;
stage.addEventListener('pointerdown',e=>{
 const button=e.target.closest('button');
 if(button){
  if(button.dataset.dir){steeringId=e.pointerId;dir=+button.dataset.dir;button.setPointerCapture(e.pointerId)}
  return;
 }
 if(mode==='play'){dir=0;stage.setPointerCapture(e.pointerId);point(e)}
 else if(abs(e.clientX-w/2)<h*.16&&e.clientY>h*.43&&e.clientY<h*.85){
  pet=.65;woof();burst(.2,.56,9);
  $('quip').hidden=false;quip=2;$('quip').textContent=chatter.pet[quipNo++%chatter.pet.length]
 }
});
stage.addEventListener('pointermove',e=>{
 if(mode==='play'&&!dir&&!e.target.closest('button')&&(e.pointerType==='mouse'||e.buttons))point(e);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,e=>{if(steeringId===e.pointerId){dir=0;steeringId=null}});
for(const b of document.querySelectorAll('[data-dir]'))b.onclick=e=>{if(!e.detail)goal=clamp(goal+.16*Number(b.dataset.dir),-.4,.4)};
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&mode==='play'){e.preventDefault();if(!e.repeat)shout();return}
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){if(mode==='pause')begin();else pause()}return}
 if(mode!=='play'&&['Enter','Space'].includes(e.code)&&!e.repeat&&e.target.tagName!=='BUTTON'&&!start.disabled){e.preventDefault();begin()}
 if(mode==='play'&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
  e.preventDefault();dir=['ArrowLeft','KeyA'].includes(e.code)?-1:1;
 }
});
document.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code))dir=0});
function burst(px,py,n){
 for(let i=0;i<n;i++)particles.push({x:px,y:py,v:(random()-.5)*.8,vy:-.1-random()*.55,life:.45+random()*.7,color:['#ffc746','#f75840','#fff2c0','#60e6ce'][i%4]})
}
const encounters=[4.4,11.3,17.1,22.4,27.7,32.6];
function spawn(){
 const boot=index%4===2||phase===2&&index%8===7;
 let pos=index===0?0:(random()-.5)*.75;
 if(items.length&&abs(pos-items.at(-1).x)<.19)pos+=pos>0?-.28:.28;
 const speed=[.32,.393,.475][phase]+random()*.026;
 const drift=(pos>0?-1:1)*[.015,.13,.19][phase];
 items.push({x:pos,start:pos,y:-.04,boot,angle:random()*3,speed,drift});
 next+=[.87,.71,.575][phase];index++;
}
function tick(dt){
 time+=dt;if(time>=duration){finish();return}
 const section=Math.floor(time/12);
 if(section!==phase){
  phase=section;
  say(phase===1?'Мандарины пошли в занос.':'Держись за уши. Ускоряемся!',2,3);
  beep(430,920,.28)
 }
 cooldown=max(0,cooldown-dt);wave=max(0,wave-dt);
 // Only movement slows down. Split the recovery frame at the exact expiry.
 const moveDt=dt-(1-stunSpeed)*min(dt,stun);
 stun=max(0,stun-dt);
 if(stun<1e-9)stun=0;
 if(dir)goal=clamp(x+dir*moveDt*1.12,-.4,.4);
 goal=clamp(goal,-.34,.34);
 const dx=clamp(goal-x,-moveDt*1.44,moveDt*1.44);
 x+=dx;lean+=(clamp(dx/(dt||1),-1,1)-lean)*min(1,dt*12);
 step+=abs(dx)*20+moveDt*4;
 if(time>=next&&time<duration-1.42)spawn();
 if(time>=encounters[flight]){
  flight++;saucer={x:clamp(x,-.34,.34),age:0};
  say(cooldown>2.05?'Уйди из луча!':'Уйди из луча или жми «Гав!»',2.08,5);
  beep(200,640,.42,'triangle');
 }
 if(saucer){
  const u=saucer;u.age+=dt;
  if(u.age>=2.1&&!u.fired){
   u.fired=true;
   if(abs(u.x-x)<.154){
    const lost=min(3,score);score-=lost;hits++;series=0;
    say(lost?'−'+lost+'. Изъято на эксперименты.':'Забрали образец шерсти.',1.8,5);
    beep(600,82,.35);burst(x,.59,12);bump=.27
   }else{say(pick(['Не прошёл отбор в космонавты.','Забрали пустоту. Пусть изучают.','Собака в луч не входит.']),1.7,5)}
  }
  if(u.age>2.52)saucer=null;
 }
 for(const it of items){
  it.y+=dt*it.speed;
  it.x=it.start+it.drift*sin(min(PI,(it.y+.04)*4.53));
  const line=.861-224*scale()/h;
  if(!it.miss&&it.y>=line-.024&&it.y<=line+.052&&abs(it.x-x)<(it.boot?46:57)*scale()/lane+.021){
   it.done=true;
   if(it.boot){
    stun=stunDuration;hits++;series=0;beep(260,63,.26,'triangle');
    say(score>=2?pick(chatter.boot):score?'−1. Последний. Зато в обуви.':'Бесплатная примерка.',1.7,3);
    score=max(0,score-2)
   }else{
    series++;score++;bump=.27;burst(it.x,it.y,10);beep(510,1150,.15);
    if(score===target)say('План есть! Теперь бы сохранить.',1.85,3);
    else if(series%4===0)say(pick(chatter.catch),1.8,2);
    else if(index===3)say('Беру на хранение. За щёку.',1.55)
   }
  }
  if(!it.miss&&!it.done&&it.y>line+.052){
   it.miss=true;if(!it.boot){series=0;if(toast<=0&&random()<.45)say(pick(chatter.miss))}
  }
 }
 items=items.filter(it=>!it.done&&it.y<.881);
}
function oval(x,y,rx,ry,col,angle=0){
 ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,2*PI);ctx.fill()
}
function path(d,fill,stroke,width=1){
 const p=new Path2D(d);if(fill){ctx.fillStyle=fill;ctx.fill(p)}
 if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
}
function star(cx,cy,r,col){
 ctx.save();ctx.translate(cx,cy);ctx.scale(r,r);
 path('M0 -1 Q.09 -.13 .76 0 Q.09 .13 0 1 Q-.1 .13 -.76 0 Q-.09 -.13 0 -1',col);ctx.restore()
}
function boot(x,y,size,a){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(size/50,size/50);
 path('M-16 -23 L9 -23 L9 3 Q27 2 24 16 Q23 23 14 23 L-14 23 Q-21 22 -18 13Z','#734269','#ffeec4',3);
 path('M-17 -20H10V-11H-17Z','#ffb9ab');path('M-17 16Q6 21 24 15',null,'#422842',3);
 star(-4,1,7,'#fff2bf');ctx.restore()
}
const colors=['#b58461','#efd2a5','#ffebc6','#fff9df'];
function fluff(x,y,rx,ry){
 const g=ctx.createRadialGradient(x-.26*rx,y-.4*ry,0,x,y,max(rx,ry)*1.12);
 g.addColorStop(0,colors[3]);g.addColorStop(.51,colors[2]);g.addColorStop(.8,colors[1]);g.addColorStop(1,colors[0]);
 oval(x,y,rx,ry,g);
 for(let j=0;j<18;j++){
  const a=j*2*PI/18;
  oval(x+rx*.84*cos(a),y+ry*.82*sin(a),rx*(.19+.04*cos(j*9)),ry*(.23+.03*sin(j*6)),g)
 }
 for(let j=0;j<20;j++){
  const a=j*2.4,r=Math.sqrt(j/20);
  ctx.strokeStyle=j%3?'#fff9e385':'#c6986d47';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.arc(x+rx*.86*r*cos(a),y+ry*.88*r*sin(a),1.85+cos(j),a,a+3.5);ctx.stroke()
 }
}
function scale(){return mode==='play'?min(lane/548,h/985):min(w/280,h/(mode==='intro'?565:710))}
function dizzyStars(elapsed){
 ctx.save();
 ctx.translate(0,-89);ctx.rotate(-.08);
 ctx.strokeStyle='#ffda8977';ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(0,0,58,14,0,0,2*PI);ctx.stroke();
 for(let i=0;i<4;i++){
  const a=elapsed*4+i*PI/2;
  ctx.save();ctx.translate(cos(a)*58,sin(a)*14);ctx.rotate(a*.8);
  const size=12+sin(a)*2;ctx.scale(size,size);
  path('M0 -1 L.27 -.36 L.96 -.31 L.44 .15 L.59 .81 L0 .47 L-.59 .81 L-.44 .15 L-.96 -.31 L-.27 -.36Z','#ffba26','#fff0ad',.13);
  ctx.restore()
 }
 ctx.restore()
}
function dog(){
 const play=mode==='play',s=scale(),px=w/2+(play?x*lane:0),py=h*(play?.86:.824),swing=sin(step),hop=4*abs(swing)+10*sin(bump/.27*PI)+13*sin(PI*pet/.65);
 ctx.save();ctx.translate(px,py);ctx.scale(s,s);oval(0,0,60,8,'#264e804f');
 // Hind paws move out of phase. The planted foot stays on the moon.
 for(let k of [-1,1]){
  const lift=max(0,k*swing),fx=k*(16+5*lift)+lean*16*cos(step)*k,fy=-10-21*lift;
  ctx.save();ctx.translate(14*k,-54-hop);
  ctx.rotate(-Math.atan2(fx-14*k,fy+54+hop));
  oval(0,(fy+54+hop)/2,15,(fy+54+hop)/2+6,'#163981');
  oval(-2,(fy+54+hop)/2,12,(fy+54+hop)/2+5,'#305cc4');oval(0,fy+50+hop,14,5,'#daa862');ctx.restore();
  fluff(fx,fy,15,11);if(lift>.5){oval(fx,fy+3,6,4,'#d6997d');for(let j of [-1,0,1])oval(fx+j*5,fy-3+abs(j)*1.7,1.9,2.4,'#c38d74')}
 }
 ctx.translate(0,-hop);ctx.rotate(lean*.1+swing*.045);
 ctx.save();ctx.translate(-22,-55);ctx.rotate(-.8+sin(clock*12)*.35);fluff(0,-21,12,23);ctx.restore();
 fluff(0,-58,30,19);
 const body='M-29 -124 Q-40 -98 -36 -61 Q-37 -45 0 -43 Q37 -45 36 -61 Q40 -98 29 -124Z';
 const g=ctx.createLinearGradient(-34,0,34,0);
 ['#122d80','#447be7','#2259bc','#0a2068'].forEach((col,i)=>g.addColorStop(i/3,col));
 path(body,g,'#162a6b',2);
 path('M-34 -58 Q0 -53 34 -58',null,'#f1cb85',5);
 path('M0 -59 L0 -103',null,'#123274',2);
 for(let k of [-1,1]){
  ctx.save();ctx.translate(k*30,-104);ctx.rotate(k*(-.32+.25*cos(step)*k)+(pet>0?k*-1.36:0));
  oval(0,11,15,24,'#0a2068');oval(-1,9,14,24,'#2859bf');
  path('M-13 18 Q0 26 13 18',null,'#86b7ff',2);
  path('M-13 25 Q0 32 13 25',null,'#ffce87',5);
  fluff(0,38,12,14);ctx.restore()
 }
 path('M-20 -91 H19 V-68 H-20Z','#162651','#d8b274',2.4);
 for(let j=0;j<3;j++)oval(j*11-12,-84,3,3,['#ff6243','#fddb87','#78eedc'][j]);
 path('M-13 -75H12',null,'#ffdc97',3);
 oval(0,-111,48,13,'#152651');oval(0,-115,48,14,'#daa862');oval(0,-119,47,14,'#ffeac9');
 const dizzy=play&&stun>0,elapsed=stunDuration-stun;
 ctx.translate(lean*5,-163);ctx.rotate(dizzy?.22*cos(elapsed*7):-.08*swing+.07*sin(clock*2.7));
 const glass=ctx.createLinearGradient(-70,0,75,0);
 glass.addColorStop(0,'#8dc3ec');glass.addColorStop(.24,'#293a69');glass.addColorStop(.75,'#1c2a52');glass.addColorStop(1,'#659adf');
 oval(0,0,79,69,'#3763a6');oval(0,0,77,67,'#ffdaa0');oval(0,0,74.5,65,glass);
 ctx.drawImage(dizzy?dizzyHead:head,-70,-50,140,105);
 path('M-58 -30 Q-40 -58 -10 -58',null,'#fff7e2bb',4);
 path('M35 52 Q57 42 65 21',null,'#fbedd59c',2);
 if(dizzy){
  dizzyStars(elapsed);
  if(elapsed<.46){
   const t=elapsed/.46;
   ctx.globalAlpha=1-t*t;
   boot(5+100*t,-82-55*sin(t*PI)+50*t,46,.3+t*4);
  }
 }
 else if(mode==='end'&&score>=target)ctx.drawImage(fruit,-19,-100+2*sin(clock*4),38,38);
 ctx.restore()
}
function drawUfo(u){
 const cx=w/2+u.x*lane,cy=h*.31,r=lane*.154;
 ctx.save();ctx.translate(cx,cy);
 const urgent=u.age>1.45,ink=urgent?'#ff8259':'#ffce6b';
 const grad=ctx.createLinearGradient(0,0,0,h*.55);
 grad.addColorStop(0,ink+'8a');grad.addColorStop(1,ink+'33');
 ctx.beginPath();ctx.moveTo(-.44*r,0);ctx.lineTo(-r,h*.555);ctx.lineTo(r,h*.555);ctx.lineTo(.44*r,0);
 ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();
 oval(0,h*.55,r,.011*h,ink+'8a');
 ctx.scale(r/62,r/62);
 ctx.translate(0,sin(u.age*6)*4);
 oval(0,-9,32,28,'#94ece3');oval(0,-10,28,25,'#2e6687');
 oval(0,-17,14,13,'#b3df82');oval(-5,-17,3,5,'#182a3e',-.4);oval(5,-17,3,5,'#182a3e',.4);
 oval(0,0,51,14,'#f8bb56');oval(0,-3,50,12,'#dc4931');
 for(let i=-2;i<=2;i++)oval(i*18,-3,4,4,sin(clock*10+i)>0?'#ffeca7':'#9c2735');
 ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='#fffbdd';ctx.beginPath();
 ctx.arc(0,0,56,-PI/2,-PI/2+2*PI*clamp(1-u.age/2.1,0,1));ctx.stroke();
 ctx.restore()
}
const flakes=Array.from({length:110},()=>[random(),random(),random()]);
function draw(){
 ctx.clearRect(0,0,w,h);
 for(let [a,b,r] of flakes){
  const px=a*w,py=b*.735*h;
  const rad=.6+r*.7+sin(clock*2+a*33)*.43;oval(px,py,rad,rad,'#fffbeeb3');
 }
 for(let i=0;i<14;i++)star(w/2+((i%2?1:-1)*(.35+.13*abs(sin(i*24))))*lane,(.07+.46*abs(sin(i*61.5)))*h,(.006+.004*cos(i+clock*3))*h,'#ffde8a');
 if(mode==='play'&&saucer)drawUfo(saucer);
 if(mode==='play'&&wave>0){
  ctx.save();ctx.strokeStyle='#fff0c1';ctx.lineWidth=3;ctx.globalAlpha=wave/.58;
  for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(w/2+x*lane,.86*h-161*scale(),lane*(.58-wave+i*.05)*2,0,2*PI);ctx.stroke()}
  ctx.restore()
 }
 if(mode==='play')for(const it of items){
  let xx=w/2+lane*it.x,yy=h*it.y,r=min(lane*.12,h*.062);
  ctx.save();ctx.globalAlpha=clamp((it.y-.125)*16,0,1);
  if(it.boot)boot(xx,yy,r*.94,clock*2+it.angle);
  else{ctx.save();ctx.translate(xx,yy);ctx.rotate(.33*sin(clock*4+it.angle));ctx.drawImage(fruit,-r/2,-r/2,r,r);ctx.restore()}
  ctx.restore()
 }
 dog();
 for(let p of particles)star(w/2+p.x*lane,p.y*h,min(1,p.life*3)*lane*.018,p.color)
}
let last=0;
function frame(now){
 const dt=min(.2,(now-last)/1000);last=now;
 clock+=dt;pet=max(0,pet-dt);bump=max(0,bump-dt);
 if(mode==='play'){
  let delta=dt;
  while(delta>0&&mode==='play'){tick(min(.025,delta));delta-=.025}
  stats()
 }
 else step+=dt*(pet?12:5.7);
 if(quip>0&&(quip-=dt)<=0)$('quip').hidden=true;
 if(toast>0&&(toast-=dt)<=0)$('toast').hidden=true;
 for(let p of particles){p.x+=p.v*dt;p.y+=p.vy*dt;p.vy+=dt;p.life-=dt}
 particles=particles.filter(p=>p.life>0);draw();requestAnimationFrame(frame)
}
Promise.all([head.decode(),dizzyHead.decode(),fruit.decode()]).then(()=>{start.disabled=false;requestAnimationFrame(frame)}).catch(()=>{start.textContent='Обновить';start.onclick=()=>location.reload();start.disabled=false})
