import {T,V,Y,C,PI,sin,cos,min,max,abs,mix,rng,mat,texture,canvas,Forge,cyl,grid} from './geo.js';
import {area,P,yaw} from './route.js';

// The entrance designs interpret the local exam-site photos from June 2020
// (thepaper.cn/newsDetail_forward_7827883) and the county education bureau's
// No. 1 School profile. Dimensions, interiors and grades are illustrative.
// Local +X is towards the street. The entrance stays level even on a hill.
const face=new T.PlaneGeometry(1,1).rotateY(PI/2);
const silver='#b4bec0',iron='#384248',cream='#efe9dd',slate='#5e686c';
const tube=new T.CylinderGeometry(1,1,1,7);
const little=new T.IcosahedronGeometry(1,1),twig=new T.IcosahedronGeometry(1,0);
const tub=new T.CylinderGeometry(.45,.291,.481,13);

function schoolMaterials(){
  const r=rng(615);
  const windowMap=texture(canvas(1024,512,g=>{
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){
      g.save();g.translate(i*128,j*128);
      const grad=g.createLinearGradient(0,0,0,128);
      grad.addColorStop(0,'#16272f');grad.addColorStop(.59,r.pick(['#37505a','#52676b','#4e6974','#4a5959']));grad.addColorStop(1,'#779296');
      g.fillStyle=grad;g.fillRect(0,0,128,128);
      if(r()<.68){
        const w=r(13,91);
        g.fillStyle=r.pick(['#e7d6a667','#97babb86','#cdc3b570']);g.fillRect(0,0,w,128);
        for(let k=0;k<w;k+=6){g.fillStyle='#27353544';g.fillRect(k,2,2.7,128)}
      }
      g.fillStyle='#a6dbf01a';g.beginPath();g.moveTo(0,59);g.lineTo(128,21);g.lineTo(128,46);g.lineTo(0,88);g.fill();
      g.fillStyle='#222e30';g.fillRect(0,0,128,8);g.fillRect(0,0,6,128);g.fillRect(0,29,128,5);g.fillRect(62,31,5,97);
      g.fillStyle='#b6bfbe';g.fillRect(0,0,3,128);g.fillRect(0,28,128,2);g.fillRect(63,30,2,98);g.fillRect(0,124,128,4);
      g.fillStyle='#0b171f73';g.fillRect(0,0,128,12);g.restore();
    }
  }),true,true);
  const nightMap=texture(canvas(1024,512,g=>{
    g.fillStyle='#000';g.fillRect(0,0,1024,512);
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){
      if(r()<.54)continue;
      g.save();g.translate(i*128,j*128);
      g.globalAlpha=r(.33,.82);g.fillStyle=r.pick(['#ffe6b5','#ddeeff','#fff2dc']);g.fillRect(6,8,120,115);
      g.fillStyle='#15191c';g.globalAlpha=.95;g.fillRect(0,26,128,8);g.fillRect(61,28,7,96);
      g.globalAlpha=.81;g.fillStyle='#fffde7';g.fillRect(23,17,82,4);
      g.restore();
    }
  }),true,true);
  const panes=mat('#fafbf8',.21,{vertexColors:true,map:windowMap,metalness:.24,emissiveMap:nightMap,emissive:0xffffff,emissiveIntensity:0});
  const surface=texture(canvas(512,512,g=>{
    g.fillStyle='#f4f2ef';g.fillRect(0,0,512,512);
    for(let n=0;n<31000;n++){
      g.fillStyle=n%2?'#5933181c':'#ffffff26';g.fillRect(r(0,512),r(0,512),1.5,r(1.2,3.9));
    }
    for(let n=0;n<95;n++){
      const x=r(0,512),y=r(0,512),h=r(10,182),a=g.createLinearGradient(0,y,0,y+h);
      a.addColorStop(0,'#53392011');a.addColorStop(1,'#70533300');g.fillStyle=a;g.fillRect(x,y,r(2,9),h);
    }
  }),true,true);
  const walls=mat('#fffcf8',.79,{map:surface,vertexColors:true});
  const lamps=mat('#fff4da',.54,{vertexColors:true,emissive:0xffe0a5,emissiveIntensity:0});
  return {panes,walls,lamps};
}

