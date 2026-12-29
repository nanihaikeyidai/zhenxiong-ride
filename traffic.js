import {T,V,PI,TAU,sin,cos,abs,sqrt,min,max,mix,clamp,smooth,rng,grid,loft,group,mesh,Forge,mat,cyl,beveled,canvas,texture,basic} from './geo.js';
import {P,area,sMin,sMax,localStation} from './route.js';

function rubber(){
  const tire=new Forge();
  tire.add(loft([[-.113,.191,.191],[-.112,.273,.273],[-.098,.307,.307],[-.068,.328,.328],
    [.068,.328,.328],[.098,.307,.307],[.112,.273,.273],[.113,.191,.191]],22),'#171c1d');
  for(const i of [-1,1]){
    tire.add(cyl,'#383d3d',V(0,i*.103,0),V(.216,.015,.216));
    tire.add(new T.TorusGeometry(.213,.013,4,22),'#bbbdba',V(0,.112*i,0),V(1,1,1),V(PI/2,0,0));
    for(let j=0;j<7;j++){
      const a=j*TAU/7;
      tire.block(V(.124*sin(a),.11*i,.124*cos(a)),V(.034,.022,.172),'#adb1ad',a);
    }
    tire.add(cyl,'#d6d2c8',V(0,.123*i,0),V(.065,.023,.065));
  }
  return tire.build().rotateZ(PI/2);
}
function automobile(type){
  const shell=new Forge(),trim=new Forge(),windows=new Forge();
  const suv=type===1,hatch=type===2,short=hatch?.888:1;
  const height=suv?.147:hatch?.063:0,top=1.49+height;
  const trimColor='#283031',bright='#b8b7b1',light='#e7e6cc',dark='#12212a';
  const sections=[
    [-2.31,.678,.615],[-2.27,.793,.726],[-2.18,.866,.79],[-2.01,.903,.822],
    [-1.77,.912,.879],[-1.56,.92,.899],[-1.38,.921,.91],[-1.21,.923,.919],
    [-.98,.921,.945],[-.84,.906,.951],[-.49,.897,.958],[.27,.893,.965],[.85,.91,.987],
    [1.02,.921,.998],[1.2,.925,1.01],[1.38,.927,1.023],[1.57,.93,1.029],[1.75,.926,1.026],
    [2.03,.917,1.013],[2.19,.88,.981],[2.27,.812,.944],[2.30,.76,.833]
  ];
  const body=grid(20,sections.length-1,(u,v,i,j)=>{
    const [z,w,h]=sections[j],well=sqrt(max(0,.378**2-(abs(z)-1.375)**2));
    const y=h+height*.51,bot=.21+height*.24,lower=well?max(bot,well+.319):bot;
    const profile=[[0,y+.014],[.74,y+.012],[.908,y],[.977,y-.047],[1,y-.102],[.998,mix(lower,y,.43)],
      [.984,lower+.028],[.962,lower],[.786,lower-.016],[.68,bot-.03],[0,bot-.04]];
    const [x,b]=profile[i>10?20-i:i];
    return V((i<=10?1:-1)*x*w,b,short*z);
  },{seam:true,reverse:true});
  shell.add(body);
  for(const side of [-1,1]){
    const z=side*short;
    const y=side<0?.485:.574;
    shell.add(beveled(1.64,side<0?.322:.593,.232,.098,2),0xffffff,V(0,y+height*.3,z*2.198));
    trim.add(beveled(1.63,.134,.219,.058,1),trimColor,V(0,.294,z*2.16));
    trim.block(V(0,.443,z*2.322),V(.48,.137,.025),'#13587a');
    for(let j=0;j<6;j++)trim.block(V(-.155+j*.056,.443,z*2.339),V(.023,.061,.007),'#c8d6d7');
    for(const i of [-1,1]){
      const x=i*.637;
      const lamp=side<0?light:'#ad281b';
      trim.add(beveled(.436,.145,.124,.047,1),lamp,V(x,(side<0?.679:.788)+height*.4,z*2.21),V(1,1,1),V(0,i*side*.207,i*(side<0?.115:-.052)));
      trim.block(V(x,.657+height*.5,z*2.283),V(.269,.025,.016),side<0?'#f3efcd':'#a92018');
    }
  }
  trim.block(V(0,.551+height*.27,-2.318*short),V(.926,.255,.041),trimColor);
  for(let i=0;i<4;i++)trim.block(V(0,.469+i*.053+height*.27,-2.343*short),V(.85,.012,.009),bright);
  const rear=suv?2.04:hatch?2.0:1.69,nose=-1.175,roofRear=suv?1.73:hatch?1.54:.925,roofFront=-.402;
  const glass=loft([[.903+height*.362,.856,(rear-nose)/2,0,(rear+nose)/2,.266],
    [.991+height*.526,.85,(rear-nose)/2,0,(rear+nose)/2,.27],
    [top-.111,.717,(roofRear-roofFront)/2+.134,0,(roofRear+roofFront)/2,.34],
    [top-.061,.687,(roofRear-roofFront)/2+.059,0,(roofRear+roofFront)/2,.41]],40);
  windows.add(glass,0xffffff,V(),V(1,1,short));
  shell.add(loft([[top-.094,.718,(roofRear-roofFront)/2+.167,0,(roofRear+roofFront)/2,.334],
    [top-.034,.692,(roofRear-roofFront)/2+.096,0,(roofRear+roofFront)/2,.348],
    [top,.592,(roofRear-roofFront)/2-.029,0,(roofRear+roofFront)/2,.534],
    [top+.008,.02,.02,0,(roofRear+roofFront)/2]],32),0xffffff,V(),V(1,1,short));
  for(const side of [-1,1]){
    const bottom=.947+height*.511;
    for(const [a,b] of [[nose+.156,roofFront+.027],[.25,.242],[rear-.118,roofRear-.019]]){
      const p=V(side*.851,bottom,a*short),q=V(side*.696,top-.086,b*short);
      shell.rod(p,q,.047,0xffffff);
    }
    trim.block(V(side*.884,bottom,.246*short),V(.033,.036,(rear-nose)*short),bright);
    trim.block(V(side*.899,.274,0),V(.037,.098,1.925*short),trimColor);
    for(const z of [.057,1.118])trim.block(V(side*.917,.849+height*.48,z*short),V(.032,.037,.191),bright);
    trim.rod(V(side*.931,.281,.221*short),V(side*.919,bottom,.221*short),.006,trimColor);
    trim.rod(V(side*.859,bottom,-.791*short),V(side*1.062,1.017+height*.49,-.725*short),.026,trimColor);
    shell.oval(V(side*1.037,1.033+height*.49,-.716*short),V(.137,.066,.091),0xffffff);
    trim.oval(V(side*1.039,1.031+height*.49,-.669*short),V(.116,.052,.052),dark);
    for(const j of [-1,1]){
      const arc=[];
      for(let n=0;n<=14;n++){
        const a=n*PI/14;
        arc.push(V(side*.91,.323+.391*sin(a),(j*1.375+.4*cos(a))*short));
      }
      trim.curve(arc,suv?.034:.016,trimColor,5,15);
    }
    if(suv)trim.rod(V(side*.567,top+.033,-.37),V(side*.567,top+.033,1.68),.023,bright);
  }
  return {shell:shell.build(),trim:trim.build(),windows:windows.build(),short};
}
// A shared time-distance profile per lane avoids overtaking in single file.
// Measure each lane on the actual offset curve, not on the rider's reference line.
function flow(dir,off){
  const low=sMin+3,high=sMax-3,n=Math.ceil((high-low)/.75),ds=(high-low)/n;
  const points=Array.from({length:n+1},(_,i)=>P(low+i*ds,off,.009));
  const arc=new Float64Array(n+1),time=new Float64Array(n+1),speed=new Float64Array(n+1);
  for(let i=1;i<=n;i++)arc[i]=arc[i-1]+points[i].distanceTo(points[i-1]);
  for(let i=0;i<=n;i++){
    const s=low+ds*i;
    const a=max(0,i-6),b=min(n,i+6);
    const chord=points[b].clone().sub(points[a]);
    const slope=chord.y/max(1,chord.length());
    const curvature=points[i].clone().sub(points[a]).angleTo(points[b].clone().sub(points[i]))/
      max(.1,(arc[b]-arc[a])*.5);
    const cruise=(dir>0?9.83:9.05)-clamp(slope*dir*11,-.65,1.67);
    const school=(area.schools||[]).reduce((d,p)=>min(d,abs(s-p.s)),Infinity);
    speed[i]=min(cruise,5.47+4.96*smooth(8,37,school),sqrt(2.23/max(.002,i===0||i===n?0:curvature)));
  }
  // Limit braking and acceleration using v² = u² + 2as in both directions.
  for(let i=1;i<=n;i++)speed[i]=min(speed[i],sqrt(speed[i-1]**2+3.24*(arc[i]-arc[i-1])));
  for(let i=n-1;i>=0;i--)speed[i]=min(speed[i],sqrt(speed[i+1]**2+3.24*(arc[i+1]-arc[i])));
  for(let i=1;i<=n;i++)time[i]=time[i-1]+2*(arc[i]-arc[i-1])/(speed[i-1]+speed[i]);
  const gap=2.5,period=time[n]+gap;
  return {period,sample(car,t,player){
    const total=t+car.phase+2.6,cycles=Math.floor(total/period),local=total-cycles*period;
    if(local>=time[n])return false;
    const clock=dir===1?local:time[n]-local;
    let a=0,b=n;
    while(b-a>1){
      const j=(a+b)>>1;
      if(time[j]<=clock)a=j;else b=j;
    }
    const alpha=(clock-time[a])/(time[b]-time[a]),s=low+ds*(a+alpha);
    if(abs(player-s)>226)return false;
    car.s=s;
    car.velocity=mix(speed[a],speed[b],alpha);
    const distance=mix(arc[a],arc[b],alpha);
    car.distance=cycles*arc[n]+(dir===1?distance:arc[n]-distance);
    // Set the chassis to the chord through the tyre contact patches.
    const d=clamp(car.wheelbase*ds/max(.15,arc[b]-arc[a]),.68,2.32);
    const lead=P(s+d*dir,off,.006),trail=P(s-d*dir,off,.006);
    car.obj.position.copy(trail).lerp(lead,.5);
    const v=car.velocity3.copy(lead).sub(trail).normalize();
    car.obj.rotation.set(Math.asin(clamp(v.y,-1,1)),Math.atan2(-v.x,-v.z),0,'YXZ');
    v.multiplyScalar(car.velocity);
    const bend=lead.clone().sub(points[a].clone().lerp(points[b],alpha));
    const side=bend.x*cos(car.obj.rotation.y)-bend.z*sin(car.obj.rotation.y);
    car.steer=clamp(-4*side/car.wheelbase,-.352,.352);
    return true;
  }};
}
export function streetLife(scene,m){
  const types=[automobile(0),automobile(1),automobile(2)],tire=rubber(),r=rng(714),cars=[];
  const colours=['#d4d4c9','#293941','#f1ede0','#596970','#962f23','#b5a894','#3a575e','#e0e1da','#627b88'];
  const paints=colours.map(c=>mat(c,.265,{metalness:.35,vertexColors:true}));
  const glass=mat('#264752',.12,{metalness:.59,vertexColors:true});
  const shade=basic('#18201d',{map:texture(canvas(128,256,(g,w,h)=>{
    g.filter='blur(8px)';g.fillStyle='#fff';g.fillRect(22,31,84,196);
  })),transparent:true,opacity:.72,depthWrite:false});
  const plane=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const front=mat('#e6e5cf',.2,{emissive:'#ffeecc',emissiveIntensity:0}),rear=mat('#a62119',.26,{emissive:'#ff2c0f',emissiveIntensity:0});
  const lit=new T.SphereGeometry(1,10,6);
  const gleam=texture(canvas(256,256,(g,w,h)=>{
    const a=g.createRadialGradient(128,128,0,128,128,133);
    a.addColorStop(0,'rgba(249,231,173,.76)');a.addColorStop(.64,'rgba(247,217,154,.25)');a.addColorStop(1,'rgba(250,229,159,0)');
    g.fillStyle=a;g.fillRect(0,0,256,256);
  }));
  const pools=basic('#ffe2bb',{map:gleam,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
  for(const dir of [1,-1]){
    const off=dir===1?-2.95:-6.65,lane=flow(dir,off);
    const count=max(5,Math.round(lane.period/(dir>0?5.32:6.28)));
    for(let j=0;j<count;j++){
      const model=types[r.int(0,2)],obj=group(scene);
      const shell=mesh(obj,model.shell,r.pick(paints));
      mesh(obj,model.windows,glass,V(),false,true);
      const trim=mesh(obj,model.trim,m.metal,V(),false,true);
      const wheels=[],wheelbase=1.375*model.short;
      for(const side of [-1,1])for(const axle of [-1,1])
        wheels.push(mesh(obj,tire,m.metal,V(.851*side,.328,wheelbase*axle),false,true));
      const spot=mesh(obj,plane,shade,V(0,.017,0),false,false);
      spot.scale.set(2.67,1,5.91*model.short);
      const extent=model.short*2.308;
      for(const i of [-1,1])for(const a of [-1,1]){
        const lamp=mesh(obj,lit,a<0?front:rear,V(.644*i,a<0?.694:.791,extent*a),false,false);
        lamp.scale.set(.179,.049,.043);
      }
      const pool=mesh(obj,plane,pools,V(0,.028,-extent-2.786),false,false);
      pool.scale.set(3.451,1,8.443);
      const phase=(j+r(.08,.68))*lane.period/count;
      cars.push({id:cars.length,extent,obj,off,wheels,phase,dir,lane,wheelbase,trim,
        shell,spot,pool,velocity:0,bus:false,velocity3:V()});
    }
  }
  return function move(q,message,light){
    const player=localStation(q);
    front.emissiveIntensity=.2+light.lamps*7;
    rear.emissiveIntensity=.16+light.lamps*3.86;
    pools.opacity=.286*light.lamps;
    for(const car of cars){
      const {obj,wheels}=car;
      obj.visible=car.lane.sample(car,q.elapsed,player);
      if(q.finished&&Math.abs(car.s-player)<14)obj.visible=false;
      if(!obj.visible)continue;
      const distance=abs(player-car.s);
      car.shell.castShadow=distance<76;
      car.trim.visible=distance<139;
      car.spot.visible=distance<98;
      car.pool.visible=distance<76&&light.lamps>.015;
      for(const wheel of wheels){
        wheel.visible=distance<100;
        wheel.rotation.set(-car.distance/.328,wheel.position.z<0?car.steer:0,0,'YXZ');
      }
    }
    return cars;
  };
}
