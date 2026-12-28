'use strict';
const $=id=>document.getElementById(id);
const c=$('scene'),ctx=c.getContext('2d'), stage=$('stage'), start=$('start');
const head=new Image(),fruit=new Image();
head.src='brun.webp';fruit.src='mandarin.svg';
const {sin,cos,PI,abs,min,max,random}=Math;
const clamp=(v,l,h)=>min(h,max(l,v));
let w,h,lane,x=0,goal=0,dir=0,clock=0,step=0,lean=0,mode='intro',time=0,score=0,series=0,best=0;
let items=[],particles=[],next=0,index=0,bump=0,hat=0,toast=0,pet=0,audio,sound=true;
try{best=Number(localStorage.brunBest)||0}catch{}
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
function screen(s){
 mode=s;stage.dataset.mode=s;dir=0;goal=x;
 $('intro').hidden=s!=='intro'; $('hud').hidden=$('controls').hidden=s!=='play';
 $('letter').hidden=s!=='end'&&s!=='pause';start.hidden=s==='play';
 $('toast').hidden=true;toast=0;
 start.textContent=s==='pause'?'Идём дальше!':s==='end'?'Ещё разок!':'Лапки в ход!';
}
function say(s,sec=1.1){$('toast').textContent=s;$('toast').hidden=false;toast=sec}
function stats(){$('score').textContent=score+' / 7';$('timer').textContent=Math.ceil(max(0,27-time))}
function begin(){
 beep(280,690);start.blur();
 if(mode==='pause'){screen('play');return}
 items=[];particles=[];x=time=next=score=series=index=hat=pet=bump=0;
 screen('play');stats();say('Лови макушкой!',1.4)
}
start.onclick=begin;
function pause(){
 if(mode!=='play')return;
 screen('pause');$('rank').textContent='ПЕРЕРЫВ';$('greet').textContent='Грею лапки';
 $('words').innerText='Время остановилось.\nМандарины тоже.';$('record').textContent='Собрано '+score+' из 7';
}
$('pause').onclick=pause;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',()=>{dir=0;if(mode==='play')pause()});
function finish(){
 const win=score>=7;
 best=max(score,best);try{localStorage.brunBest=best}catch{}
 screen('end');items=[];hat=0;lean=0;
 $('rank').textContent=win?(score>=14?'ДВА ЯЩИКА СЧАСТЬЯ':'ПЛАН ВЫПОЛНЕН!'):'НОВОГОДНЯЯ ПОЧТА';
 $('greet').innerText='С Новым годом,\nПолина!';
 $('words').innerText=win?'Все мандарины тебе. А мне бы\nместечко рядом под пледом.\nТвой Брун Бруныч':'Поймал сколько смог. Остальные\nукатились под диван. Люблю тебя!\nТвой Брун Бруныч';
 $('record').textContent='Собрано за игру — '+score+'   •   Рекорд — '+best;
 beep(280,win?1100:480,.4);
 burst(-.34,.59,win?35:10);burst(.34,.59,win?35:10);
}
const help=$('controls').querySelector('span');
if(matchMedia('(pointer:fine)').matches)help.innerHTML='Управляй мышью<br>или стрелками';
function point(e){
 goal=clamp((e.clientX-w/2)/lane,-.4,.4);
}
stage.addEventListener('pointerdown',e=>{
 const button=e.target.closest('button');
 if(button){
  if(button.dataset.dir){dir=+button.dataset.dir;button.setPointerCapture(e.pointerId)}
  return;
 }
 if(mode==='play'){dir=0;stage.setPointerCapture(e.pointerId);point(e)}
 else if(abs(e.clientX-w/2)<h*.16&&e.clientY>h*.43&&e.clientY<h*.85){
  pet=.65;beep(440,160,.12,'triangle');burst(0,.56,14)
 }
});
stage.addEventListener('pointermove',e=>{
 if(mode==='play'&&!dir&&!e.target.closest('button')&&(e.pointerType==='mouse'||e.buttons))point(e);
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,()=>{dir=0});
for(const b of document.querySelectorAll('[data-dir]'))b.onclick=e=>{if(!e.detail)goal=clamp(goal+.16*Number(b.dataset.dir),-.4,.4)};
document.addEventListener('keydown',e=>{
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
function spawn(){
 let boot=index%4===2||index>12&&index%7===1;
 let pos=index===0?0:(random()-.5)*.78;
 if(items.length&&abs(pos-items.at(-1).x)<.17)pos+=pos>0?-.29:.29;
 items.push({x:pos,y:-.04,boot,angle:random()*3,speed:.28+.14*time/27});
 next+=.91-time*.009;index++;
}
function tick(dt){
 time+=dt;if(time>=27){finish();return}
 if(dir)goal=clamp(x+dir*dt*.94,-.4,.4);
 const dx=clamp(goal-x,-dt*1.35,dt*1.35);
 x+=dx;lean+=(clamp(dx/(dt||1),-1,1)-lean)*min(1,dt*12);
 step+=abs(dx)*20+dt*4;
 if(time>=next&&time<25.55)spawn();
 for(const it of items){
  it.y+=dt*it.speed;
  const line=.86-205*scale()/h;
  if(!it.miss&&it.y>=line-.024&&it.y<=line+.052&&abs(it.x-x)<(it.boot?47:61)*scale()/lane+.025){
   it.done=true;
   if(it.boot){
    hat=1.1;series=0;beep(260,63,.26,'triangle');
    say(score?'Валенок наделся! −1':'Я теперь в шапке!');
    score=max(0,score-1)
   }else{
    series++;score++;bump=.27;burst(it.x,it.y,12);beep(510,1150,.15);
    if(score===7)say('План выполнен! Ловим ещё?',1.65);
    else if(series%4===0)say('Вот это причёска!');
    else if(score===1)say('Первый пошёл!',.8)
   }
  }
  if(it.y>line+.052)it.miss=true;
 }
 items=items.filter(it=>!it.done&&it.y<.886);
 stats();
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
function scale(){return mode==='play'?min(lane/505,h/925):min(w/280,h/(mode==='intro'?548:655))}
function dog(){
 const play=mode==='play',s=scale(),px=w/2+(play?x*lane:0),py=h*(play?.86:.824),swing=sin(step),hop=4*abs(swing)+10*sin(bump/.27*PI)+13*sin(PI*pet/.65);
 ctx.save();ctx.translate(px,py);ctx.scale(s,s);oval(0,0,60,8,'#264e804f');
 // Hind paws move out of phase. The planted foot stays on the snow.
 for(let k of [-1,1]){
  const lift=max(0,k*swing),fx=k*(16+5*lift)+lean*16*cos(step)*k,fy=-10-21*lift;
  ctx.save();ctx.translate(14*k,-54-hop);
  ctx.rotate(-Math.atan2(fx-14*k,fy+54+hop));
  fluff(0,(fy+54+hop)/2,12,(fy+54+hop)/2+5);ctx.restore();
  fluff(fx,fy,15,11);if(lift>.5){oval(fx,fy+3,6,4,'#d6997d');for(let j of [-1,0,1])oval(fx+j*5,fy-3+abs(j)*1.7,1.9,2.4,'#c38d74')}
 }
 ctx.translate(0,-hop);ctx.rotate(lean*.1+swing*.045);
 ctx.save();ctx.translate(-22,-55);ctx.rotate(-.8+sin(clock*12)*.35);fluff(0,-21,12,23);ctx.restore();
 fluff(0,-58,30,19);
 const body='M-26 -124 Q-34 -111 -34 -64 Q-37 -45 0 -46 Q36 -45 34 -64 Q34 -110 26 -124Z';
 const red='#cd3829',pink='#ffb9a2';
 path(body,pink,'#a85e3b',1.8);
 ctx.save();ctx.clip(new Path2D(body));
 for(let j=-119;j<-49;j+=18)path('M-40 '+j+'q40 14 80 0',null,red,9);
 const shade=ctx.createLinearGradient(-34,0,34,0);shade.addColorStop(0,'#651a1266');shade.addColorStop(.5,'#fff7c410');shade.addColorStop(1,'#651a1255');ctx.fillStyle=shade;ctx.fillRect(-35,-125,70,80);
 for(let j=-32;j<34;j+=3){ctx.fillStyle='#ffedde37';ctx.fillRect(j,-125,1,80)}
 ctx.restore();
 for(let k of [-1,1]){
  ctx.save();ctx.translate(k*27,-110);ctx.rotate(k*(-.32+.22*cos(step)*k)+(pet>0?k*-1.36:0));
  oval(0,8,13,22,red);oval(0,20,13,9,pink);fluff(0,34,12,17);ctx.restore()
 }
 oval(0,-110,34,13,'#9b251a');oval(-1,-114,35,13,'#e34529');
 oval(0,-96,8,9,'#a55b24');oval(0,-97,7,8,'#ffc549');star(-1,-98,5,'#fff9ce');
 ctx.translate(lean*5,-157);ctx.rotate(-.09*swing+.07*sin(clock*2.7)+(hat?.19:0));
 ctx.drawImage(head,-72,-54,144,108);
 if(hat>0)boot(5,-65,46,.3);
 else if(mode==='intro'||mode==='end'&&score>=7)ctx.drawImage(fruit,-19,-83+2*sin(clock*4),38,38);
 ctx.restore()
}
const flakes=Array.from({length:110},()=>[random(),random(),random()]);
function draw(){
 ctx.clearRect(0,0,w,h);
 for(let [a,b,r] of flakes){
  const px=a*w+sin(clock*.65+b*40)*13,py=((b+clock*(.019+r*.052))%1)*h;
  oval(px,py,.55+r*1.55,.55+r*1.55,'#fffbee94');
 }
 for(let i=0;i<14;i++)star(w/2+((i%2?1:-1)*(.35+.13*abs(sin(i*24))))*lane,(.07+.46*abs(sin(i*61.5)))*h,(.006+.004*cos(i+clock*3))*h,'#ffde8a');
 if(mode==='play')for(const it of items){
  let xx=w/2+lane*it.x,yy=h*it.y,r=min(lane*.12,h*.062);
  if(it.boot)boot(xx,yy,r*.94,clock*2+it.angle);
  else{ctx.save();ctx.translate(xx,yy);ctx.rotate(.33*sin(clock*4+it.angle));ctx.drawImage(fruit,-r/2,-r/2,r,r);ctx.restore()}
 }
 dog();
 for(let p of particles)star(w/2+p.x*lane,p.y*h,min(1,p.life*3)*lane*.018,p.color)
}
let last=0;
function frame(now){
 const dt=min(.2,(now-last)/1000);last=now;
 clock+=dt;pet=max(0,pet-dt);bump=max(0,bump-dt);hat=max(0,hat-dt);
 if(mode==='play')tick(dt);
 else step+=dt*(pet?12:5.7);
 if(toast>0&&(toast-=dt)<=0)$('toast').hidden=true;
 for(let p of particles){p.x+=p.v*dt;p.y+=p.vy*dt;p.vy+=dt;p.life-=dt}
 particles=particles.filter(p=>p.life>0);draw();requestAnimationFrame(frame)
}
Promise.all([head.decode(),fruit.decode()]).then(()=>{start.disabled=false;requestAnimationFrame(frame)}).catch(()=>{start.textContent='Обновить';start.onclick=()=>location.reload();start.disabled=false})
