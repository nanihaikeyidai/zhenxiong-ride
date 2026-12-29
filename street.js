import {T,V,Y,PI,C,sin,cos,smooth,rng,mesh,grid,mat,basic,box,cyl,canvas,texture,Forge,align,mid,mix} from './geo.js';
import {P,F,R,yaw,grade,ribbon,fascia,frame,ground,area,sMin,sMax,closed,crossings,park,lamps} from './route.js';
const white='#e8e3cb',gold='#e0aa32',ash='#939388',steel='#697579';
const up=V(0,1,0);
const cityLights={value:0};
function distantHomes(){
 const material=mat(0xffffff,.86);
 material.onBeforeCompile=shader=>{
   shader.uniforms.windowLight=cityLights;
   shader.vertexShader='varying vec3 facadeUV; varying float facadeSeed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     float width=mix(dim.x,dim.z,abs(normal.x));
     facadeUV=vec3(uv*max(vec2(1.),floor(vec2(width/3.38,dim.y/3.1)+.5)),abs(normal.y));
     facadeSeed=fract(dot(instanceMatrix[3].xz,vec2(.1113,.1378)));
   `);
   shader.fragmentShader='varying vec3 facadeUV; varying float facadeSeed; uniform float windowLight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 pos=fract(facadeUV.xy);vec2 corner=abs(pos-.5);
     vec2 aa=max(vec2(.001),fwidth(facadeUV.xy));
     float unique=fract(sin(dot(floor(facadeUV.xy),vec2(43.13,83.51))+facadeSeed*7.)*2784.98);
     vec2 edge=vec2(.287,.286)-corner;
     vec2 inner=smoothstep(-aa,aa,edge);
     float glazing=inner.x*inner.y*step(facadeUV.z,.4);
     float seam=1.-.16*smoothstep(.42,.46,corner.y);
     float pane=.48+.52*smoothstep(.0,.017,corner.x);
     diffuseColor.rgb*=mix(vec3(seam),vec3(.19,.285,.37)*(.6+.89*unique)*pane,glazing);
   `).replace('#include <emissivemap_fragment>',`
     #include <emissivemap_fragment>
     totalEmissiveRadiance+=vec3(.59,.38,.19)*glazing*pane*windowLight*step(.74,unique)*(.2+.7*fract(unique*270.));
   `);
 };
 return material;
}
function terrain(scene,batch,m){
 const {n,step,min,h}=area.terrain,random=rng(714);
 const geo=grid(n-1,n-1,(a,b,i,j)=>{
   const k=Math.round(a*(n-1)),l=Math.round(b*(n-1));
   return V(min+k*step,h[l*n+k]*.1-5.5,-(min+l*step));
 },{uv:(a,b)=>[a*620,b*620],color:(a,b,p)=>C('#6f8a73').lerp(C('#a4a79b'),random(.0,.51))});
 mesh(scene,geo,m.turf,V(),false,false);const towers=distantHomes();
 for(const [x,y,w,d,a,h,b] of [...area.blocks,...area.extra]){
   const H=h||random.pick([13,18,19,24,33,56,62,80]),paint=random.pick(['#a0a699','#b8b8b0','#9b9792','#aba599','#828b8c']);
   batch.add(box,towers,V(x,b+H*.5-5.5,-y),V(w,H+11,d),a,paint,false,1540);
   if(H>22)batch.add(box,m.plain,V(x,b+H+.26,-y),V(w+.26,.54,d+.26),a,'#999a8e',false,700);
 }
}
function label(text,under,color='#266194',type=0){
 const map=texture(canvas(768,256,(g,w,h)=>{
   g.fillStyle=color;g.fillRect(0,0,w,h);g.fillStyle=g.strokeStyle='#faf8ed';g.lineWidth=6;
   g.beginPath();g.roundRect(10,10,w-20,h-20,16);g.stroke();
   g.textAlign='center';g.textBaseline='middle';
   g.font='bold 90px "Microsoft YaHei",sans-serif';g.fillText(text,w/2,92,w-48);
   g.font='bold 44px "Microsoft YaHei",sans-serif';g.fillText(under,w/2,193,w-48);
 }));
 return mat(0xffffff,.53,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.04});
}
export function street(scene,batch,m){
 terrain(scene,batch,m);
 const r=rng(2236),pale=mat('#ffffff',.39,{emissive:'#ffdda2'}),signs=[];
 const strip=(a,b,h,material,opts={})=>ribbon(scene,material,a,b,h,opts);
 const block=(s,u,h,w,y,d,c,mt=m.plain,cast=true,range=340,rot=yaw(s))=>batch.add(box,mt,P(s,u,h),V(w,y,d),rot,c,cast,range);
 const pole=(s,u,h,rad,length,c,mt=m.steel)=>batch.add(cyl,mt,P(s,u,h),V(rad,length,rad),yaw(s),c,true,310);
 const tilt=s=>new T.Quaternion().setFromEuler(new T.Euler(Math.atan(grade(s)),yaw(s),0,'YXZ'));
 const stripe=(s,u,w,d,c=white,h=.021)=>block(s,u,h,w,.006,d,c,m.plain,false,226,tilt(s));
 const gap=(s,r=0)=>closed(s,0,r);
 const margin=(a,b,side)=>{let prev=a;for(const [x,k,w] of crossings){
     if(k&&side!==k)continue;
     const l=x-w*.5-.3,t=x+w*.5+.3;
     if(l>prev)sidewalk(prev,l,side);prev=t;
   } if(b>prev)sidewalk(prev,b,side)};
 function sidewalk(from,to,side){
   const a=side===1?1.47:-14.8,b=side===1?5.2:-11.07,edge=side===1?a:b,opts={from,to,scale:2.25};
   strip(a,b,.15,m.paver,opts);
   strip(edge-.1,edge+.1,.164,m.kerb,{...opts,scale:3.46});
   fascia(scene,m.kerb,edge-.1*side,-.09,.163,side===-1,opts);
   const cue=side===1?3.58:-13.18;
   strip(cue-.145,cue+.145,.158,tactile,{from,to,us:.29,vs:.29});
   for(const t of [from,to])block(t,(a+b)*.5,.045,b-a,.206,.14,ash);
 }
 const grooves=texture(canvas(128,128,(g,w,h)=>{
   g.fillStyle='#ae9766';g.fillRect(0,0,w,h);
   for(let k=10;k<124;k+=29){g.fillStyle='#837153';g.fillRect(k,8,14,115);g.fillStyle='#cdb580';g.fillRect(k+2,7,11,113)}
   g.fillStyle='#836c51';g.fillRect(0,0,128,3);
 }),true,true), tactile=mat(0xffffff,.9,{map:grooves});
 strip(-11.34,1.74,0,m.road,{scale:7.3,step:1.2});
 for(const [a,b]of [[-1.34,1.45],[-11.05,-8.26]]){
   strip(a,b,.006,m.lane,{us:3.4,vs:5.24,step:1.2});
 }
 for(const side of [1,-1]){
   margin(sMin,sMax,side);
   strip(side===1?1.45:-22,side===1?7:-11.05,-.052,m.road,{scale:5});
   for(let s=sMin;s<sMax;s+=2.5){
     if(closed(s,side,1.4))continue;
     const x=side===1?1.448:-11.048;
     stripe(s,x,.048,2.44,'#b9b4a8',.017);
     if((s-sMin)%17.5===0){
       stripe(s,x-side*.24,.33,.67,'#383b3d',.019);
       for(let j=0;j<11;j++)stripe(s-.30+j*.06,x-side*.24,.3,.021,'#76796d',.026);
     }
   }
 }
 for(const [x,width,c]of [[-1.39,.132,white],[-8.21,.132,white],[-4.94,.117,gold],[-4.66,.117,gold]]){
   strip(x-width*.5,x+width*.5,s=>gap(s)?-.019:.016,mat(c,.84),{step:1.05});
 }
 const wheel=new T.TorusGeometry(.286,.028,5,23).rotateX(PI*.5),arrow=new T.ConeGeometry(.21,.55,3).rotateX(-PI*.5);
 const painted=new Forge();
 for(const x of [-.383,.383])painted.add(wheel,white,V(x,0,0));
 for(const [[x,z],[x1,z1]] of [[[-.38,0],[-.19,-.43]],[[-.19,-.43],[.29,-.41]],[[.29,-.41],[.386,0]],[[.29,-.41],[-.082,0]],[[-.082,0],[-.38,0]],[[-.082,0],[-.226,-.486]],[[-.337,-.48],[-.116,-.48]],[[.257,-.569],[.34,-.581]],[[.257,-.569],[.386,0]]])painted.rod(V(x,0,z),V(x1,0,z1),.035,white);
 const cycle=painted.build();
 for(let s=7;s<sMax;s+=37){
   if(gap(s,4))continue;
   for(const [u,dir]of [[0,1],[-9.6,-1]]){
     batch.add(cycle,m.paint,P(s,u,.021),V(.87,.16,1.37),tilt(s),0xffffff,false,145);
     stripe(s+1.49*dir,u,.093,1.03);
     batch.add(arrow,m.plain,P(s+2.2*dir,u,.022),V(1.66,.022,1.1),tilt(s).multiply(new T.Quaternion().setFromAxisAngle(Y,dir===1?0:PI)),white,false,140);
   }
 }
 for(let s=sMin;s<sMax;s+=6.75){
   if(gap(s,4))continue;
   if((s-sMin)%27===0){
     const u=.55+r(-1,1);
     batch.add(cyl,m.plain,P(s,u,.02),V(.297,.008,.297),tilt(s),'#494640',false,107);
     for(let j=0;j<7;j++)stripe(s-.19+j*.06,u,.37,.016,'#63605c',.028);
   }
 }
 for(const s of lamps){
   for(const side of [1,-1]){
     if(closed(s,side,1.6))continue;
     const x=side===1?1.91:-11.51;
     pole(s,x,3.76,.083,7.34,steel);
     pole(s,x,.64,.152,1.04,'#485963');
     for(const h of [.39,.6])pole(s,x,h,.157,.074,gold);
     batch.rod(P(s,x,6.93),P(s,x-1.27*side,7.61),.058,m.steel,steel);
     batch.rod(P(s,x,7.39),P(s,x-2.67*side,7.72),.063,m.steel,steel);
     block(s,x-2.59*side,7.699,1.17,.128,.434,steel,m.steel);
     block(s,x-2.59*side,7.615,1.02,.048,.337,0xffffff,pale,false,540);
   }
 }

 const banner=(s,x,h,w,mt)=>{
    signs.push(mt);
    const face=mesh(scene,new T.PlaneGeometry(w,w/3),mt,P(s,x,h),false);
    face.rotation.y=yaw(s); block(s+.067,x,h,w+.06,w/3+.046,.11,steel);
 };
 const returns=distantHomes();
 const lens=basic('#66efaf'),off=basic('#322b24');
 for(const [s,k,w,name]of crossings){
     for(const side of (k?[k]:[1,-1])){
       const u=side===1?1.5:-11.1;
       // The cross street fans out from the exact curved, graded kerb
       // to a rectangular section on a continuous raised embankment.
       const join=(v,a,h)=> {
         const across=(v-.5)*w;
         const origin=P(s+across,u,h);
         const exit=P(s,u+side*a,h).addScaledVector(F(s),across);
         return origin.addScaledVector(R(s),side*a).lerp(exit,smooth(0,13,a));
       };
       const mat=grid(14,18,(x,v)=>join(v,x*52,-.012),{reverse:side<0,uv:(x,v)=>[x*9,v*w/6]});
       mesh(scene,mat,m.road,V(),false,true);
       for(let a=0;a<7;a++){
         const mark=grid(1,14,(x,v)=>join(.05+.9*v,1.15+a*.79+x*.42,.023),{reverse:side<0});
         mesh(scene,mark,m.plain,V(),false,true);
       }
       for(const sign of [-1,1]){
         const pos=P(s,u+side*28,-5.1).addScaledVector(F(s),sign*(w/2+1.4));
         batch.add(box,m.plain,pos,V(49,10.48,3.06),yaw(s),'#988e82',false,302);
         for(const offset of [29,46]){
           const pt=P(s,u+side*offset).addScaledVector(F(s),sign*(w/2+10.1));
           const H=(offset===29?17:25)+sign*4;
           batch.add(box,returns,pt.add(V(0,H*.5-6,0)),V(15,H+12,14),yaw(s),sign>0?'#a1998a':'#beb6a5',true,390);
         }
       }
       block(s,u+side*30,-6.08,47,12,w+.17,'#887f70',m.plain,false);
       batch.add(box,returns,P(s,u+side*60,3),V(15,26,w+19),yaw(s),'#b4aea3',true,390);
    }
    for(let a=-10.42;a<1.35;a+=.89)stripe(s-w*.5-2.46,a,.45,3.45);
    if(!k)stripe(s-w*.5-5,-2.99,3.21,.36);
    const t=s-w*.5-15;
    pole(t,1.97,2.84,.075,5.60,steel);
    if(!k||w>14){
       block(t,-1.11,5.42,6.21,.133,.132,ash,m.steel);
       banner(t-.13,-1.41,5.49,5.15,label('前往镇雄四中',name+'   '+(k===1?'↖':k===-1?'←':'↔')));
    }else banner(t-.14,1.97,4.21,3.15,label(name,'镇雄四中   '+(name==='文卫路'||name==='南广路'?'↰':name==='凤山路'&&s<500?'↱':'↑'),'#176890'));
    if(k&&w<11)continue;
    const st=s+w*.5+2;
    pole(st,1.99,2.55,.075,5.1,steel);
    block(st,1.96,4.5,.46,1.3,.24,'#202424');
    for(const i of [0,1,2])batch.add(cyl,i===0?lens:off,P(st-.143,1.96,4.12+i*.394),V(.143,.034,.143),new T.Quaternion().setFromEuler(new T.Euler(PI*.5,yaw(st),0,'YXZ')),0xffffff,false,230);
 }

 // Stone-faced edges of the plateau. Extend the road bed at both ends
 // so the player never sees its cut edge when looking back from a gate.
 const edgeStone=texture(canvas(512,512,(g,w,h)=>{
    g.fillStyle='#625b52';g.fillRect(0,0,w,h);
    for(let j=0;j<12;j++)for(let i=-1;i<5;i++){
      const x=i*128+(j%2)*64,y=j*512/12;
      g.fillStyle=r.pick(['#928c82','#a2998c','#8d897c','#aaa398','#aca693']);
      g.fillRect(x+1,y+1,126,40);g.fillStyle='#e5d7bd99';g.fillRect(x+1,y+1,126,3);
      for(let k=0;k<110;k++){g.fillStyle=r()<.5?'#48453d2d':'#d7d5c629';g.fillRect(x+r(0,123),y+r(0,39),r(2,7),1.6)}
    }
 }),true,true),stone=mat(0xffffff,.91,{map:edgeStone});
 for(const side of [-1,1]){
   const u=side===1?5.2:-14.8;
   fascia(scene,stone,u,-12,.14,side>0,{scale:5});
   for(let s=sMin;s<sMax-2;s+=2){
     if(closed(s+1,side,1.9)||area.schools.some(t=>t.side===side&&Math.abs(t.s-s)<43))continue;
     if(!park(s,side))continue;
     const x=u+side*.26;
     block(s+1,x,.36,.65,.76,2.07,'#eee9e4',stone,true,236,tilt(s+1));
     block(s+1,x,.79,.76,.108,2.08,'#d8d2b9',m.plain,true,236,tilt(s+1));
     if((s-sMin)%6===0)block(s,x,.68,.68,1.12,.51,'#9d998c',m.plain,true,195);
   }
 }
 const relief=distantHomes();
 for(const dir of [-1,1]){
   const end=dir>0?sMax:sMin;
   const q=P(end,-4.8,-.24).addScaledVector(F(end),dir*27);
   batch.add(box,m.road,q,V(12.57,.45,54),yaw(end),'#787875',false,270);
   for(const side of [-1,1]){
     const edge=q.clone().addScaledVector(R(end),8.24*side);
     batch.add(box,m.plain,edge,V(4.18,.74,54),yaw(end),'#9e9c94',false,244);
     for(let i=0;i<2;i++){
       const anchor=edge.clone().addScaledVector(R(end),11*side).addScaledVector(F(end),dir*(i*23-16));
       const H=i===0?26:32;
       batch.add(box,relief,anchor.add(V(0,H/2-8,0)),V(17,H+16,21),yaw(end),i?'#b0aca6':'#807972',true,352);
     }
   }
   for(const side of [-1,0,1]){
     const pos=q.clone().addScaledVector(F(end),dir*35).addScaledVector(R(end),side*28);
     const H=side===0?24:35;
     batch.add(box,relief,pos.add(V(0,H/2-8,0)),V(27,H+16,17),yaw(end),side?'#9d9b91':'#b9ae9b',true,352);
   }
 }
 return light=>{
   cityLights.value=light.lamps;
   pale.emissiveIntensity=light.lamps*5;
   for(const sign of signs)sign.emissiveIntensity=.035+.39*light.lamps;
 };
}
