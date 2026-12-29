// All dimensions in metres. Local forward is -Z, right is +X.
// The contact, crank, wheel and steering references are shared with rider IK.
import {T,V,PI,TAU,cos,sin,mix,smooth,group,mesh,loft,mat,Forge,grid,mid,align,beveled} from './geo.js';
export const axle=.515,wheelRadius=.343;
export const bracket=V(0,.276,.09),throwLength=.17,pedalWidth=.149;
const rear=V(0,wheelRadius,axle),front=V(0,wheelRadius,-axle);
const navy='#19262e',graphite='#282d30',rubber='#202022',teal='#008fa4',aqua='#24ced0',tangerine='#ffd12f',bone='#ffefd4',chrome='#c7cace';
const hardware='#535961',brass='#c9a55f';
const sideView=V(0,PI/2,0);
const onRim=(x,r,a)=>V(x,r*cos(a),-r*sin(a));
const band=(f,x,r,thickness,color,n=64)=>f.add(new T.TorusGeometry(r,thickness,6,n),color,V(x),V(1,1,1),sideView);
const small=new T.CylinderGeometry(1,1,1,5);
function tube(g,a,b,width,depth,color,rise=1){
  // Elliptical airfoil tube, thicker at the two welded ends.
  const len=a.distanceTo(b),shape=loft([[0,width*1.05,depth*1.08],[len*.17,width,depth],[len*.83,width*rise,depth*rise],[len,width*rise*1.09,depth*rise*1.12]],18);
  g.add(shape,color,a,V(1,1,1),align(a,b));
}
function wheel(back){
  const rim=new Forge(),metal=new Forge();
  // 53 mm cross-country casing. The centre knobs describe the original
  // 686 mm rolling diameter so the odometer and pedal cadence stay in sync.
  function section(rows,c){
    const g=loft(rows.map(([x,r])=>[x,r,r]),80);g.rotateZ(-PI/2);rim.add(g,c);
  }
  section([[-.026,.317],[-.024,.325],[-.019,.332],[-.011,.337],[0,.339],[.011,.337],[.019,.332],[.024,.325],[.026,.317]],'#1b1a1a');
  section([[-.016,.293],[-.023,.299],[-.026,.306],[-.026,.317]],'#946240');
  section([[.026,.317],[.026,.306],[.023,.299],[.016,.293]],'#946240');
  section([[.016,.294],[.018,.29],[.016,.278],[.012,.272],[0,.27],[-.012,.272],[-.016,.278],[-.018,.29],[-.016,.294]],'#19232a');
  for(let k=0;k<64;k++)for(const sign of [-1,1]){
    const a=k*TAU/64;
    const knob=(x,r,angle,width,length,tilt,col)=>{
      const rot=new T.Quaternion().setFromEuler(new T.Euler(-angle,sign*.24,-sign*tilt));
      rim.block(onRim(sign*x,r,angle),V(width,.006,length),col,rot);
    };
    knob(.006,.3391,a,.011,k%2?.018:.014,.13,'#282727');
    knob(.02,.332,a+sign*.033,.014,.019,.68,'#252424');
  }
  for(const i of [-1,1]){
    band(rim,i*.018,.292,.0012,'#535966',64);
    band(rim,i*.026,.312,.0013,'#252424',64);
    for(let k=0;k<3;k++){
      const a=k*TAU/3;
      for(let j=0;j<3;j++){
        const h=a+.052*j;
        rim.add(grid(2,1,(s,t)=>onRim(i*(.0168+.002*t),.279+.01*t,h+.036*s+t*.02),{reverse:i<0}),j===2?tangerine:'#ced5cd');
      }
      rim.curve([0,.04,.08,.12].map(t=>onRim(i*.018,.284,a+.164+t)),.0016,'#84949e',4,6);
    }
    const x=i===1&&back?.018:.03*i;
    metal.rod(V(x-.002),V(x+.002),.025,hardware);
    for(let j=0;j<12;j++){
      const a=(2*j+(i+1)/2)*TAU/24;
      const p=onRim(x,.021,a+(j%2?1:-1)*TAU/6);
      metal.rod(p,onRim(0,.271,a),.00095,'#54585a',small);
      metal.rod(onRim(0,.261,a),onRim(0,.27,a),.0022,chrome,small);
    }
  }
  metal.rod(V(-.056),V(.052),.014,'#282d2f');
  metal.rod(V(-.059),V(-.042),.009,chrome);
  metal.rod(V(0,.242),V(0,.27),.0027,brass);
  metal.rod(V(0,.242),V(0,.247),.003,graphite);
  // Six-bolt rotor and cross-drilled track.
  for(const radius of [.081,.086])band(metal,-.043,radius,.0021,chrome);
  for(let j=0;j<6;j++){
    const a=j*TAU/6;
    metal.rod(onRim(-.043,.013,a),onRim(-.043,.081,a+.34),.0045,hardware,small);
    metal.rod(onRim(-.043,.045,a+.26),onRim(-.043,.081,a+.13),.0026,chrome,small);
    for(let k=0;k<5;k++){
      const b=a+k*TAU/30;
      metal.rod(onRim(-.043,.081,b),onRim(-.043,.086,b+.032),.0023,chrome,small);
    }
  }
  if(back)for(let j=0;j<10;j++){
    const r=.084-j*.00665,x=.023+j*.0034;
    metal.rod(V(x-.0009),V(x+.0009),r,'#4d5052');
    band(metal,x,r,.00145,chrome,40);
  }
  return [rim.build(),metal.build()];
}
function frame(){
  const paint=new Forge(),parts=new Forge(),steel=new Forge();
  const collar=V(0,.751,.236),drop=V(0,.72,.229),seat=V(0,.924,.287);
  const head=V(0,.817,-.334),base=V(0,.721,-.364);
  tube(paint,bracket,collar,.018,.023,teal,.82);
  tube(paint,bracket,base,.023,.035,teal,.88);
  tube(paint,collar,head,.018,.013,aqua,1.22);
  tube(paint,base,head,.025,.028,aqua,.89);
  for(const [start,stop,col]of [[.12,.23,navy],[.23,.247,bone],[.749,.811,tangerine],[.821,.841,bone]]){
    tube(paint,mid(bracket,base,start),mid(bracket,base,stop),.024,.0365,col,.98);
  }
  for(const i of [-1,1]){
    const axleEnd=rear.clone().add(V(i*.066));
    paint.curve([axleEnd,mid(axleEnd,drop,.28).add(V(i*.006,.005,-.008)),mid(axleEnd,drop,.78).add(V(i*.02)),drop],.009,teal,10,12);
    paint.curve([axleEnd,V(i*.058,.315,.385),V(i*.047,.283,.204),V(i*.027,.276,.09)],.0125,aqua,11,14);
    paint.rod(V(i*.06,wheelRadius,axle),V(i*.071,wheelRadius,axle),.019,navy);
    steel.rod(V(i*.071,wheelRadius,axle),V(i*.076,wheelRadius,axle),.008,chrome);
    // Inlaid strip and saddle rails visible under the shell.
    parts.curve([V(i*.033,.921,.36),V(i*.021,.9,.325),V(i*.021,.901,.242),V(i*.011,.919,.178)],.0038,hardware,8,11);
    const slash=(t,d)=>mid(bracket,base,t).add(V(i*.0226,d*.015,d*.013));
    for(let j=0;j<4;j++){
      const t=.482+j*.048;
      paint.rod(slash(t,-1),slash(t+.037,1),.0037,j===0?navy:bone);
    }
  }
  parts.rod(V(0,.74,.232),V(0,.765,.241),.021,navy);
  parts.rod(collar,V(0,.899,.281),.014,hardware);
  parts.rod(collar,V(0,.84,.261),.018,graphite);
  parts.rod(V(0,.781,.246),V(0,.792,.249),.0188,tangerine);
  parts.add(beveled(.05,.028,.06,.009,1),graphite,V(0,.895,.288));
  // Variable-width trail saddle and centre channel.
  const leather=loft([[-.15,.001,.002],[-.139,.015,.009],[-.11,.0185,.013],
    [-.049,.022,.013],[.014,.048,.013],[.071,.074,.015],[.113,.068,.019],[.132,.045,.015],[.135,.001,.001]],32,(p,a)=>{
    p.z-=.013*smooth(.071,.14,p.y);
    p.z+=.006*Math.exp(-Math.pow(p.x/.012,2))*smooth(-.09,.015,p.y);
    return p;
  });
  parts.add(leather,navy,seat,V(1,1,1),V(PI/2,0,0));
  parts.rod(V(-.036,.276,.09),V(.036,.276,.09),.028,graphite);
  // Seatpost-mounted tail lamp and optical gasket.
  parts.add(beveled(.042,.064,.034,.011,2),navy,V(0,.846,.289),V(1,1,1),V(.285,0,0));
  const cage0=mid(bracket,base,.283).add(V(0,.046,.043));
  const cage1=cage0.clone().add(V(0,.15,-.171));
  const bottle=loft([[0,.015,.015],[.006,.034,.034],[.014,.036,.036],[.091,.036,.036],[.107,.033,.033],[.131,.032,.032],[.141,.035,.035],[.153,.036,.036],[.167,.033,.033],[.17,.025,.025]],28);
  parts.add(bottle,bone,cage0,V(1,1,1),align(cage0,cage1));
  const bt=t=>mid(cage0,cage1,t);
  parts.rod(bt(.743),bt(.806),.034,graphite);parts.rod(bt(.79),bt(.84),.028,teal);parts.rod(bt(.84),bt(.88),.011,graphite);
  parts.rod(bt(.367),bt(.41),.0367,navy);
  for(const i of [-1,1]){
    const edge=(t,x,y)=>bt(t).add(V(i*x,y,y*.865));
    parts.curve([edge(.03,0,-.038),edge(.102,.031,-.021),edge(.28,.037,.004),edge(.48,.028,.021),edge(.48,0,.027)],.004,navy,7,12);
  }
  // Rear caliper and derailleur, with the cable entering at the dropout.
  parts.add(beveled(.024,.04,.058,.007,1),graphite,V(-.044,.414,.476),V(1,1,1),V(.65,0,0));
  parts.add(beveled(.023,.05,.044,.007,2),graphite,V(.065,.309,.527));
  parts.curve([V(.056,.331,.483),V(.08,.367,.551),V(.084,.326,.603),V(.064,.303,.545)],.0026,graphite,6,18);
  parts.rod(V(.059,.303,.528),V(.059,.213,.488),.008,graphite);
  parts.rod(V(.059,.216,.493),V(.059,.198,.44),.007,hardware);
  for(const [h,z]of [[.282,.513],[.198,.44]]){
    parts.rod(V(.043,h,z),V(.054,h,z),.018,graphite);
    steel.rod(V(.053,h,z),V(.061,h,z),.0063,chrome);
  }
  return [paint.build(),parts.build(),steel.build()];
}

