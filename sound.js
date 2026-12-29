import {V,PI,TAU,abs,min,max,sin,cos,mix,clamp,smooth} from './geo.js';
import {walkR,walkP,walkF,localStation,hWalk,park} from './route.js';
const bank='air clack coach engine grip palms slide street swipe tires touch'.split(' '),peak=100/3.6;
const tune=(param,value,time,tc=.064)=>param.setTargetAtTime(value,time,tc);
const round=n=>+n.toFixed(5);
export function acoustics(q,onError){
  let ac,master,limiter,meter,wave,capture,bus,armed=false,active=false;
  let frames=0,warned=false,lastJoint=-1,lastSlide=0,cry=12,prior=-1;
  const clips={},loops={},cars=new Map(),eventCount={};
  let status={},state='idle',loaded=0;
  // Prefetch only local data. Browser audio always starts on a user gesture.
  const packets=bank.map(name=>fetch(new URL('./sfx/'+name+'.wav',import.meta.url))
    .then(res=>{if(!res.ok)throw Error('Missing '+name);return res.arrayBuffer()})
    .then(data=>({name,data})).catch(error=>({name,error})));
  function connect(target,gain=0){
    const g=ac.createGain(),pan=ac.createStereoPanner();
    g.gain.value=gain;g.connect(pan).connect(target);
    return {gain:g.gain,pan:pan.pan,node:g};
  }
  function loop(name,seed=0,cut=10500){
    const {gain,pan,node}=connect(bus),src=ac.createBufferSource(),tone=ac.createBiquadFilter();
    src.buffer=clips[name];src.loop=true;tone.type='lowpass';tone.frequency.value=cut;tone.Q.value=-.8;
    src.connect(tone).connect(node);src.start(0,src.buffer.duration*(seed%1));
    return {src,gain,pan,frequency:tone.frequency,rate:src.playbackRate};
  }
  function play(voice,level,rate=1,pan=0,freq=9000,tc=.069){
    const t=ac.currentTime;
    tune(voice.gain,level,t,tc);tune(voice.pan,clamp(pan,-.96,.96),t,.072);
    tune(voice.rate,rate,t,.083);tune(voice.frequency,freq,t,.092);
  }
  function hit(name,amp=.36,rate=1,pan=0,delay=0){
    if(!q.sound||q.paused||!q.playing||document.hidden||!active||!clips[name])return;
    const {node,pan:p}=connect(bus,amp),src=ac.createBufferSource();
    src.buffer=clips[name];src.playbackRate.value=rate;
    p.value=clamp(pan,-.94,.94);src.connect(node);src.start(ac.currentTime+delay);
    src.onended=()=>{src.disconnect();node.disconnect()};
    eventCount[name]=(eventCount[name]||0)+1;
  }
  function gate(){
    if(!ac)return;
    tune(master.gain,q.sound&&q.playing&&!q.paused&&!document.hidden&&active?.882:0,ac.currentTime,.029);
  }
  async function enable(){
    if(!q.sound)return;
    try{
      if(!ac){
        ac=new AudioContext({latencyHint:'interactive'});
        bus=ac.createGain();limiter=ac.createDynamicsCompressor();master=ac.createGain();
        limiter.threshold.value=-11;limiter.knee.value=9;limiter.ratio.value=5.1;
        limiter.attack.value=.003;limiter.release.value=.15;
        master.gain.value=0;meter=ac.createAnalyser();meter.fftSize=2048;wave=new Float32Array(meter.fftSize);
        bus.connect(limiter).connect(master).connect(meter).connect(ac.destination);
      }
      if(ac.state!=='running')ac.resume().catch(()=>{});
      if(!armed){
        armed=true;state='loading';
        await Promise.all(packets.map(async p=>{
          const {name,data,error}=await p;if(error)throw error;
          clips[name]=await ac.decodeAudioData(data);loaded++;
        }));
        for(const name of ['tires','air','palms','street','slide','grip'])loops[name]=loop(name);
        active=true;state='ready';
      }
      gate();
    }catch(error){
      state='error';
      if(!warned){warned=true;console.warn('声音资源加载失败',error);onError?.('声音暂不可用，仍可继续骑行')}
    }
  }
  function traffic(candidates,p,right,vel,night){
    const nearby=[];
    for(const car of candidates){
      if(!car.obj.visible)continue;
      const delta=car.obj.position.clone().sub(p),d=delta.length();
      if(d>87)continue;
      delta.divideScalar(max(.1,d));
      const approach=vel.clone().sub(car.velocity3).dot(delta);
      const pan=delta.dot(right),doppler=343/(343-clamp(approach,-54,54));
      nearby.push({d,id:car.id,pan,approach,doppler,bus:car.bus,v:car.velocity});
    }
    nearby.sort((a,b)=>a.d-b.d);nearby.length=min(4,nearby.length);
    const ids=new Set(nearby.map(a=>a.id));
    const t=ac.currentTime;
    for(const [id,pair] of cars)if(!ids.has(id)){
      if(pair.fade===null){
        tune(pair.low.gain,0,t,.051);tune(pair.high.gain,0,t,.039);pair.fade=t;
      }else if(t-pair.fade>.34){
        for(const voice of [pair.low,pair.high])voice.src.stop();
        cars.delete(id);
      }
    }
    let energy=0;
    for(const a of nearby){
      const {id,d,pan,doppler,v}=a;
      if(!cars.has(id))cars.set(id,{low:loop(a.bus?'coach':'engine',id*.3137),high:loop('tires',id*.175),fade:null});
      const pair=cars.get(id);pair.fade=null;
      const tone=.9+.08*sin(id*231)+.01*(v-9);
      const level=(a.bus?.39:.289)*Math.pow(9/max(7,d),1.41)*(1-smooth(44,87,d))*(1-night*.12);
      const tire=level*(.37+.031*v),freq=1100+5380*Math.exp(-d/27);
      play(pair.low,level,tone*doppler,pan*.89,freq,.056);
      play(pair.high,tire,(.83+v*.017)*doppler,pan*.99,freq*1.35,.044);
      energy+=level+tire;
    }
    const a=nearby[0];
    return {cars:nearby.length,carLevel:round(energy),closest:a?{id:a.id,range:round(a.d),pan:round(a.pan),
      approach:round(a.approach),doppler:round(a.doppler),bus:a.bus}:null};
  }
  function update(camera,vehicles,light){
    if(!active)return;
    if(prior!==q.seq){prior=q.seq;lastJoint=-1;cry=q.elapsed+10.3;lastSlide=0}
    if(!q.sound||!q.playing||q.paused||document.hidden)return;
    const v=q.speed,u=clamp(v/peak),s=localStation(q),t=q.elapsed;
    const right=V(1,0,0).applyQuaternion(camera.quaternion);
    const p=walkP(q.travel,q.off,hWalk+1.04+q.jump),vel=walkF(q.travel).multiplyScalar(q.dir*q.speed);
    const coastPan=walkR(q.travel).dot(right);

    const contact=q.jump<=0?1:0,rolling=contact*smooth(.13,2.1,v)*(.55+.45*u);
    play(loops.tires,rolling*.134,.53+.49*u,0,2720+2400*u);
    play(loops.slide,rolling*q.slide*.512,.87+.38*u,q.lean*.42,2701+1610*u,.033);
    play(loops.grip,rolling*(.038+.204*q.press)*abs(q.lean),.84+.23*u,.24*q.lean,1930,.043);
    if(q.slide>.39&&lastSlide<=.39&&rolling>.32)hit('swipe',.29,.94+u*.16,.28*q.lean);
    lastSlide=q.slide;

    const wind=.034+.248*u*u+.04*min(1,q.jump),city=1-.39*light.night;
    play(loops.air,wind,.79+.473*u,.142*sin(t*1.6)+q.lean*.214,2740+4600*u);
    play(loops.palms,park(s,1)?.162:.073,.94+.047*u,.21*sin(t*.21),6300);
    play(loops.street,.191*city,.932+.034*sin(t*.07),-.62*coastPan,2040,.188);
    const joint=q.drive>.17?Math.floor(q.pedal*2.227):Math.floor(q.roll*5.57);
    if(joint!==lastJoint&&v>.42&&contact&&ac.currentTime>nextClick){
      nextClick=ac.currentTime+.024;
      const gain=q.drive>.17?.019:.029;
      const t0=ac.currentTime;
      const src=ac.createBufferSource(),bar=ac.createGain(),f=ac.createBiquadFilter();
      src.buffer=clips.clack;src.playbackRate.value=2.3+u;
      f.type='highpass';f.frequency.value=2600;
      bar.gain.value=gain;bar.gain.exponentialRampToValueAtTime(.00001,t0+.015);
      src.connect(f).connect(bar).connect(bus);src.start(t0,.014,.021);
    }
    lastJoint=joint;
    const nearby=traffic(vehicles,p,right,vel,light.night);
    frames++;status={...nearby,wind:round(wind),urban:round(city),roll:round(rolling),contact};
  }
  let nextClick=0;
  function bell(){
    if(!active||!q.sound||!q.playing||q.paused)return;
    eventCount.bell=(eventCount.bell||0)+1;
    for(const delay of [0,.135])for(const [hz,vol,decay] of [[1358,.104,.87],[2103,.055,.73],[3550,.043,.32],[4620,.027,.16]]){
      const key=ac.createOscillator(),amp=ac.createGain(),t=ac.currentTime+delay;
      key.frequency.value=hz*(delay?1.007:1);
      amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(vol,t+.002);amp.gain.exponentialRampToValueAtTime(.00001,t+decay);
      key.connect(amp).connect(bus);key.start(t);key.stop(t+decay);
    }
  }
  function read(){
    if(!ac)return {state:'idle',rms:0,loaded:0};
    meter.getFloatTimeDomainData(wave);
    let sum=0,peak=0;for(const value of wave){sum+=value*value;peak=max(peak,abs(value))}
    return {state,loaded,context:ac.state,rms:round(Math.sqrt(sum/wave.length)),peak:round(peak),frames,events:{...eventCount},...status};
  }
  // Recording is opt-in. The stream contains application audio exclusively.
  function stream(){
    if(!ac)return null;
    if(!capture){capture=ac.createMediaStreamDestination();master.connect(capture)}
    return capture.stream;
  }
  return {bell,enable,hit,gate,update,read,stream};
}
