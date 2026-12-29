import {T,V,clamp,District,group} from './geo.js';
import {walkP as P,walkF as F,start,finish,hWalk,area,line} from './route.js';
import {dolly,film} from './camera.js';
import {materials} from './surfaces.js';
import {horizon} from './horizon.js';
import {street} from './street.js';
import {nightLighting} from './night.js';
import {watch} from './clock.js';
import {ride} from './ride.js';
import {pedestrians} from './brt.js';
import {workshop} from './skater.js';
import {city} from './architecture.js';
import {botany} from './botany.js';
import {streetLife} from './traffic.js';
import {campus} from './campus.js';
import {hud} from './radar.js';

const $=id=>document.getElementById(id);
const stages=[];
window.addEventListener('error',event=>{if(event.error)fail(event.error)});
const phase=async text=>{
  stages.push([text,Math.round(performance.now())]);
  $('phase').textContent=text;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
};
function fail(e){
  $('fatal').hidden=false;
  $('fatal').textContent='画面初始化失败。请通过本项目的本机网址，在支持 WebGL 2 的 Chrome 或 Edge 中打开。 '+String(e.message||e);
  console.error(e);
}
window.addEventListener('unhandledrejection',e=>fail(e.reason));
async function startGame(){
  const settings=new URLSearchParams(location.search);
  const compact=settings.get('quality')==='lite'||(matchMedia('(pointer:coarse)').matches&&settings.get('quality')!=='high');
  for(const a of document.querySelectorAll('a[data-line]')){
    const key=a.dataset.line,url=new URL(location.href);
    url.searchParams.set('line',key);a.href=url.href;
    if(key===line){a.setAttribute('aria-current','page');a.removeAttribute('href')}
  }
  $('dist').textContent=(finish/1000).toFixed(2);
  $('via').textContent=line==='high'?'凤山路 · 南广路 · 文卫路':'五一路 · 文卫路';
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.info.autoReset=false;
  const el=renderer.domElement;
  el.tabIndex=0;el.setAttribute('aria-label','镇雄骑行');$('stage').append(el);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.093,compact?3510:5360);
  const batch=new District(scene);
  let pipeline;
  function resize(){
    const ratio=Math.min(devicePixelRatio,compact?1:1.35,Math.sqrt((compact?1450000:3600000)/(innerWidth*innerHeight)));
    renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();pipeline?.resize();
  }
  resize();window.addEventListener('resize',resize);
  await phase('生成砂石与路面');
  const m=materials(compact);
  await phase('计算镇雄日照与天空');
  const clock=watch(),sky=horizon(scene,renderer,m,compact,clock.sample());pipeline=film(renderer,compact);
  await phase('铺设山城街道与骑行道');
  const streetLights=street(scene,batch,m);
  await phase('布置校门、商铺与行人');
  const blocks=city(scene,batch,m),people=pedestrians(scene,batch,m),gates=campus(scene,batch,m,compact);
  await phase('种植行道树');
  const wind=botany(scene,batch,m,compact),traffic=streetLife(scene,m);
  const hero=workshop(m)(scene),draw=hud();
  const night=nightLighting(scene,batch,m,compact);
  batch.flush();
  const controls=ride(el,clock),q=controls.state,place=dolly(camera);
  let last=performance.now(),frame=0,calls=0,triangles=0;
  function update(now){
    const dt=clamp((now-last)/1000,0,.12);
    last=now;controls.step(dt);
    const cut=q.cut;
    place(q,q.paused?0:dt,cut);
    const light=clock.sample();
    streetLights(light);blocks(light);people(q,light);gates(light);wind(q.elapsed);
    hero.show(q.view!==3||!q.trick);hero.pose(q,light.lamps);
    const cars=traffic(q,controls.message,light);
    draw(q,light);
    controls.audio.update(camera,cars,light);
    night.update(q,camera,cars,light);
    batch.cull(camera);
    renderer.info.reset();
    const focal=P(q.travel,q.off,hWalk).addScaledVector(F(q.travel),q.dir*8);
    sky.update(camera,focal,q.elapsed,cut,q,light);
    pipeline.render(scene,camera,q.speed,cut);q.cut=false;
    calls=renderer.info.render.calls;triangles=renderer.info.render.triangles;frame++;
    if(frame===1){
      document.body.dataset.mode='intro';
      stages.push(['第一帧',Math.round(performance.now())]);
      window.__ride={stages,get pose(){return hero.info},get lighting(){return {...night.info}},get audio(){return controls.audio.read()},get time(){return clock.sample()},
        audioStream:()=>controls.audio.stream(),
        get state(){
        return {...q,len:finish-start,start,finish,frame,drawCalls:calls,triangles,
          position:P(q.travel,q.off,hWalk+q.jump).toArray(),camera:camera.position.toArray(),
          instances:batch.n,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
          quality:compact?'lite':'high'};
      }};
    }
    requestAnimationFrame(update);
  }
  await phase('检查轮组与镜头');
  last=performance.now();requestAnimationFrame(update);
}
startGame().catch(fail);
