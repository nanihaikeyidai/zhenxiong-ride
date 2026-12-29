import {PI,TAU,smooth,clamp,damp} from './geo.js';
import {acoustics} from './sound.js';
import {finish,bend,grade,stops} from './route.js';
import {fmt} from './radar.js';
const $=id=>document.getElementById(id);
const peak=100/3.6,hopDuration=.91;
const alias={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD',ShiftRight:'ShiftLeft',Escape:'KeyP'};
export function ride(el,clock){
 const held=new Set(),q={sound:true,seq:0},panel=$('panel');
 let notify,run=-1,drag=null;
 function message(t){
   clearTimeout(notify);$('toast').textContent=t;$('toast').classList.add('on');
   notify=setTimeout(()=>$('toast').classList.remove('on'),1750);
 }
 const audio=acoustics(q,message);
 function init(play){
   held.clear();q.seq++;
   Object.assign(q,{travel:0,dir:1,off:0,vel:0,speed:0,roll:0,elapsed:0,drive:0,pedal:0,press:0,tuck:0,slide:0,
     jump:0,vy:0,ollie:0,landing:0,air:0,spin:0,spinDir:1,trick:false,tricks:0,lean:0,brake:false,cruise:false,view:0,
     orbit:0,pitch:0,zoom:1,cut:true,paused:false,playing:play,finished:false,top:0});
   panel.classList.remove('arrived');panel.hidden=true;document.body.classList.remove('clean');
   if(play){document.body.dataset.mode='play';audio.enable();message('镇雄一中　·　前往四中')}
   else audio.gate();
 }
 init(false);
 function pause(kind){
   held.clear();q.paused=true;panel.hidden=false;audio.gate();
   $('panelTitle').textContent=kind||'暂停骑行';
   $('keys').hidden=q.finished;$('note').hidden=q.finished;
   $('resume').textContent=q.finished?'重新骑行':!q.playing?'返回':'继续骑行';
   $('summary').textContent=q.finished?(q.roll/1000).toFixed(2)+' km　 /　'+fmt(q.elapsed)+'　 /　极速 '+Math.round(q.top*3.6)+' km/h　 /　'+q.tricks+' 次转体':'';
 }
 function resume(){
   if(q.finished){init(true);return}
   panel.hidden=true;q.paused=false;q.cut=true;audio.gate();
 }
 $('resume').onclick=resume;
 function act(key){
   if(key==='KeyH'||key==='KeyP'){if(q.paused)resume();else pause(key==='KeyH'?'操作指引':'暂停骑行');return}
   if(key==='KeyM'){q.sound=!q.sound;audio.enable();audio.gate();message(q.sound?'声音开启':'静音');return}
   if(key==='KeyT'){message(clock.next().name);q.cut=true;return}
   if(key==='KeyF'){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.())?.catch(()=>message('请使用浏览器全屏'));return}
   if(key==='KeyR'){init(true);return}
   if(q.paused){if(key==='Enter')resume();return}
   if(!q.playing){
     if(key==='Enter'||key==='KeyW'||key==='KeyE'||key==='KeyC'||key==='Space'||key==='KeyX')init(true);
     else return;
   }
   if(key==='KeyC'){
     q.view=(q.view+1)%4;q.orbit=q.pitch=0;q.zoom=1;q.cut=true;
     message(['追随视角','低机位','侧后方','第一人称'][q.view]);return;
   }
   if(key==='KeyI'){document.body.classList.toggle('clean');return}
   if(key==='KeyE'){q.cruise=!q.cruise;message(q.cruise?'巡航 32 km/h　·　刹车退出':'巡航关闭')}
   if(key==='KeyS')q.cruise=false;
   if(key==='KeyB')audio.bell();
   if(key==='KeyU'&&!q.jump&&!q.ollie){
     if((q.travel<2&&q.dir===1)||(q.travel>finish-2&&q.dir===-1)){message('已在路线端点');return}
     q.dir*=-1;q.speed=0;q.orbit=0;q.cut=true;message(q.dir===1?'前往镇雄四中':'返回镇雄一中');
   }
   if(key==='Space'||key==='KeyX'){
     if(!q.jump&&!q.ollie&&q.landing<.38){
       q.spinAt=0;q.ollie=.138;q.trick=key==='KeyX';q.spinDir=held.has('KeyD')?-1:1;
     }else if(key==='KeyX'&&q.air<.31&&!q.trick){q.trick=true;q.spinAt=q.air}
   }
   held.add(key);
 }
 const keys='Enter KeyW KeyS KeyA KeyD KeyC KeyM KeyF KeyP KeyI KeyR KeyB KeyU KeyH KeyT KeyX KeyE Space ShiftLeft'.split(' ');
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||e.ctrlKey||e.code==='Enter'&&document.activeElement?.matches('a[href]'))return;
   if(document.activeElement===$('route')&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();$('route').click();$('route').blur();return}
   const k=alias[e.code]||e.code;if(!keys.includes(k))return;
   e.preventDefault();if(!e.repeat)act(k);
 });
 window.addEventListener('keyup',e=>held.delete(alias[e.code]||e.code));
 function blur(){held.clear();drag=null;if(q.playing&&!q.paused)pause()}
 window.addEventListener('blur',blur);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();audio.gate()});
 for(const b of document.querySelectorAll('[data-key]')){
   const k=b.dataset.key;
   if(b.closest('#touch')){
     b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('down');act(k)};
     b.onlostpointercapture=()=>{held.delete(k);b.classList.remove('down')};
   }else b.onclick=()=>{
     if(b.closest('#keys')){resume();if(!q.playing)init(true);if(k==='KeyP')return}
     act(k);setTimeout(()=>held.delete(k),420);
   };
 }
 for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>{clock.select(+b.dataset.time);q.cut=true};
 el.onpointerdown=e=>{if(q.paused)return;el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,q.orbit,q.pitch]};
 el.onpointermove=e=>{if(!drag)return;q.orbit=drag[2]+(e.clientX-drag[0])*.007;q.pitch=clamp(drag[3]+(e.clientY-drag[1])*.003,-.21,.64)};
 el.onlostpointercapture=()=>{drag=null};
 el.ondblclick=()=>{q.orbit=q.pitch=0;q.zoom=1};
 el.onwheel=e=>{e.preventDefault();q.zoom=clamp(q.zoom+e.deltaY*.0009,.64,1.67)};
 function physics(dt){
    const down=k=>held.has(k),s=q.travel,dir=q.dir;
    const w=down('KeyW'),brake=down('KeyS')&&!q.jump,steer=Number(down('KeyD'))-Number(down('KeyA'));
    q.brake=brake;q.elapsed+=dt;
    const p=down('ShiftLeft'),drive=!brake&&!q.jump&&(w||q.cruise&&q.speed<8.895);
    q.drive=damp(q.drive,drive?1:0,drive?9:13,dt);
    q.press=damp(q.press,p?1:0,7,dt);
    q.slide=damp(q.slide,brake&&q.speed>6?.78:0,9,dt);
    q.tuck=damp(q.tuck,clamp(.32*q.press+.73*smooth(8,peak,q.speed)),6,dt);
    const v=q.speed,slope=grade(s)*dir;
    const drag=Math.max(.035,.265+.00149*v*v+5.4*slope);
    const accel=brake?-10.4:drive?(w?4.44-v*.057:clamp((8.89-v)*4,0,3.15)+drag):0;
    q.speed=clamp(v+(q.jump?-.12:accel-drag)*dt,0,peak);q.top=Math.max(q.speed,q.top);
    if(q.drive>.007)q.pedal+=dt*(3.1+Math.min(6.87,v*.52)+2.75*v/peak)*q.drive;
    const steering=steer*(p?3.94:2.43)*smooth(0,2.3,v);
    q.vel=damp(q.vel,steering,q.jump?2:8,dt);
    q.off=clamp(q.off+q.vel*dir*dt,-1.02,1.1);
    const turn=clamp(bend(s+dir*4.5,6)*dir*v*v/12,-.71,.71);
    q.lean=damp(q.lean,clamp(steer*(.53+.47*q.press)*smooth(.1,3,v)+turn,-1,1),6.6,dt);
    const delta=Math.min(q.speed*dt,dir>0?finish-s:s);
    q.roll+=delta;q.travel=clamp(s+delta*dir,0,finish);
    q.landing=Math.max(0,q.landing-dt*3.6);
    if(q.ollie>0){
       q.ollie=Math.max(0,q.ollie-dt);
       if(!q.ollie){q.air=.001;q.spinAt=0;audio.hit('swipe',.19,1.24)}
    }
    if(q.air>0){
       q.air+=dt/hopDuration;
       q.jump=4*1.13*q.air*(1-q.air);q.vy=4*1.13*(1-2*q.air)/hopDuration;
       if(q.trick)q.spin=smooth(q.spinAt,.99,q.air);
       if(q.air>=1){
          if(q.trick){q.tricks++;message('360°　·　平稳落地')}
          q.air=q.spin=q.jump=q.vy=0;q.trick=false;q.landing=1;audio.hit('touch',.46,.92);
       }
    }
    for(const st of stops)if(st.s>0&&st.s<finish&&(s-st.s)*dir<0&&(q.travel-st.s)*dir>=0)message(st.name+(dir===1?'　·　前往四中':'　·　返回一中'));
    if(dir===1?q.travel>=finish:q.travel<=0){
       Object.assign(q,{finished:true,playing:false,speed:0,view:0,cut:true,lean:0,spin:0,jump:0,air:0,trick:false,ollie:0,press:0,tuck:0,drive:0});panel.classList.add('arrived');document.body.classList.remove('clean');pause(dir>0?'抵达镇雄四中':'回到镇雄一中');
    }
 }
 function step(dt){
   if(!q.playing||q.paused)return;
   if(!drag){q.orbit=damp(q.orbit,0,2.6,dt);q.pitch=damp(q.pitch,0,2.6,dt)}
   if(q.speed<.08&&!q.cruise&&!held.has('KeyW')&&q.elapsed>2&&run!==q.seq){message('按住 W 踩踏　·　E 开启巡航');run=q.seq}
   while(dt>0&&!q.finished){const d=Math.min(1/90,dt);physics(d);dt-=d}
 }
 return {step,state:q,audio,message};
}
