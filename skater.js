import { T,V,X,PI,TAU,sin,cos,mix,clamp,abs,max,min,exp,smooth,group,mesh,loft,texture,canvas,basic,Forge } from './geo.js';
import { axle,kit } from './equipment.js';
import { mount } from './bike.js';
import { jersey,flex,joint,hem } from './tailor.js';
import { walkP as P,walkYaw as yaw,hWalk } from './route.js';
function soleOcclusion(){
  const tx=texture(canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,255,255,.93)');g.addColorStop(.32,'rgba(255,255,255,.57)');g.addColorStop(.64,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  }));
  return basic('#1a1918',{map:tx,transparent:true,depthWrite:false});
}
function bibSeat(){
  const f=new Forge();
  const shape=loft([[-.111,.021,.044,0,.004],[-.104,.066,.072,0,.014],[-.091,.127,.101,0,.017],
    [-.059,.155,.128,0,.016],[-.017,.171,.14,0,.018],
    [.065,.161,.132,0,.014],[.099,.15,.111,0,.009],[.104,.001,.001,0,.009]],40);
  f.add(shape,'#1e2b3b');
  for(const i of [-1,1])f.curve([V(.039*i,-.021,.152),V(.065*i,-.045,.133),V(.089*i,-.07,.109),V(.126*i,-.079,.077)],.0015,'#404957',5);
  return f.build();
}
const degrees=x=>x*180/PI;
const round=x=>+x.toFixed(4);
export function workshop(m){
  const parts=kit(m),seat=bibSeat(),occlusion=soleOcclusion(),jerseys=new Map();
  return function makeRider(scene,variant=0){
    const hero=variant===0;
    if(!jerseys.has(variant))jerseys.set(variant,jersey(variant,m,hero));
    const kit=jerseys.get(variant);
    const outer=group(scene),root=group(outer),bike=mount(root,m);
    outer.name='Cyclist';root.name='Trail hardtail and rider';
    const torso=group(root),head=group(root),arms=group(root),sides=[];
    const shade=group(scene),flat=new T.PlaneGeometry(1,1).rotateX(-PI/2),ao=occlusion.clone();
    const pad=mesh(shade,flat,ao,V(),false,false);pad.scale.set(.65,1,1.51);
    for(const z of [-axle,axle]){
      const spot=mesh(shade,flat,ao,V(0,.001,z),false,false);spot.scale.set(.156,1,.298);
    }
    const shirt=mesh(torso,kit.geo.clone(),kit.material);
    const drape=hem(shirt,kit.geo);
    mesh(torso,kit.neck,m.paint);
    const waist=mesh(root,seat,kit.bibMat);waist.scale.set(1,.985,1);
    mesh(head,parts.liner,m.paint);mesh(head,parts.shell,parts.shiny);mesh(head,parts.head,parts.skin);
    for(let i=0;i<2;i++){
      const sign=i*2-1;
      sides.push({
        sign,shoe:mesh(root,parts.shoes[i],m.paint),hand:mesh(root,parts.gloves[i],m.paint),
        leg:flex(root,'leg',kit.bibMat,sign,hero),
        arm:flex(arms,'arm',kit.skinMat,sign,hero),
        sleeve:flex(arms,'sleeve',kit.sleeveMat,sign,hero)
      });
    }
    // Alpha in the offscreen HDR target marks objects which move with
    // the camera. This keeps shoes, spokes and lettering in focus while
    // the roadside is blurred by the previous/current view transforms.
    const bounced={value:0};
    if(hero){
      const holdout=new Map();
      root.traverse(o=>{
        if(!o.isMesh)return;
        const base=o.material;
        if(!holdout.has(base)){
          const copy=base.clone();
          const fabric=base===kit.material||base===kit.sleeveMat||base===kit.bibMat;
          const skin=base===kit.skinMat||base===parts.skin;
          // A fabric fibre sheen is strongest at grazing angles. Attenuate
          // it by the actual light received, including tree and self shadow.
          copy.onBeforeCompile=s=>{
            s.uniforms.nightBounce=bounced;
            const edge=fabric||skin?`
              #if NUM_DIR_LIGHTS > 0
                vec3 eyeDir=normalize(vViewPosition);
                vec3 toSun=directionalLights[0].direction;
                float nDotV=clamp(dot(normal,eyeDir),0.,1.);
                float towards=smoothstep(-.24,.88,-dot(eyeDir,toSun));
                float rim=pow(1.-nDotV,2.68)*towards;
                float lit=dot(reflectedLight.directDiffuse,vec3(.299,.587,.114));
                float fibre=smoothstep(.0,.024,lit);
                vec3 scatter=mix(vec3(1.,.721,.438),sqrt(max(vec3(.0),diffuseColor.rgb)),.45);
                outgoingLight*=1.-.135*towards*(1.-smoothstep(.0,.19,lit));
                vec3 cityGlow=sqrt(max(diffuseColor.rgb,vec3(.001)))*vec3(.83,.94,1.21);
                outgoingLight+=nightBounce*cityGlow*(.052+.114*pow(1.-nDotV,3.8))*(1.-.75*fibre);
                outgoingLight+=scatter*rim*(.049+fibre*${fabric?'.61':'.27'});
              #endif
            `:'';
            s.fragmentShader='uniform float nightBounce;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
              edge+'\n#include <opaque_fragment>\ngl_FragColor.a=.025;');
          };
          copy.customProgramCacheKey=()=>'cameraRelative'+(fabric?'Cloth':skin?'Skin':'');
          holdout.set(base,copy);
        }
        o.material=holdout.get(base);
      });
    }
    let measurements={};
    const mountBasis=new T.Matrix4(),backward=V(),rightward=V(),normal=V();
    const surfaceRotation=new T.Quaternion(),shadeYaw=new T.Quaternion(),up=V(0,1,0);
    function pose(q,night=0){
      arms.visible=head.visible=torso.visible=q.view!==3;
      bounced.value=night;
      const {elapsed:t,travel:s,off,dir,lean:bank,slide:sl=0,jump:hop,speed:v,landing=0,press=0,tuck=0,drive=0,pedal=0}=q;
      const air=smooth(0,.37,hop),heading=yaw(s),angle=heading+(dir<0?PI:0)-bank*(.11+.064*press);
      // Build a local road plane from the contact chord, accounting for the
      // inner and outer lines of a bend having different horizontal lengths.
      const lead=P(s+axle,off),trail=P(s-axle,off);
      const run=max(.1,Math.hypot(lead.x-trail.x,lead.z-trail.z));
      const grade=(lead.y-trail.y)/run;
      const roadFrame=k=>{
        normal.set(sin(heading)*k,1,cos(heading)*k).normalize();
        backward.set(sin(angle),-k*cos(angle-heading),cos(angle)).normalize();
        rightward.crossVectors(normal,backward).normalize();
        mountBasis.makeBasis(rightward,normal,backward);
      };
      roadFrame(grade);surfaceRotation.setFromRotationMatrix(mountBasis);
      const spin=(q.spin||0)*TAU*(q.spinDir||1);
      const preload=q.ollie?smooth(.143,0,q.ollie):0;
      const squash=clamp(preload+landing+.63*air);
      const effort=drive*(1-air)*(1-.78*sl)*(1-.75*landing);
      const stand=effort*(1-.54*press);
      const rock=sin(pedal-.22)*stand;
      // Weight moves onto the working pedal while the bicycle rocks in opposition.
      const roll=-bank*(.205+.221*press+.071*sl)*smooth(.15,5,v)*(1-.77*air)+.05*rock;
      const lift=clamp((q.vy||0)*.056,-.122,.169)*smooth(0,.215,hop);
      const world=P(s,off,hWalk+.0016+hop);
      world.y+=(.5*(lead.y+trail.y)+hWalk+.0016+hop-world.y)*(1-air);
      outer.position.copy(world);
      if(air>.001)roadFrame(grade*(1-.65*air));
      outer.quaternion.setFromRotationMatrix(mountBasis);
      root.position.y=.026*(1-cos(roll));
      root.rotation.set(lift,spin-bank*.1*sl,roll,'YXZ');
      shade.position.copy(world);shade.position.y+=.003-hop;
      shade.quaternion.copy(surfaceRotation).multiply(shadeYaw.setFromAxisAngle(up,root.rotation.y));
      ao.opacity=.57*exp(-hop*3.1);
      bike.update(q,night);

      const pelvis=V(.038*rock+.008*bank,1.047+stand*.081-.037*squash+.006*drive*cos(2*pedal+.56),
        .274-.126*stand-.016*squash+.007*drive*sin(2*pedal));
      waist.rotation.set(-.076-.102*stand,-.058*drive*sin(pedal),.036*drive*cos(pedal),'YXZ');
      // Lock each cleat to the crank. A rolling ankle flattens at the forward
      // power phase and lifts the heel as the crank passes bottom dead centre.
      const legs=[];
      for(const c of bike.contacts){
        const {i,k,pedal:platform,phase}=c,part=sides[k];
        const pitch=-.151-.081*stand+drive*(.111*sin(phase+.42)+.047*cos(phase));
        platform.rotation.x=pitch;
        const sole=V(0,.014,.093).applyAxisAngle(X,pitch).add(platform.position);
        const ankle=V(0,.093,0).applyAxisAngle(X,pitch).add(sole);
        part.shoe.position.copy(sole);part.shoe.rotation.x=pitch;
        const hip=V(i*.089,0,0).applyQuaternion(waist.quaternion).add(pelvis);
        const r2=(hip.x-ankle.x)**2+(hip.z-ankle.z)**2;
        pelvis.y=min(pelvis.y,ankle.y+Math.sqrt(max(.01,.873**2-r2))-(hip.y-pelvis.y));
        legs.push({hip,ankle,sole,part,c});
      }
      waist.position.copy(pelvis);
      for(const leg of legs){
        const {hip,ankle,part,c:{i}}=leg;
        hip.set(i*.089,0,0).applyQuaternion(waist.quaternion).add(pelvis);
        const pole=V(i*(.08+.065*stand),.061,-1);
        const knee=leg.knee=joint(hip,ankle,.438,.441,pole);
        const plane=V().crossVectors(ankle.clone().sub(hip),pole).normalize();
        part.leg(hip,knee,ankle,plane);
      }
      // Preserve the two grip anchors. Lean forwards a little farther under
      // asymmetric steering load to keep both elbows within anatomical reach.
      torso.position.copy(pelvis);
      const local=(x,y,z)=>V(x,y,z).applyMatrix4(torso.matrix);
      let pitch=.647+.081*stand+.203*tuck*(1-.5*stand)+.172*squash+.043*press+.012*sin(t*2.28)+.014*drive*sin(pedal*2);
      const twist=-bank*.116+.057*rock,sideLean=-.063*rock+bank*(.066+.127*press);
      for(let attempt=0;attempt<4;attempt++){
        torso.rotation.set(-pitch,twist,sideLean,'YXZ');torso.updateMatrix();
        let reach=0;
        for(const {i,wrist} of bike.contacts)reach=max(reach,local(.178*i,.453,-.008).distanceTo(wrist));
        if(reach<=.583||attempt===3)break;
        pitch+=clamp((reach-.582)*2.4,0,.16);
      }
      const neck=local(0,.637,-.041);
      head.rotation.set(-.149-.084*tuck+.013*sin(1.92*t)-lift*.51,-bank*.28+.026*sin(t*1.4),-.41*roll,'YXZ');
      head.position.copy(neck).add(V(0,.069,-.026).applyQuaternion(head.quaternion));
      const joints=[];
      for(const {hip,knee,ankle,sole,part,c:{i,wrist}} of legs){
        const shoulder=local(i*.178,.453,-.008);
        const elbowPole=V(i*(.59+.31*stand),-.71,.86);
        const elbow=joint(shoulder,wrist,.308,.286,elbowPole);
        const plane=V().crossVectors(wrist.clone().sub(shoulder),elbowPole).normalize();
        part.arm(shoulder,elbow,wrist,plane);part.sleeve(shoulder,elbow,wrist,plane);
        part.hand.position.copy(wrist);part.hand.quaternion.copy(bike.steer.quaternion);
        if(hero)joints.push({
          lengths:[hip.distanceTo(knee),knee.distanceTo(ankle),shoulder.distanceTo(elbow),elbow.distanceTo(wrist)].map(round),
          foot:sole.toArray().map(round),knee:knee.toArray().map(round),elbow:elbow.toArray().map(round),
          sole:round(sole.y),wrist:round(wrist.y)
        });
      }
      drape(torso,waist,legs,t,v);
      if(hero)measurements={roadGrade:round(grade*dir),bikeRotation:round(degrees(spin)),bikeLean:round(degrees(roll)),crank:round(pedal),
        wheelRotation:round(bike.wheels[0].rotation.x),stand:round(stand),bodyLean:round(sideLean),riderHeight:round(head.position.y+.136),
        hip:round(pelvis.y),joints};
    }
    return {root:outer,pose,show(b){outer.visible=shade.visible=b},get info(){return measurements}};
  };
}
