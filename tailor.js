import { T,V,C,PI,TAU,cos,sin,pow,sqrt,mix,abs,max,min,clamp,exp,smooth,profile,grid,mesh,mat,loft,texture,canvas,Forge,seamNormals,group,rng,curvePow } from './geo.js';

const bump=(t,c,w)=>exp(-((t-c)**2)/(w*w));
function sample(rows,t,j){
  let i=0;
  while(i<rows.length-2&&rows[i+1][0]<t)i++;
  return mix(rows[i][j],rows[i+1][j],clamp((t-rows[i][0])/(rows[i+1][0]-rows[i][0])));
}
// Screen-printed jersey, all colours drawn in its own cylindrical UVs.
// Back seam at u=.5, collar at v=1. The three pockets use a shared yoke.
function knit(variant){
  const el=canvas(1536,768,(c,w,h)=>{
    const ink='#102c40',milk='#fff7d6',orange='#fe5922',gold='#ffbe1d',jade='#1ecaca';
    const rect=(x,y,s,t,color)=>{c.fillStyle=color;c.fillRect(x,y,s,t)};
    const line=(pts,color,width=3)=>{
      c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    };
    const sky=c.createLinearGradient(0,24,0,410);
    sky.addColorStop(0,orange);sky.addColorStop(.21,'#ffaf1e');sky.addColorStop(.71,'#ffd745');sky.addColorStop(1,'#fffaac');
    rect(0,0,w,h,sky);
    rect(0,0,w,42,ink);rect(0,42,w,6,milk);
    for(const x of [246,1290]){
      rect(x-103,0,206,768,ink);
      rect(x-93,0,186,768,orange);
      rect(x-87,0,174,768,gold);
    }
    // Winding route, nested silhouettes and low sun above the ridgeline.
    const rnd=rng(657);
    c.fillStyle=milk;c.beginPath();c.arc(830,309,74,0,TAU);c.fill();
    for(const [y,col,seed] of [[319,'#f08122',2],[365,'#e65328',5],[409,'#136570',1],[469,ink,7]]){
      c.beginPath();c.moveTo(0,h);
      for(let x=0;x<=w+6;x+=9){
        const a=x*.018+seed,b=x*.041-seed;
        const ridge=y+43*sin(a)+14*cos(b)+rnd(-6,7);
        c.lineTo(x,ridge);
        if(seed===7&&rnd()<.23){
          const top=ridge-rnd(10,33);
          c.lineTo(x+4,top);c.lineTo(x+9,ridge);
        }
      }
      c.lineTo(w,h);c.closePath();c.fillStyle=col;c.fill();
    }
    line([[788,409],[762,420],[804,432],[761,449],[780,461],[721,523]],milk,6);
    line([[726,527],[786,462],[766,448]],gold,3);
    c.fillStyle=ink;c.font='900 78px Arial, sans-serif';c.textAlign='center';
    c.fillText('ZHENXIONG',768,158,408);
    c.font='bold 37px "Microsoft YaHei", sans-serif';c.fillText('云 南 · 镇 雄',768,214,272);
    for(const x of [567,708,849]){
      rect(x,543,137,145,'#17435a');
      rect(x,543,137,8,jade);
      rect(x,557,137,2,'#89b8b5');
      rect(x+5,561,1,118,'#435f68');
    }
    for(let j=0;j<3;j++)line([[735+j*22,634],[756+j*22,604]],j===2?orange:milk,12);
    for(let j=0;j<32;j++){
      const x=j*48;
      line([[x,719],[x+24,698],[x+48,719],[x+24,740],[x,719]],j%2?gold:orange,6);
      rect(x+19,714,10,10,jade);
    }
    rect(0,753,w,5,milk);
    rect(0,0,5,h,ink);rect(w-5,0,5,h,ink);
  });
  return texture(el);
}
const shirtShape=[
  [0,.191,.145], [.022,.194,.154], [.054,.19,.148],[.086,.183,.147],
  [.18,.175,.151],[.32,.17,.142],[.45,.179,.139],[.59,.197,.139],[.68,.212,.137],
  [.76,.221,.135],[.824,.222,.129],[.86,.218,.122],[.886,.209,.117],
  [.925,.183,.099],[.962,.135,.084],[.98,.103,.078],[1,.083,.072]
];
export function jersey(variant,m,detail=true){
  const material=mat('#ffffff',.94,{map:knit(variant),vertexColors:true,normalMap:m.cloth.normalMap,normalScale:new T.Vector2(.28,.28),side:T.DoubleSide});
  material.normalMap=material.normalMap.clone();material.normalMap.repeat.set(6,3);material.normalMap.needsUpdate=true;
  const baseColor=variant===1?'#b95637':variant===2?'#617471':'#ffbb29';
  const seam=variant===0?'#122f44':'#e8d6b0';
  const sx=detail?76:36,sy=detail?57:27;
  const geo=grid(sx,sy,(u,t)=>{
    const a=(u-.5)*TAU,sa=sin(a),ca=cos(a);
    const rx=sample(shirtShape,t,1)*.91,rz=sample(shirtShape,t,2)*.886;
    const drape=sin(9*a+1.2*t)+.48*sin(16*a-4*t)+.26*sin(25*a+8*t);
    const diagonal=t+.073*sa+.034*sin(a*3+1.7);
    const fold=(bump(diagonal,.128,.027)*.019-bump(diagonal,.162,.021)*.011
      +bump(diagonal,.209,.038)*.012-bump(diagonal,.25,.024)*.009
      +bump(diagonal,.325,.017)*.008-bump(diagonal,.35,.027)*.007);
    const wrinkle=.48*(fold*(.76+sin(a*3)*.46)+.0059*drape*(1-smooth(.18,.95,t))
      +.009*sin(26*t+8*a)*bump(t,.722,.111)*sa*sa+.003*sin(16*a+8*t)*bump(t,.845,.116)
      +.0057*sin(46*t+3.4*sa+1.4*sin(3*a))*bump(t,.316,.177)
      +.0046*sin(41*t-4*sa+1.4*cos(2*a))*bump(t,.61,.239)*abs(sa));
    const y=mix(-.028,.575,t)-.027*abs(sa)*smooth(.81,1,t)
      +(.012*sin(3*a)+.014*cos(2*a))*(1-t)-.022*max(0,-ca)*smooth(.8,1,t);
    return V((rx+wrinkle)*curvePow(sa,.91),y,(rz+wrinkle)*curvePow(ca,.97)+.026*sin(t*PI)-.011*smooth(.55,.8,t));
  },{seam:true,color:(u,v)=>{
    const a=(u-.5)*TAU,crease=v+.073*sin(a)+.034*sin(a*3+1.7);
    const hem=1-.18*(1-smooth(.002,.045,v))-.23*bump(crease,.16,.017)-.184*bump(crease,.25,.024)
      -.137*bump(crease,.351,.024)+.073*sin(46*v+3.4*sin(a)+1.4*sin(3*a))*bump(v,.316,.177);
    const under=1-.34*bump(v,.698,.12)*pow(abs(sin(a)),6)-.187*bump(v,.923,.076)*pow(max(0,cos(a)),5);
    return C(0xffffff).multiplyScalar(hem*under*(.92+.08*smooth(0,.51,v)));
  }});
  const seamMesh=new Forge();
  seamMesh.add(loft([[.518,.104,.084],[.542,.096,.083],[.555,.094,.082],[.569,.088,.074],[.572,.071,.061]],34,
    (p,a)=>{p.y-=.019*max(0,-cos(a))+.018*abs(sin(a));p.z-=.009;return p}),seam);
  const neck=loft([[.511,.08,.075,0,-.009],[.571,.072,.072,0,-.019],[.63,.06,.064,0,-.035],
    [.673,.068,.065,0,-.041],[.712,.069,.062,0,-.044]],31);
  seamMesh.add(neck,'#b27856');
  const bibMat=mat('#ffffff',.77,{vertexColors:true,normalMap:m.cloth.normalMap,normalScale:new T.Vector2(.14,.14)});
  const sleeveMat=mat(baseColor,.93,{vertexColors:true,normalMap:m.cloth.normalMap,normalScale:new T.Vector2(.46,.46)});
  const skinMat=mat('#bd805b',.68,{vertexColors:true});
  return {geo,material,neck:seamMesh.build(),baseColor,seam,bibMat,sleeveMat,skinMat};
}

