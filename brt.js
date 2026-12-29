import {T,V,PI,TAU,Forge,loft,mat,canvas,texture,basic,transform,sin,cos,abs,clamp,smooth,rng} from './geo.js';
import {P,yaw,sMin,sMax,area,closed,localStation} from './route.js';

// Clothing, hair and backpacks are assembled in the rider's metre scale.
// Local forward is -Z. Articulated walking and waiting share the same outfits.
function outfit(style){
  const jacket=[0x27394c,0xd4b894,0xedece5,0x648388,0xa24b3f,0x244a73][style],
        pants=[0x383b42,0x434956,0x34496e,0x3c464a,0x2e393c,0x263c58][style],
        skin=[0xc38f6d,0xe0ac89,0xdca888,0xbf8d6a][style%4],hair=0x282423;
  const long=style===1||style===4,uniform=style===2||style===5;
  const body=new Forge(),coat=new Forge(),thigh=new Forge(),shin=new Forge(),foot=new Forge();
  const form=(b,c,rows)=>b.add(loft(rows,10),c);
  form(body,jacket,[[long?.701:.783,.17,.113],[.866,.185,.122],[1.062,.16,.116],
    [1.227,.175,.121,0,-.019],[1.359,.196,.11,0,-.007],[1.419,.083,.076],[1.42,.066,.056]]);
  form(body,skin,[[1.398,.069,.062],[1.473,.053,.061,0,-.014],[1.497,.059,.083,0,-.041],
    [1.568,.092,.099,0,-.044],[1.628,.089,.097,0,-.037],[1.684,.058,.06,0,-.032]]);
  form(body,hair,[[long?1.347:1.509,.075,.051,0,.043],[1.565,.097,.077,0,.003],
    [1.622,.103,.117,0,-.028],[1.696,.078,.093,0,-.024],[1.718,.036,.049],[1.722,0,0]]);
  body.rod(V(0,1.561,-.138),V(0,1.577,-.134),.014,skin);
  for(const a of [-1,1]){
    body.block(V(a*.036,1.59,-.134),V(.021,.008,.01),hair);
    body.rod(V(a*.071,1.394,-.058),V(0,1.326,-.133),.016,0xd2d7d7);
    if(uniform)body.rod(V(a*.165,1.335,-.068),V(0,1.237,-.141),.017,style===5?0xf0efe6:0x255586);
  }
  body.rod(V(0,1.314,-.137),V(0,.867,-.124),.006,0xa3a7a8);
  if(uniform||style===0){
    const bag=style===2?0x703a3d:0x222b37;
    form(body,bag,[[.894,.108,.067,0,.155],[.949,.148,.085,0,.169],
      [1.261,.135,.089,0,.158],[1.337,.086,.063,0,.147],[1.342,0,0,0,.146]]);
    body.block(V(0,1.037,.238),V(.221,.135,.049),0x3d4651);
    body.block(V(0,1.071,.265),V(.204,.012,.008),0xafada2);
    for(const a of [-1,1])body.curve([V(a*.147,1.045,-.072),V(a*.134,1.312,-.122),
      V(a*.121,1.402,-.055),V(a*.107,1.403,.072),V(a*.106,1.293,.143)],.019,bag,5,8);
  }
  if(style===1)body.curve([V(0,1.662,.061),V(0,1.607,.141),V(.022,1.476,.166)],.041,hair,6,6);
  form(coat,jacket,[[-.508,.048,.047,0,-.073],[-.39,.058,.061,0,-.007],
    [-.274,.066,.068,0,.021],[-.089,.074,.078],[.013,.069,.067],[.049,.044,.038],[.058,0,0]]);
  form(coat,skin,[[-.625,0,0,0,-.109],[-.59,.033,.051,0,-.104],[-.499,.037,.041,0,-.074]]);
  if(uniform)form(coat,style===2?0x235483:0xe1e4eb,[[-.167,.077,.079],[-.132,.077,.079]]);
  form(thigh,pants,[[-.418,.065,.067],[-.37,.075,.074],[-.176,.091,.091],[.066,.094,.098]]);
  form(shin,pants,[[-.419,.057,.066],[-.315,.058,.066],[-.118,.071,.078],[-.027,.068,.07],[.038,.066,.066]]);
  form(foot,0xe4e2d9,[[-.085,.061,.131,0,-.043],[-.058,.064,.137,0,-.048]]);
  form(foot,style%2?0x33363a:0xdcdcd5,[[-.058,.065,.135,0,-.047],[-.028,.061,.129,0,-.04],
    [.034,.055,.067],[.047,0,0]]);
  return [body,coat,thigh,shin,foot].map(b=>b.build());
}

