import {T,V,C,PI,TAU,min,max,sin,cos,smooth,clamp,mesh,group,mat,grid,rng,box,cyl,canvas,texture} from './geo.js';
import {P,walkP,hWalk,lamps,localStation,closed} from './route.js';
const warm=C('#ffbf70'),sodium=C('#ffc976'),white=C('#eaf3ff'),red=C('#ff3e1d'),turquoise=C('#98f7eb');
const offset=V(),eye=V(),unit=V(0,1,0),temp=new T.Object3D();
const geo=new T.PlaneGeometry(1,1);
function optical(scene,compact){
  const maxCount=compact?750:1700,uniforms={amount:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:true,
    vertexShader:`
    varying vec2 v;
    varying vec3 hue;
    void main(){
      vec4 mv=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      float l=length(mv.xyz);
      float size=instanceMatrix[0][0];
      float fade=clamp(1.11-l/2170.,.0,1.);
      // A tiny bias clears the lamp socket while walls and the underside
      // of the deck still block the image of the lamp.
      mv.xyz-=normalize(mv.xyz)*clamp(l*.003,.095,.34);
      mv.xy+=position.xy*(size+min(l*.023,size*4.25));
      v=uv*2.-1.;
      hue=instanceColor*instanceMatrix[1][1]*fade;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`
    uniform float amount;
    varying vec2 v;
    varying vec3 hue;
    void main(){
      float r=dot(v,v),d=sqrt(r);
      float halo=.225*exp(-7.3*d)+.057*exp(-3.2*r);
      float pin=2.57*exp(-r*620.)+.64*exp(-r*167.);
      float streak=.068*exp(-abs(v.y)*146.)*exp(-abs(v.x)*4.3);
      float k=1.-smoothstep(.66,1.,d);
      gl_FragColor=vec4(hue*(pin+halo+streak)*k*amount,1.);
    }`
  });
  const panels=new T.InstancedMesh(geo,material,maxCount);
  panels.instanceColor=new T.InstancedBufferAttribute(new Float32Array(maxCount*3),3);
  panels.instanceMatrix.setUsage(T.DynamicDrawUsage);panels.instanceColor.setUsage(T.DynamicDrawUsage);
  panels.frustumCulled=false;panels.renderOrder=12;panels.layers.enable(3);
  scene.add(panels);
  let count=0;
  return {start(){count=0},add(p,size,col,brightness=1){
    if(count>=maxCount)return;
    temp.position.copy(p);temp.scale.set(size,brightness,1);temp.updateMatrix();
    panels.setMatrixAt(count,temp.matrix);panels.setColorAt(count,col);count++;
  },end(strength){
    uniforms.amount.value=strength;panels.visible=strength>.001;
    panels.count=count;if(!count)return 0;panels.instanceMatrix.needsUpdate=panels.instanceColor.needsUpdate=true;
    for(const [a,n] of [[panels.instanceColor,3],[panels.instanceMatrix,16]]){
      a.clearUpdateRanges();a.addUpdateRange(0,n*count);
    }
    return count;
  }};
}
export function nightLighting(scene,batch,m,compact){
  const halo=optical(scene,compact),r=rng(276),residents=[],trim=new T.MeshStandardMaterial({
    color:0x9b947d,emissive:0xffbb60,emissiveIntensity:0,roughness:.43});
  const marker=new T.CylinderGeometry(.062,.069,.061,10);
  const lights=[];
  const attach=(p,size,hue,gain,range=720)=>residents.push({p,size,hue,gain,d2:range*range});

  for(const s of lamps){
    attach(P(s,-.68,7.59),4.68,warm,1.75,655);
    if(!closed(s,-1,1.5))attach(P(s,-8.92,7.59),4.35,sodium,1.47,635);
  }
  const bike=new T.SpotLight(0xfff4df,0,20,.45,.64,1.68);
  scene.add(bike,bike.target);
  // Matching point fixtures supplement the moving pair on the path side.
  const verge=new T.PointLight('#ffb666',0,22,1.95);
  scene.add(verge);
  // Fixed count avoids changing the shader variant as vehicles pass. Keep
  // a forward-facing physical light near the viewer in each traffic direction.
  const beams=[-1,1].map(sign=>{
    const light=new T.SpotLight(0xffeed4,0,27,.413,.59,1.84);
    scene.add(light,light.target);
    return {sign,light};
  });
  const info={sprites:0,street:0,headlamps:0,litCars:0,walkShadows:!compact};
  return {info,update(q,camera,cars,light){
    const glow=light.lamps,station=localStation(q);
    info.sprites=info.street=info.headlamps=info.litCars=0;halo.start();trim.emissiveIntensity=glow*3.48;verge.intensity=0;
    for(const v of beams)v.light.intensity=0;

    bike.intensity=glow*50;
    bike.position.copy(P(q.travel+q.dir*.49,q.off,1.02+q.jump));
    bike.target.position.copy(P(q.travel+q.dir*6,q.off,.05));
    if(glow<.0004){halo.end(0);return}
    const view=camera.position,p=walkP(q.travel,q.off,hWalk);

    const post=lamps.find(s=>Math.abs(station-s)<16);
    if(post!==undefined){
      verge.position.copy(P(post,-8.92,7.4));verge.intensity=67*glow*(1-smooth(10,16,Math.abs(station-post)));
    }
    for(const a of residents)if(a.p.distanceToSquared(view)<a.d2){
      halo.add(a.p,a.size,a.hue,a.gain);info.street++;
    }
    const nearest=[null,null],range=[85*85,85*85];
    for(const car of cars){
      if(!car.obj.visible)continue;
      const o=car.obj,position=o.position,dist=view.distanceToSquared(position);
      if(dist>321*321)continue;
      const k=car.dir>0?1:0;
      if(dist<range[k]){nearest[k]=car;range[k]=dist}
      eye.copy(view).sub(position).normalize();
      const f=offset.set(0,0,-1).applyQuaternion(o.quaternion).dot(eye);
      const front=f>0;
      const fade=front?smooth(-.21,.66,f):smooth(-.21,.54,-f);
      const x=car.bus?.86:.644,y=car.bus?.92:front?.695:.794;
      const z=car.extent*(front?-1:1);
      const gain=front?1.26:1.04;
      for(const side of [-1,1]){
        offset.set(side*x,y,z).applyQuaternion(o.quaternion).add(position);
        halo.add(offset,front?2.36:1.56,front?white:red,fade*gain);
      }
      info.litCars++;
    }
    for(let i=0;i<2;i++){
      const car=nearest[i];if(!car)continue;
      const o=car.obj,l=beams[i].light;
      l.position.set(0,car.bus?.9:.693,-car.extent-.063).applyQuaternion(o.quaternion).add(o.position);
      l.target.position.set(.03,-.33,-car.extent-8.26).applyQuaternion(o.quaternion).add(o.position);
      l.intensity=glow*273*(1-smooth(34,84,Math.sqrt(range[i])));
      if(l.intensity>0)info.headlamps++;
    }
    info.sprites=halo.end(glow);
  }};
}