// Two-link analytic IK with a pole vector in character space. End points
// are locked to the soles and hand targets, shared by all cloth sections.
export function joint(a,b,la,lb,pole){
  const d=b.clone().sub(a),l=max(.0001,d.length());d.divideScalar(l);
  const along=clamp((l*l+la*la-lb*lb)/(2*l),.08,l-.035);
  const projection=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
  const height=sqrt(max(.00027,la*la-along*along));
  return a.clone().addScaledVector(d,along).addScaledVector(projection,height);
}
const legShape=[[0,.084,.084],[.07,.099,.095],[.143,.103,.094],[.225,.096,.086],
  [.32,.082,.072],[.38,.07,.063],[.411,.069,.062],[.438,.066,.059],[.473,.06,.053],
  [.503,.061,.053],[.551,.05,.047],[.61,.056,.051],[.669,.064,.06],[.718,.062,.056],
  [.782,.048,.044],[.804,.047,.045],[.864,.037,.036],[.922,.033,.032],[.962,.034,.031],[1,.035,.032]];
const armShape=[[0,.053,.053],[.144,.068,.065],[.298,.065,.062],[.414,.051,.051],
  [.5,.044,.043],[.595,.05,.049],[.705,.046,.044],[.81,.037,.036],[.938,.029,.029],[1,.031,.03]];