function routes(){
  const random=rng(19678),list=[];
  function place(side,mid,span,u,style,face=0){
    const height=random(.906,1.055),speed=random(.91,1.47);
    list.push({mid,span,u:side===1?1.47+u:-11.07-u,style,face,height,speed,
      offset:random(),phase:random(0,TAU)});
  }
  for(const side of [-1,1]){
    const schools=(area.schools||[]).filter(p=>p.side===side);
    for(const p of schools){
      for(const d of [-10,-8.85,-4.33,4.7,5.73,10.57]){
        if(!closed(p.s+d,side,.86))place(side,p.s+d,0,random(2.75,3.18),random.pick([0,1,2,5]),side*(-1.53+random(-.99,.99)));
      }
    }
    for(let s=sMin+10;s<sMax-11;){
      let end=s+random(15,25);
      if(end>sMax-3)end=sMax-3;
      const mid=(s+end)*.5,span=(end-s)*.5;
      if(!closed(mid,side,span+.62)){
        const campus=schools.some(p=>abs(p.s-mid)<span+36);
        place(side,mid,span,random(1.78,1.94),campus?random.pick([2,5]):random.int(0,5));
        if(campus||random()<.4)place(side,mid,span,random(2.48,2.62),random.int(0,5));
        if(!campus&&random()<.52){
          const d=mid+random(-3,3);
          place(side,d,0,3.04,random.int(0,5),side*random(-2.31,-.35));
          if(random()<.43)place(side,d+1.04,0,2.97,random.int(0,5),PI+side*.5);
        }
        s=end+1.42;
      }else s+=3.3;
    }
  }
  return list;
}

// One draw per outfit part, independent of the length of the road.
// Updating only the visible prefix keeps the CPU cost local to the rider.
export function pedestrians(scene,batch,m){
  const actors=routes(),sets=[],parts=[];
  const fabric=mat(0xffffff,.89,{vertexColors:true});
  const blob=basic(0x282327,{transparent:true,depthWrite:false,opacity:.54,
    map:texture(canvas(48,48,(g,w,h)=>{
      const f=g.createRadialGradient(24,24,1,24,24,24);
      f.addColorStop(0,'#ffffffff');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,w,h);
    }))});
  function pool(geometry,material,count,cast=true){
    const o=new T.InstancedMesh(geometry,material,Math.max(1,count));
    o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    o.frustumCulled=false;o.castShadow=cast;o.receiveShadow=cast;
    scene.add(o);parts.push(o);return o;
  }
  for(let k=0;k<6;k++){
    const n=actors.filter(p=>p.style===k).length;
    sets.push(outfit(k).map((g,i)=>pool(g,fabric,n*(i===0?1:2))));
  }
  const shadows=pool(new T.PlaneGeometry(1,1).rotateX(-PI/2),blob,actors.length,false);
  const local=new T.Matrix4(),model=new T.Matrix4(),pos=V(),rot=V(),size=V();
  const add=(pool,x,y,z,angle=0,bank=0)=>{
    local.multiplyMatrices(model,transform(pos.set(x,y,z),undefined,rot.set(angle,0,bank)));
    pool.setMatrixAt(pool.count++,local);
  };
  return function walk(q,light){
    const station=localStation(q),time=q.elapsed;
    for(const o of parts)o.count=0;
    shadows.material.opacity=.52-.235*(light.night||0);
    for(const person of actors){
      const {mid,span,u,height,speed,phase,offset,face}=person;
      if(abs(station-mid)>span+94)continue;
      let heading=face,s=mid,effort=0,stride=0;
      if(span>0){
        const duration=2*span/speed,cycle=duration+.934;
        const t=(time+offset*cycle*2)%(cycle*2),leg=t%cycle;
        const direction=t<cycle?1:-1;
        s=mid+direction*(clamp(leg/duration)*2-1)*span;
        heading=(direction===1?0:PI)+PI*smooth(duration,duration+.9,leg);
        effort=smooth(0,.4,leg)*(1-smooth(duration-.41,duration,leg));
        stride=phase+leg*speed*TAU/(1.348*height);
      }
      if(abs(s-station)>93)continue;
      const [body,arm,thigh,shin,foot]=sets[person.style];
      const p=P(s,u,.151),v=P(s+.55,u).sub(P(s-.55,u));
      const yawNow=yaw(s)+heading,slope=v.y/Math.max(.41,Math.hypot(v.x,v.z))*cos(heading);
      const swing=sin(stride)*effort,hip=.858-.067*abs(swing)+.004*cos(phase+time*2.18);
      model.copy(transform(p,size.setScalar(height),yawNow));
      add(body,.013*swing,hip-.867,.004,.014*effort,-.022*swing);
      for(const side of [-1,1]){
        const k=side*swing;
        add(arm,side*.186,hip+.483,-.01,-.343*k-.038,.079*side);
        // Foot travel, heel lift and ground grade constrain a two-link knee.
        const distance=k*.309+.047*side*(1-effort);
        const lift=Math.max(0,cos(stride)*side)**2*effort*.094;
        const ankle=.084+slope*distance+lift;
        const down=hip-ankle,length=clamp(Math.hypot(down,distance),.425,.79);
        const fold=Math.acos(length/.79),a=Math.atan2(distance,down)+fold;
        const shinAngle=a-2*fold;
        add(thigh,side*.093,hip,0,a);
        add(shin,side*.093,hip-.395*cos(a),-.395*sin(a),shinAngle);
        add(foot,side*.093,ankle,-distance,Math.atan(slope)-lift*.92);
      }
      p.y+=.009;
      shadows.setMatrixAt(shadows.count++,transform(p,size.set(.77,1,.86),rot.set(Math.atan(slope),yawNow,0)));
    }
    for(const o of parts){
      o.visible=o.count>0;
      if(!o.visible)continue;
      o.instanceMatrix.clearUpdateRanges();
      o.instanceMatrix.addUpdateRange(0,o.count*16);
      o.instanceMatrix.needsUpdate=true;
    }
  };
}