// Front end pivots on an inclined steering axis. Control points fixed to the
// same transform as the grips are also the wrist targets.
const pivot=V(0,.817,-.334),axis=V(0,.141,.045).normalize();
function cockpit(){
  const fork=new Forge(),trim=new Forge();
  trim.rod(V(0,.812,-.336),V(0,.898,-.307),.02,navy);
  trim.rod(V(0,.875,-.316),V(0,.896,-.419),.017,graphite);
  trim.rod(V(0,.86,-.32),V(0,.891,-.31),.023,graphite);
  trim.rod(V(0,.891,-.31),V(0,.896,-.308),.017,hardware);
  trim.rod(V(-.051,.896,-.419),V(.051,.896,-.419),.019,graphite);
  // Short-travel suspension fork with anodised stanchions and dust seals.
  fork.rod(V(0,.69,-.375),V(0,.723,-.363),.024,graphite);
  fork.rod(V(-.058,.697,-.377),V(.058,.697,-.377),.021,navy);
  fork.curve([V(-.056,.53,-.443),V(-.059,.609,-.391),V(-.039,.673,-.379),V(0,.682,-.377),
              V(.039,.673,-.379),V(.059,.609,-.391),V(.056,.53,-.443)],.009,graphite,8,18);
  for(const i of [-1,1]){
    const p=(x,y,z)=>V(i*x,y,-z);
    const strut=t=>mid(p(.055,.343,.515),p(.055,.697,.377),t);
    fork.rod(strut(0),strut(.69),.021,navy);
    fork.rod(strut(.69),strut(1.03),.016,'#cc8a25');
    fork.rod(strut(.66),strut(.71),.023,graphite);
    fork.rod(strut(.64),strut(.658),.0218,teal);
    fork.rod(strut(.23),strut(.46),.0218,teal);
    fork.rod(strut(.44),strut(.47),.022,tangerine);
    fork.rod(strut(.96),strut(1.045),.02,navy);
    fork.rod(strut(1.04),strut(1.06),.015,i>0?tangerine:teal);
    fork.rod(p(.043,.343,.515),p(.072,.343,.515),.021,graphite);
    trim.rod(p(.072,.343,.515),p(.077,.343,.515),.01,chrome);
    // Low-rise flat bar, locking grips, hydraulic reservoir and lever blade.
    trim.curve([p(.048,.896,.419),p(.113,.9,.419),p(.178,.934,.413),p(.25,.943,.402),p(.353,.946,.388)],.013,graphite,10,14);
    const grip=t=>mid(p(.249,.943,.402),p(.354,.946,.388),t);
    trim.rod(grip(-.07),grip(1.04),.017,rubber);
    trim.rod(grip(1),grip(1.05),.018,tangerine);
    trim.rod(grip(-.115),grip(-.05),.018,aqua);
    trim.rod(grip(-.31),grip(-.15),.018,navy);
    trim.add(beveled(.044,.026,.035,.005,1),graphite,p(.215,.943,.439),V(1,1,1),V(.27));
    trim.curve([p(.216,.937,.413),p(.23,.928,.45),p(.256,.915,.457),p(.296,.91,.454)],.005,chrome,6,10);
    trim.curve([p(.214,.943,.447),p(.132,.913,.493),p(.026,.838,.489),p(.015,.818,.352)],.0028,rubber,6,16);
    trim.rod(p(.02,.909,.428),p(.02,.909,.413),.0036,chrome);
  }
  trim.curve([V(-.02,.84,-.353),V(-.063,.772,-.395),V(-.069,.578,-.413),V(-.056,.425,-.487)],.0027,rubber,6,18);
  trim.add(beveled(.024,.045,.04,.007,1),graphite,V(-.045,.419,-.486),V(1,1,1),V(.46));
  trim.rod(V(0,.877,-.417),V(0,.858,-.433),.013,navy);
  trim.rod(V(0,.857,-.422),V(0,.857,-.5),.021,graphite);
  trim.rod(V(0,.857,-.495),V(0,.857,-.51),.022,chrome);
  // Handlebar computer
  trim.add(beveled(.056,.022,.081,.009,2),rubber,V(0,.91,-.455),V(1,1,1),V(.18));
  trim.block(V(0,.922,-.455),V(.043,.003,.062),'#547d79',V(.18));
  for(let j=0;j<3;j++)trim.block(V(0,.923+j*.002,-.445-j*.012),V(.031-j*.004,.004,.004),'#dcf2c2',V(.18));
  return [fork.build(),trim.build()];
}
function driveTrain(){
  const crank=new Forge(),chain=new Forge(),spd=new Forge();
  for(const radius of [.088,.096,.069])band(crank,.05,radius,.003,graphite,56);
  for(let j=0;j<5;j++){
    const a=j*TAU/5;
    crank.rod(onRim(.05,.012,a),onRim(.05,.089,a+.24),.009,graphite);
    crank.rod(onRim(.05,.039,a),onRim(.05,.089,a-.23),.005,hardware);
    crank.rod(onRim(.054,.071,a+.22),onRim(.06,.071,a+.22),.004,chrome);
    for(let k=0;k<10;k++){
      const b=a+k*TAU/50;
      crank.rod(onRim(.05,.086,b),onRim(.05,.101,b),.0029,hardware,small);
    }
  }
  crank.rod(V(-.075),V(.075),.017,graphite);
  crank.rod(V(-.078),V(.078),.01,hardware);
  for(const i of [-1,1]){
    tube(crank,V(i*.067),V(i*.087,i*throwLength),.009,.017,graphite,.8);
    crank.rod(V(i*.076,i*throwLength),V(i*.098,i*throwLength),.015,graphite);
    crank.rod(V(i*.095,i*throwLength),V(i*.149,i*throwLength),.006,chrome);
    spd.rod(V(i*.027),V(i*.032),.007,hardware);
  }
  spd.add(beveled(.068,.014,.065,.005,1),graphite);
  spd.block(V(0,.007,.021),V(.042,.009,.01),hardware);
  // Tight tangent on top, return line via two idler pulleys.
  const points=[V(.05,.377,.09),V(.042,.382,.515),V(.042,.374,.538),V(.042,.34,.554),
    V(.046,.304,.523),V(.047,.296,.5),V(.047,.283,.492),V(.047,.249,.484),
    V(.047,.19,.461),V(.047,.178,.44),V(.05,.175,.09)];
  for(let i=0;i<9;i++)points.push(onRim(.05,.101,PI-i*PI/9).add(bracket));
  for(let j=0;j<points.length;j++){
    const a=points[j],b=points[(j+1)%points.length];
    chain.rod(a,b,.0036,hardware,small);
    const count=Math.round(a.distanceTo(b)/.0127);
    for(let i=0;i<count;i++){
      const p=mid(a,b,(i+.5)/count);
      chain.rod(p.clone().add(V(-.004)),p.clone().add(V(.004)),.0028,chrome,small);
    }
  }
  return [chain.build(),crank.build(),spd.build()];
}
const haloLamp=c=>mat(c,.26,{emissive:c});
export function mount(parent,m){
  const clear=mat(0xffffff,.28,{metalness:.25,vertexColors:true});
  const carbon=mat(0xffffff,.52,{metalness:.12,vertexColors:true});
  const [paint,parts,steel]=frame(),[fork,bars]=cockpit(),[chain,arms,spd]=driveTrain();
  const body=group(parent),steer=group(body,pivot),wheels=[],peds=[];
  mesh(body,paint,clear);mesh(body,parts,carbon);mesh(body,steel,m.metal);
  mesh(steer,fork,clear,pivot.clone().negate());mesh(steer,bars,carbon,pivot.clone().negate());
  const crank=mesh(body,arms,m.metal,bracket);mesh(body,chain,m.metal);
  for(const back of [false,true]){
    const w=group(back?body:steer,back?rear:front.clone().sub(pivot));
    const [rim,rotor]=wheel(back);
    mesh(w,rim,carbon);mesh(w,rotor,m.metal,V(),false);
    wheels.push(w);peds.push(mesh(body,spd,m.metal));
  }
  const tail=mesh(body,beveled(.034,.052,.015,.007,1),haloLamp('#ff2513'),V(0,.842,.305),false);
  tail.rotation.x=.285;
  const light=mesh(steer,new T.CylinderGeometry(.018,.018,.005,20),haloLamp('#ffefd5'),V(0,.857,-.511).sub(pivot),false);
  light.rotation.x=PI/2;
  const angles=[PI,0];
  const contacts=[-1,1].map((i,k)=>({i,k,pedal:peds[k],wrist:V(),phase:0}));
  function update(q,night){
    const rotation=q.pedal??0;
    steer.quaternion.setFromAxisAngle(axis,-q.lean*mix(.145,.044,smooth(1,8,q.speed)));
    crank.rotation.x=-rotation;
    wheels[0].rotation.x=wheels[1].rotation.x=-(q.roll??0)/wheelRadius;
    tail.material.emissiveIntensity=.7+night*2.8;
    light.material.emissiveIntensity=.09+night*3;
    for(const item of contacts){
      const {i,k,pedal,wrist}=item,a=item.phase=rotation+angles[k];
      wrist.set(i*.298,.985,-.342).sub(pivot).applyQuaternion(steer.quaternion).add(pivot);
      pedal.position.copy(onRim(i*pedalWidth,throwLength,a)).add(bracket);
    }
  }
  return {steer,body,wheels,contacts,update};
}