const sleeveShape=[[0,.028,.032],[.09,.061,.06],[.19,.077,.081],[.4,.087,.082],[.64,.088,.083],
 [.782,.083,.08],[.86,.084,.08],[.89,.087,.083],[.93,.086,.083],[.958,.086,.083],[1,.084,.082]];

export function flex(parent,style,material,sign,detail=true){
  const leg=style==='leg',sleeve=style==='sleeve',rows=leg?legShape:sleeve?sleeveShape:armShape;
  const n=detail?(leg?28:24):16,m=detail?(leg?60:sleeve?27:25):15;
  const side=V(),up=V(),ref=V(),p=V(),tangent=V(),delta=V();
  const xs=[],ys=[],bend=[],radii=[];
  const g=grid(n,m,(u,t,i,j)=>{
    const a=u*TAU;
    const v=t;
    
    let ripples=0;
    if(leg){
      const knee=bump(t,.506,.109),ankle=bump(t,.863,.087);
      const freq=101*t+3*sin(a+7*t)+.8*cos(4*a);
      ripples=(.0063*sin(freq)+.0027*sin(freq*2.083))*(knee+ankle)
        +.0034*sin(8*a+5*t)*(.5+knee)+.003*sin(19*t+3*a);
    }else if(sleeve)ripples=.0044*sin(8*a+5*t)*sin(t*PI)+.004*sin(23*t+5*a)*bump(t,.74,.22);
    const rx=sample(rows,v,1),ry=sample(rows,v,2);
    ripples*=leg?.16:.52;
    const slim=sleeve?.89-.119*smooth(.92,1,t):1;
    xs.push((rx*slim+ripples)*cos(a));ys.push((ry*slim+ripples)*sin(a));
    bend.push(ripples);
    if(!i)radii.push([rx,ry]);
    return V(rx*cos(a),-v,ry*sin(a));
  },{seam:true,color:(u,t,i,j)=>{
    const a=u*TAU,sa=sin(a),ca=cos(a);
    if(leg){
      const skin=t>.407&&t<.775;
      const c=skin?C('#c48964'):C(t<.5?'#1e2b3b':'#fff6e3');
      if(t<.407){
        if(t>.354&&t<.38)c.set('#ffa91e');
        if(t>.32&&t<.346)c.set('#2ac7c5');
        if(t<.31&&(i===n/4||i===n*3/4))c.multiplyScalar(.62);
      }else if(t>.78&&t<.82)c.set(t<.8?'#182d3b':'#f86220');
      const ao=.55+.45*smooth(.035,.259,t)-.16*bump(t,.49,.028);
      return c.multiplyScalar(ao*(1+bend[j*(n+1)+i]*13)*(.9+.1*sa*sign));
    }
    if(sleeve){
      if(t>.78)return C(t>.91?'#152d6c':t>.85?'#c63c17':'#ffcd79');
      return C(0xffffff).multiplyScalar(.94-.17*bump(t,.8,.06));
    }
    return C(0xffffff).multiplyScalar(.80+.19*smooth(.25,.6,t)+.04*sin(8*a+2*t));
  }});
  const o=mesh(parent,g,material);
  o.frustumCulled=false;
  const pos=g.attributes.position,normal=g.attributes.normal;
  pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
  const d1=V(),d2=V(),a0=V(),a1=V(),b0=V(),b1=V();
  return function fit(a,k,b,plane){
    d1.copy(k).sub(a);d2.copy(b).sub(k);
    const smoothing=leg?.18:.21;
    a0.copy(k).addScaledVector(d1,-smoothing);
    a1.copy(k).addScaledVector(d2,smoothing);
    for(let j=0;j<=m;j++){
      const u=j/m, v=sleeve?u*.386:u;
      const t=(v-.5)*2;
      if(t<-smoothing){p.copy(a).addScaledVector(d1,v*2);tangent.copy(d1)}
      else if(t>smoothing){p.copy(k).addScaledVector(d2,t);tangent.copy(d2)}
      else{
        const f=.5+t/(2*smoothing);
        b0.copy(a0).lerp(k,f);b1.copy(k).lerp(a1,f);
        p.copy(b0).lerp(b1,f);tangent.copy(b1).sub(b0);
      }
      tangent.normalize();
      side.copy(plane).addScaledVector(tangent,-plane.dot(tangent)).normalize();
      up.crossVectors(side,tangent).normalize();
      if(sleeve)p.addScaledVector(tangent,-.052*(1-u));
      for(let i=0;i<=n;i++){
        const ix=j*(n+1)+i;
        pos.setXYZ(ix,p.x+xs[ix]*up.x+ys[ix]*side.x,p.y+xs[ix]*up.y+ys[ix]*side.y,p.z+xs[ix]*up.z+ys[ix]*side.z);
      }
    }
    pos.needsUpdate=true;g.computeVertexNormals();seamNormals(g,n,m);normal.needsUpdate=true;
  };
}