function masonry(f){
  const g=f.build(),{position:p,uv,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
    uv.setXY(i,(abs(n.getX(i))>.51?p.getZ(i):p.getX(i))/4.2,(abs(n.getY(i))>.55?p.getZ(i):p.getY(i))/4.2);
  }
  return g;
}

function buildCampus(batch,m,compact,materials,school,lettering){
  const {side,s,u,name,kind}=school;
  const high=kind==='high',four=kind==='four',junior=kind==='junior';
  const r=rng(high?467:four?273:1603),angle=yaw(s)+(side===1?PI:0),base=P(s,u,.15);
  const world=(x,y,z)=>V(x,y,z).applyAxisAngle(Y,angle).add(base);
  const local=(dz,depth=0)=>P(s+side*dz,u+side*depth,.15).sub(base).applyAxisAngle(Y,-angle);
  const mass=new Forge(),trim=new Forge(),windows=new Forge(),fixtures=new Forge(),light=new Forge();
  const wall=(x,y,z,a,b,c,col,rot=0)=>mass.block(V(x,y,z),V(a,b,c),col,rot);
  const bar=(x,y,z,a,b,c,col,rot=0)=>trim.block(V(x,y,z),V(a,b,c),col,rot);
  const led=(x,y,z,a,b,c,col=cream,rot=0)=>light.block(V(x,y,z),V(a,b,c),col,rot);
  const rod=(a,b,rad,col=silver)=>trim.rod(a,b,rad,col,tube);
  const accent=high?'#eda13c':four?'#ea9f74':'#d996a1';
  let shift=0;
  function glass(x,y,z,w,h,n=1,turn=0){
    const geo=face.clone(),a=geo.attributes.uv,offset=shift++;
    for(let j=0;j<a.count;j++)a.setXY(j,(a.getX(j)*n+offset%8)/8,(a.getY(j)+(offset*3%4))/4);
    windows.add(geo,0xffffff,V(x,y,z),V(1,h,w),turn);
  }
  // A cutout texture for each distinct plaque, rendered directly onto its backing.
  function text(str,x,y,z,w,h,ink,bg,turn=0,options={}){
    const {column=false,brush=false,lightness=.64,trimColor='',dot=false}=options;
    const a=column?192:compact?768:1536,b=column?1536:Math.round(max(84,a*h/w));
    const map=texture(canvas(a,b,g=>{
      if(bg){g.fillStyle=bg;g.fillRect(0,0,a,b)}
      if(trimColor){g.strokeStyle=trimColor;g.lineWidth=min(a,b)*.021;g.strokeRect(5,5,a-10,b-10)}
      const family=brush?'"KaiTi","STKaiti","Microsoft YaHei",serif':'"Microsoft YaHei",sans-serif';
      g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
      if(column){
        const pitch=(b-56)/str.length;
        g.font='bold '+min(pitch*.932,a*.779)+'px '+family;
        Array.from(str).forEach((ch,j)=>g.fillText(ch,a*.5,28+pitch*(j+.514),a*.83));
      }else{
        g.font='bold '+min(b*.848,a/str.length*1.12)+'px '+family;
        if(brush){g.shadowColor='#34101266';g.shadowOffsetX=3;g.shadowOffsetY=4;g.shadowBlur=4}
        g.fillText(str,a/2,b*.525,a*.95);
        if(dot){g.fillStyle='#070d1480';for(let j=0;j<b;j+=5)g.fillRect(0,j,a,1.33)}
      }
    }));
    const material=mat('#fffcf9',.44,{map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:0,alphaTest:bg?0:.31});
    lettering.push([material,lightness]);
    batch.add(face,material,world(x,y,z),V(1,h,w),angle+turn,0xffffff,false,320);
  }
  function shrub(x,y,z,radius,flower=false){
    fixtures.add(little,r.pick(['#476137','#557133','#4f783c']),V(x,y+.62*radius,z),V(radius*.87,radius*.86,radius));
    for(let i=0;i<(compact?4:9);i++){
      const a=i*2.4;
      fixtures.add(twig,flower&&i%4===0?'#b84942':r.pick(['#629343','#486b39','#74934b']),
        V(x+sin(a)*radius*.62,y+radius*r(.69,1.14),z+cos(a)*radius*.63),V(.421,.48,.407).multiplyScalar(radius),a);
    }
  }
  function planter(x,y,z){
    fixtures.add(tub,'#854634',V(x,y+.254,z));
    for(const h of [.081,.398,.461])fixtures.add(cyl,h>.39?'#cca878':'#573935',V(x,y+h,z),V(.34+.32*h,.038,.34+.32*h));
    shrub(x,y+.45,z,.498);
  }
  function treetop(x,y,z,size){
    const h=r(2.12,3.02)*size;
    fixtures.add(cyl,'#705039',V(x,y+h*.47,z),V(.107*size,h,.107*size));
    for(let i=0;i<6;i++){
      const a=i*2.399,b=V(x+sin(a)*size,y+h+r(.41,1.61)*size,z+cos(a)*size);
      fixtures.rod(V(x,y+h*.6,z),b,.048,'#644a38',tube);
      fixtures.add(little,r.pick(['#456532','#578246','#607a37','#395f34']),b,V(1.136,1.427,1.228).multiplyScalar(size),a);
    }
  }

  // Fit the rectangular stairs behind a chord of the curved curb. The lip
  // is raised above the uphill corner and the lower apron follows the grade.
  const gateHalf=high?10.4:7.2;
  let setback=.29,crown=0;
  for(let i=-8;i<=8;i++){
    const p=local(i*gateHalf/8);
    setback=max(setback,.24-p.x);crown=max(crown,p.y);
  }
  // Set back the platform on the uphill site to allow a sloped landing.
  if(four)setback+=1.29;
  const run=four?8:junior?4:2,top=crown+.154*run,entry=-setback;
  const deck=entry-run*.355,front=deck-(four?2.42:1.59);
  const inset=high?17.8:four?12.4:15.4;
  const rear=front-inset;
  // Road-aligned, stepped fence; vary the retaining wall to absorb the grade.
  for(const sign of [-1,1]){
    let prev=null;
    for(let i=0;i<=10;i++){
      const dz=sign*mix(gateHalf,39.6,i/10),p=local(dz,.25);
      if(prev){
        const mid=prev.clone().lerp(p,.5),dir=p.clone().sub(prev);
        const len=Math.hypot(dir.x,dir.z),az=Math.atan2(dir.x,dir.z);
        const baseY=max(prev.y,p.y)+.354,low=min(prev.y,p.y)-1.27;
        wall(mid.x,(baseY+low)/2,mid.z,.419,baseY-low,len+.064,slate,az);
        wall(mid.x,baseY+.045,mid.z,.496,.137,len+.08,cream,az);
        for(const y of [.224,1.243,1.445])bar(mid.x,baseY+y,mid.z,.046,.055,len,iron,az);
        const count=Math.ceil(len/(compact?.33:.18));
        for(let j=1;j<count;j++){
          const at=prev.clone().lerp(p,j/count);
          bar(at.x,baseY+.801,at.z,.032,1.426,.032,iron,az);
        }
      }
      const column=local(dz,.257);
      wall(column.x,p.y+.574,p.z,.582,3.24,.582,i%3===0?accent:cream);
      wall(column.x,p.y+2.216,p.z,.681,.124,.681,slate);
      if(i%3===0)led(column.x,p.y+2.421,p.z,.369,.302,.369);
      prev=p;
    }
  }
  // Steps are split into shallow risers, caps, nosings and side rails.
  const stairW=four?9.73:junior?10.34:18.21;
  const n=16;
  const apron=grid(n,1,(v,t)=>{
    const dz=(v*2-1)*gateHalf,curb=local(dz,-.04);
    return curb.lerp(V(entry-.008,crown,dz),t).add(V(0,.005,0));
  },{reverse:true});
  mass.add(apron,'#c8c5be');
  for(let i=0;i<run;i++){
    const x=entry-(i+.5)*.355,h=crown+.154*(i+1);
    wall(x,(h-1.3)/2,0,.36,h+1.3,stairW,'#948c82');
    wall(x,h-.026,0,.381,.052,stairW+.02,'#d2d1ca');
    bar(x+.119,h+.003,0,.018,.006,stairW-.073,iron);
  }
  for(const sign of [-1,1]){
    const z=sign*(stairW/2-.225),x0=entry-.114,x1=deck-.621;
    if(!high)for(const dx of [0,.433,1]){
      const point=V(mix(x0,x1,dx),mix(crown+.148,top,dx),z);
      rod(point.clone().add(V(0,-.196,0)),point.clone().add(V(0,.917,0)),.042);
    }
    if(!high)for(const y of [.563,.903])rod(V(x0,crown+.15+y,z),V(x1,top+y,z),.039);
    wall((deck+entry)/2,(top-1.4)/2,sign*(stairW*.5+.297),entry-deck+.124,top+1.4,.602,'#877e73');
    wall((deck+entry)/2,top+.035,sign*(stairW*.5+.297),entry-deck+.167,.085,.657,'#d8d4c9');
    const sideW=gateHalf-stairW*.5-.61;
    wall((deck+entry)/2,(top-1.523)/2,sign*(gateHalf-sideW*.5),entry-deck+.031,top+1.358,sideW,'#948f82');
    for(let i=0;i<run;i+=2)shrub(entry-.371-i*.355,top-.192,sign*(gateHalf-sideW*.5),min(.47,sideW*.5),true);
    planter(deck-.644,top,sign*(stairW*.5+.264));
  }

  // Courtyard floor, planted terraces and tall retaining walls. Trim the
  // outer planting edge to the exact path rather than a long straight curb.
  const courtFront=deck-.014,back=rear-12.42;
  wall((courtFront+back)/2,top-4.1,0,courtFront-back,8.2,69.5,'#99948b');
  wall((courtFront+back)/2,top-.041,0,courtFront-back+.018,.099,69.59,'#c7c5bd');
  for(const k of [-1,1]){
    const apronStrip=grid(28,3,(a,b)=>{
      const p=local(k*mix(gateHalf,34.1,a),.253);
      return V(mix(p.x,courtFront-.09,b),mix(p.y+.18,top+.029,b),p.z);
    },{reverse:k===1});
    mass.add(apronStrip,'#758250');
    for(let j=0;j<11;j++){
      const dz=k*mix(gateHalf+1.1,32,j/10),p=local(dz,.884);
      shrub(p.x,mix(p.y+.17,top,.159),p.z,.612,j%2===1);
    }
    for(let n=0;n<4;n++){
      const z=k*(13.7+n*5.81);
      treetop(high?front-1.31:(n===0?front+1.18:front-2.28),top,z,r(.81,1.17));
    }
    const z=k*(gateHalf+2.26);
    wall(front-4,top+.15,z,6.02,.322,1.624,'#a69682');
    for(let j=0;j<6;j++)shrub(front-1.64-j*.916,top+.32,z,.687,j%2===0);
    if(k===1)for(let j=0;j<6;j++)bar(front-1.229-j*1.785,top+.018,0,.017,.012,2*gateHalf,'#918f88');
    // A shallow, continuous curb along both sides of the approach.
    bar(front-5.63,top+.018,k*5,11.18,.022,.097,cream);
  }

  // An open corridor in front of the classrooms. Stagger the taller stair
  // volumes to break the skyline as seen from the street.
  function teachingBlock(x,z,w,floors,depth,color){
    const pitch=3.62,h=pitch*floors,wx=x-depth/2,mid=top+h/2;
    const count=Math.round(w/3.42),bay=w/count;
    wall(wx,mid,z,depth,h,w,high?'#d6d4ce':'#dfd6c6');
    wall(wx,top+.362,z,depth+.31,.783,w+.4,slate);
    for(let j=0;j<=floors;j++){
      const y=top+j*pitch;
      wall(wx+.804,y+.016,z,depth+1.996,.265,w+.262,cream);
      if(j===floors)break;
      glass(x+.027,y+1.971,z,w-.213,2.54,count*2);
      wall(x+1.738,y+.544,z,.218,junior?1.294:.759,w+.31,color);
      bar(x+1.748,y+1.152,z,.075,.063,w+.236,iron);
      if(!junior)for(let k=0;k<count*3;k++)bar(x+1.753,y+.997,z+w*((k+.5)/(count*3)-.5),.036,.371,.033,iron);
      for(const n of [-1,1]){
        glass(wx,y+1.883,z+n*(w/2+.036),depth-.635,2.081,4,-n*PI/2);
        wall(wx,y+3.284,z+n*(w/2+.174),depth+.183,.32,.562,color);
      }
      for(let k=0;k<count;k+=3)led(x+1.14,y+pitch-.147,z+(k+.51)*bay-w/2,.139,.049,1.528);
    }
    for(let j=0;j<=count;j++){
      const dz=z+w*(j/count-.5);
      wall(x+.228,mid,dz,1.064,h,j%3===0?.661:.275,cream);
      if(!junior&&j%2===0)wall(x+1.613,mid,dz,.448,h,.334,color);
      if(j%3===0)bar(x+1.895,mid,dz,.086,h,.094,silver);
    }
    for(const k of [-1,1]){
      wall(x+.714,mid,z+k*w/2,2.366,h,.548,color);
      wall(wx,mid,z+k*w/2,1.089,h,.418,color);
    }
    wall(wx+.761,top+h+.314,z,depth+2.157,.598,w+.523,color);
    wall(wx+.761,top+h+.668,z,depth+2.446,.141,w+.66,cream);
    wall(wx,top+h+1.233,z+w*.179,depth*.723,2.126,w*.24,'#d7d3c9');
    wall(wx,top+h+2.328,z+w*.179,depth*.771,.227,w*.263,slate);
    return h;
  }
  const roof=teachingBlock(rear,0,55.4,high?5:6,10.83,accent);
  if(high){
    for(const k of [-1,1]){
      const x=front-(k>0?3.49:5.08),w=k>0?16.7:14.6,z=k*23.17,h=3.651*(k>0?4:3);
      wall(x-4,top+h/2,z,8,h,w,'#eeeeeb');
      for(let n=0;n<h/3.651-.01;n++){
        const y=top+1.993+n*3.651;
        glass(x+.042,y,z,w-1.351,2.295,9);
        glass(x-4,y,z-k*(w/2+.034),6.412,2.321,4,k*PI/2);
        wall(x+.131,y+1.781,z,.583,1.363,w,accent);
      }
      for(let n=0;n<=7;n++)wall(x+.37,top+1.8+h*.5,z+(w-.654)*(n/7-.5),.546,h-2.92,n%7===0?.831:.233,accent);
      wall(x-4,top+h+.276,z,8.86,.54,w+.443,accent);
      wall(x-4,top+h+.601,z,8.98,.126,w+.547,cream);
    }
  }else{
    const z=junior?10.64:-12.03;
    wall(rear+1.028,top+roof*.5+.477,z,2.431,roof+1.347,7.852,accent);
    for(let n=0;n<6;n++)glass(rear+2.257,top+1.839+n*3.62,z,1.105,2.339);
    for(const k of [-1,1]){
      wall(rear+2.225,top+roof*.5,z+k*2.128,.255,roof-.754,1.689,cream);
      if(junior)text(k>0?'团结勤奋 求实创新':'自尊互爱 健美修朴',rear+2.367,top+roof*.5,z+k*2.128,1.473,roof-2,'#352725',null,0,{column:true,brush:true,lightness:.026});
    }
  }

  function retract(x,y,z,w,count){
    for(let j=0;j<count;j++){
      const p=z+w*(j/count-.5),n=p+w/count;
      for(const k of [-1,1])rod(V(x+k*.036,y+.227,k>0?p:n),V(x+k*.036,y+1.293,k>0?n:p),.021);
      if(j%2===0){
        bar(x,y+.797,p,.097,1.44,.059,silver);
        trim.add(tube,iron,V(x,y+.102,p),V(.106,.129,.106),V(0,0,PI/2));
      }
    }
    for(const h of [.273,1.357])bar(x,y+h,z,.097,.055,w,silver);
  }

  if(high){
    retract(front-1.451,top,0,22.46,53);
    for(const k of [-1,1]){
      const z=k*11.26;
      wall(front-1.16,top+1.633,z,1.268,3.274,1.38,'#867a70');
      wall(front-1.16,top+3.294,z,1.412,.136,1.495,cream);
      led(front-1.16,top+3.58,z,.49,.521,.653);
      planter(front+.19,top,z);
    }
    // Sculpt the inscription stone from vertical sections with a near-flat
    // front inset surrounded by broad split faces and a chipped upper edge.
    const turn=side*.205,root=V(front+.092,top+.397,0);
    function pos(x,y,z){return V(x,y,z).applyAxisAngle(Y,turn).add(root)}
    const shape=[[-5.13,.167],[-4.817,1.936],[-3.62,2.757],[-2.581,2.681],[-1.733,2.992],[-.82,2.982],[.274,3.204],[1.457,3.263],[2.859,2.886],[3.662,2.167],[4.381,1.81],[4.841,.227]];
    const slab=grid(shape.length-1,8,(_a,_b,i,j)=>{
      const [z,h]=shape[i];
      const back=[[-.76,-.132],[-1.023,h*.615],[-.619,h*.902],[-.113,h],[.511,h*.918],[.802,min(h*.826,2.156)],[.853,min(h*.528,1.209)],[.796,.263],[.685,-.11]][j];
      return V(back[0]+(j>=5&&j<8?r(-.007,.007):r(-.134,.112)),back[1],z);
    },{color:(a,b,i,j)=>C(j<4?'#c6ae94':'#f2dfc5').multiplyScalar(r(.71,1.096))});
    mass.add(slab,0xffffff,root,undefined,turn);
    // The entrance stone bears the shorter school name in the reference.
    const p=pos(.881,1.358,0);
    text(name.replace('县',''),p.x,p.y,p.z,7.337,1.245,'#bb241a',null,turn,{brush:true,lightness:.74});
    for(const [h,rad,color] of [[.197,1,'#8d8982'],[.387,.982,'#ded9cc'],[.445,.93,'#67773a']])
      trim.add(new T.CylinderGeometry(1,1,h<.24?.382:.098,42),color,V(front-.29,top+h,0),V(1.37*rad,1,6.668*rad),turn);
    for(let n=-11;n<=11;n++){
      const pt=pos(.843,0,n*.49);
      shrub(pt.x,top+.47,pt.z,.174,n%2===0);
    }
    const z=-side*11.26;
    text(name,front-.517,top+1.7,z,.575,2.726,'#f0d188','#663727',0,{column:true,brush:true,trimColor:'#dabc6e'});
  }else{
    // The Wenwei Road entrance has a passage cut through the apricot facade.
    const h=four?12.34:8.6;
    for(const k of [-1,1]){
      const z=k*11.452;
      wall(front-2.907,top+h*.5,z,5.821,h,13.956,accent);
      wall(front-2.811,top+.24,z,6.072,.514,14.002,'#535a55');
      wall(front-2.855,top+h+.066,z,6.128,.174,14.12,cream);
      for(let n=0;n<(four?3:2);n++){
        const y=top+2.15+n*4.051;
        wall(front+.042,y+1.776,z,.154,.155,13.96,cream);
        for(let i=0;i<3;i++){
          const dz=k*(6.48+4.463*i);
          glass(front+.035,y,dz,2.411,2.306,2);
          bar(front+.127,y-1.16,dz,.398,.11,2.637,slate);
          for(let l=-5;l<=5;l++)bar(front+.129,y,dz+l*.219,.026,2.298,.025,silver);
          for(const f of [-1,0,1])bar(front+.13,y+f*.988,dz,.042,.029,2.433,silver);
        }
      }
      wall(front-2.537,top+2.129,4.469*k,5.186,4.248,.247,cream);
      for(let j=0;j<3;j++){
        const x=front-1.02-j*.671;
        bar(x,top+1.8,k*4.317,.63,3.618,.111,'#65382c');
        for(const dy of [.18,2.652,3.372])bar(x,top+dy,k*4.252,.64,.065,.056,'#d1ae78');
      }
      for(let j=0;j<3;j++)planter(front+.694,top,k*(5.814+1.403*j));
      bar(front+.369,top+4.527,k*4.584,1.04,.23,.27,iron);
      led(front+.591,top+4.392,k*4.584,.558,.072,.231);
    }
    wall(front-2.934,top+4.992,0,5.89,1.396,8.983,cream);
    wall(front-2.968,top+h-.662,0,5.958,1.368,9.009,accent);
    wall(front-5.673,top+(h+4.34)/2,0,.582,h-4.271,9.108,'#b59c88');
    for(let j=0;j<(four?2:1);j++){
      const y=top+5.371+j*3.641;
      glass(front-5.326,y+1.91,0,8.378,2.571,6);
      wall(front-2.474,y+.328,0,5.097,.942,9.061,accent);
      bar(front+.097,y+1.091,0,.09,.078,9.057,silver);
    }
    for(const y of [4.438,5.633])wall(front+.722,top+y,0,1.988,.158,10.284,'#a6b2be');
    wall(front+1.284,top+5.022,0,.568,1.028,9.873,iron);
    text(name,front+1.581,top+5.013,0,9.672,.995,'#ff4933','#242634',0,{lightness:1.49,dot:true});
    text(name,front+.165,top+2.134,-4.839,.524,2.982,'#f7dc90','#633719',0,{column:true,brush:true,trimColor:'#c4a465'});
    if(four)text('文卫路 119号',front+.211,top+2.572,-5.84,1.26,.416,'#fff9dc','#20527e');
    for(let j=0;j<3;j++){
      const z=-3.431+j*1.116;
      bar(front-.423,top+.543,z,.954,1.071,.262,silver);
      bar(front-.428,top+1.097,z,.979,.053,.304,iron);
      bar(front-.4,top+.699,z+.234,.081,.524,.463,'#305580',V(-.129,0,0));
      led(front+.066,top+.931,z,.019,.033,.125);
    }
    retract(front-.461,top,1.722,4.582,11);
    for(let k=0;k<5;k++)led(front-.511-k*1.228,top+4.261,0,.14,.052,1.924);
    for(let n=0;n<8;n++)bar(front-.388,top+1.187,-.58+n*.632,.117,.105,.317,'#edbf45');
    for(let n=0;n<5;n++){
      bar(front+.297,top+3.931,n*1.886-3.779,.139,.108,.158,iron);
      led(front+.307,top+3.856,n*1.886-3.779,.121,.062,.133);
    }
  }

  batch.add(masonry(mass),materials.walls,base,undefined,angle,0xffffff,true,576);
  batch.add(windows.build(),materials.panes,base,undefined,angle,0xffffff,false,568);
  batch.add(trim.build(),m.paint,base,undefined,angle,0xffffff,true,compact?168:249);
  batch.add(fixtures.build(),m.paint,base,undefined,angle,0xffffff,true,compact?165:227);
  batch.add(light.build(),materials.lamps,base,undefined,angle,0xffffff,false,290);
}

export function campus(scene,batch,m,compact){
  const materials=schoolMaterials(),lettering=[];
  for(const school of area.schools)buildCampus(batch,m,compact,materials,school,lettering);
  return light=>{
    const t=light.lamps;
    materials.lamps.emissiveIntensity=.093+2.79*t;
    materials.panes.emissiveIntensity=.83*t;
    for(const [material,intensity] of lettering)material.emissiveIntensity=.087+intensity*t;
  };
}