// Wrap the jersey hem around the pelvis and proximal thighs. Blend out the
// torso twist near the waistband and resolve cloth penetration after posing.
export function hem(shirt,rest){
  const geo=shirt.geometry,src=rest.attributes.position,pos=geo.attributes.position;
  const inv=new T.Matrix4(),p=V(),target=V(),axis=V(),v=V(),closest=V();
  const n=rest.parameters?.widthSegments||(src.count===77*58?76:36);
  const m=src.count/(n+1)-1;
  const worldToWaist=new T.Quaternion();
  pos.setUsage(T.DynamicDrawUsage);
  return function drape(torso,waist,legs,time,speed){
    inv.copy(torso.matrix).invert();
    worldToWaist.copy(waist.quaternion).invert();
    const last=Math.floor((n+1)*(m+1)*.43);
    for(let i=0;i<last;i++){
      const t=rest.attributes.uv.getY(i),a=rest.attributes.uv.getX(i)*TAU;
      const k=1-smooth(-.017,.309,t);
      p.fromBufferAttribute(src,i);target.copy(p);
      target.x*=1.01;
      target.z=target.z*1.055+.004-.028*smooth(.025,.162,target.y)*smooth(.062,.147,target.z);
      target.y+=.006*sin(a*4.+time*3.2)*smooth(.0,10.,speed);
      target.applyQuaternion(waist.quaternion).add(waist.position);
      p.applyMatrix4(torso.matrix).lerp(target,k);
      v.copy(p).sub(waist.position).applyQuaternion(worldToWaist);
      const f=max(.0001,Math.hypot(v.x/.178,(v.z-.016)/.156));
      if(f<1&&v.y<.165){
        const extent=1+(1/f-1)*(1-smooth(.038,.165,v.y));
        v.x*=extent;v.z=(v.z-.016)*extent+.016;
        p.copy(v).applyQuaternion(waist.quaternion).add(waist.position);
      }
      for(const {hip,knee} of legs){
        axis.copy(knee).sub(hip);v.copy(p).sub(hip);
        const h=clamp(v.dot(axis)/axis.lengthSq(),0,.52);
        closest.copy(hip).addScaledVector(axis,h);v.copy(p).sub(closest);
        const rad=.106-.011*h;
        if(v.lengthSq()<rad*rad)p.copy(closest).addScaledVector(v.normalize(),rad);
      }
      p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z);
    }
    pos.needsUpdate=true;geo.computeVertexNormals();seamNormals(geo,n,m);
  };
}
