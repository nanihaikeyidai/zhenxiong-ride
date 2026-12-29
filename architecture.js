import {T,V,Y,PI,TAU,sin,cos,abs,max,min,rng,Forge,texture,canvas,mat,box,cyl} from './geo.js';
import {P,F,R,yaw,start,finish,area,clearLot} from './route.js';
import {stores} from './frontage.js';

// Buildings use metres, with the front at x=0, increasing x towards the road.
// The route anchors the sites. Facade details are architectural interpretations.
const face=new T.PlaneGeometry(1,1).rotateY(PI/2);
const zinc='#979c9c',iron='#50585b',stone='#b4b0a8';
function evening(seed){
  const r=rng(seed);
  return texture(canvas(384,512,g=>{
    g.fillStyle='black';g.fillRect(0,0,384,512);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      if(r()<.59)continue;
      g.save();g.translate(i*48,j*64);
      g.fillStyle=r.pick(['#fecc84','#ffd899','#fee4bc','#b6d2d7','#dab595','#ffd585']);
      g.globalAlpha=r(.32,.94);g.fillRect(3,5,41,54);
      g.fillStyle='#15364b';g.globalAlpha=.73;
      g.fillRect(22,3,2,54);g.fillRect(3,43,41,2);
      if(r()<.53)g.fillRect(r()<.42?3:23,5,r(7,18),54);
      if(r()<.55){g.globalAlpha=.47;g.fillRect(3,4,42,r(6,23))}
      g.restore();
    }
  }),true,true);
}
function windows(seed,classic=false){
  const r=rng(seed);
  const tex=texture(canvas(768,1024,(g,w,h)=>{
    const cw=96,ch=128;
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      g.save();g.translate(i*cw,j*ch);
      const l=classic?r.pick(['#384947','#4a656c','#485759','#567679','#394c53']):r.pick(['#38616e','#4e7780','#446c77','#365766','#577680']);
      const glass=g.createLinearGradient(0,0,0,ch);
      glass.addColorStop(0,'#192d34');glass.addColorStop(.11,'#253c44');glass.addColorStop(.38,l);glass.addColorStop(1,'#92acad');
      g.fillStyle=glass;g.fillRect(0,0,cw,ch);
      if(r()<.71){
        const a=r(14,70);
        g.fillStyle=r.pick(['#9fa69677','#b2b09d6a','#c6b99f80','#c1c6bd66']);
        g.fillRect(6,10,a,100);
        g.fillStyle='rgba(13,26,39,.18)';
        for(let i=0;i<a;i+=7)g.fillRect(6+i,10,3,99);
      }
      if(r()<.45){
        const a=r(16,76);
        g.fillStyle=r.pick(['#847c67','#9ba39e','#717e7b','#ccd1c2','#d1b592']);g.fillRect(6,7,84,a);
        g.fillStyle='#11273445';for(let k=8;k<a;k+=4)g.fillRect(6,k,84,1);
      }
      g.fillStyle='#9cafaa61';
      g.beginPath();g.moveTo(cw,29);g.lineTo(cw,52);g.lineTo(0,93);g.lineTo(0,71);g.fill();
      g.strokeStyle='#1f353a';g.lineWidth=6;g.strokeRect(0,0,cw,ch);
      g.fillStyle='#314449';g.fillRect(44,3,4,ch);g.fillRect(3,89,92,5);
      g.fillStyle='#bbc5b7';g.fillRect(1,0,1.6,ch);g.fillRect(43,3,1.6,ch);g.fillRect(1,88,93,1.3);
      g.fillStyle='#18282c78';g.fillRect(1,2,92,7);g.fillRect(4,4,7,120);
      if(classic){
        g.fillStyle='#cec5b3';g.fillRect(0,118,96,10);g.fillRect(0,0,4,128);g.fillRect(92,0,4,128);
        g.fillStyle='#928b7f';g.fillRect(0,120,96,7);
      }
      g.restore();
    }
  }),true,true);
  return tex;
}

// A tile spans 4.8 m. Mortar, stained ceramic, run-off and corresponding
// tangent normals are generated once, never fetched from a texture library.
function ceramic(){
  const r=rng(704),n=768;
  const map=texture(canvas(n,n,g=>{
    g.fillStyle='#cecac4';g.fillRect(0,0,n,n);
    for(let y=0;y<n;y+=16)for(let x=0;x<n;x+=32){
      const c=r.int(232,255);
      g.fillStyle='rgb('+c+','+(c-1)+','+(c-3)+')';g.fillRect(x+1,y+1,31,15);
    }
    for(let j=0;j<147;j++){
      const x=r(0,n),y=r(0,n),l=r(34,295);
      const grad=g.createLinearGradient(0,y,0,y+l);
      grad.addColorStop(0,'#65452918');grad.addColorStop(1,'#31251e00');g.fillStyle=grad;
      g.fillRect(x,y,r(1.5,13),l);
    }
    for(let j=0;j<27053;j++){
      g.fillStyle=j%2?'#5f534717':'#ffffff2c';g.fillRect(r(0,n),r(0,n),1.5,1.5);
    }
  }),true,true);
  const normal=texture(canvas(n,n,g=>{
    g.fillStyle='#8080ff';g.fillRect(0,0,n,n);
    for(let x=0;x<n;x+=32){
      g.fillStyle='#b180ef';g.fillRect(x,0,1,n);
      g.fillStyle='#4f80ef';g.fillRect(x+1,0,1,n);
    }
    for(let y=0;y<n;y+=16){
      g.fillStyle='#804fef';g.fillRect(0,y,n,1);
      g.fillStyle='#80b1ef';g.fillRect(0,y+1,n,1);
    }
  }),false,true);
  return mat('#ffffff',.72,{vertexColors:true,map,normalMap:normal,normalScale:new T.Vector2(.48,.48)});
}
function tiled(f){
  const g=f.build(),{uv,position:p,normal:n}=g.attributes;
  for(let i=0;i<uv.count;i++){
    const u=abs(n.getX(i))>.6?-p.getZ(i):p.getX(i);
    const v=abs(n.getY(i))>.6?p.getZ(i):p.getY(i);
    uv.setXY(i,u/4.8,v/4.8);
  }
  return g;
}
function panes(w,h,d,cols,floors,offset=0){
  const g=new T.BoxGeometry(d,h,w),a=g.attributes.uv;
  for(let i=0;i<a.count;i++){
    const count=i>=16?Math.round(cols*d/w):cols;
    a.setXY(i,(a.getX(i)*count+offset)/8,(a.getY(i)*floors+offset)/8);
  }
  return g;
}
function aircon(){
  const fan=texture(canvas(192,128,g=>{
    g.fillStyle='#d5d4ca';g.fillRect(0,0,192,128);
    const circle=(r,c,w)=>{g.beginPath();g.arc(65,64,r,0,TAU);g.lineWidth=w;g.strokeStyle=c;g.stroke()};
    circle(29,'#373e3d',53);circle(54,'#8d8c84',5);
    for(let i=0;i<12;i++)circle(4+i*4.36,'#a5a498',2.2);
    for(let i=0;i<14;i++){
      g.beginPath();g.moveTo(65,64);g.lineTo(65+sin(i/7*PI)*54,64+cos(i/7*PI)*54);
      g.strokeStyle='#cccabd';g.lineWidth=2;g.stroke();
    }
    g.fillStyle='#426976';g.fillRect(132,19,45,14);g.fillStyle='#873526';g.fillRect(139,35,38,4);
    g.fillStyle='#6c706c';for(let j=0;j<6;j++)g.fillRect(129,68+j*7,48,3);
    g.strokeStyle='#8d8d84';g.lineWidth=3;g.strokeRect(2,2,188,124);
  }));
  return mat('#ffffff',.58,{map:fan});
}

function building(id,bays,levels,variant){
  const r=rng(211+id*541),modern=variant===3,brick=variant===1,balconies=variant===0||brick;
  const w=bays*6,d=modern?18:13.6,step=modern?3.54:3.07,bottom=4.25,h=step*levels,top=h+bottom;
  const x=-d*.5,mid=bottom+h*.5,body=new Forge(),glass=new Forge(),trim=new Forge(),detail=new Forge(),fans=new Forge();
  const render=modern?'#c8cdca':brick?'#dbcabb':r.pick(['#c5bfb1','#d8d5ca','#d3c4a8','#c6c9bd','#e2dbd1']);
  const accent=modern?'#626f73':brick?'#a45c4a':r.pick(['#987063','#c1ac91','#6c807e','#b1a189','#7e776d']);
  const edge=modern?'#e7e7df':'#d9d7cb',soffit='#817e74',paver=brick?accent:stone;
  const block=(x,y,z,a,b,c,color,rot=0)=>body.block(V(x,y,z),V(a,b,c),color,rot);
  const line=(x,y,z,a,b,c,color,rot=0)=>trim.block(V(x,y,z),V(a,b,c),color,rot);
  // Waterproof plinth extends beneath the downhill side and rear lot.
  block(x-.26,(bottom-4)*.5,0,d-.51,bottom+4,w-.04,'#665e55');
  block(-.212,bottom-.041,0,1.412,.292,w+.12,paver);
  block(-.247,bottom-.198,0,1.151,.076,w,soffit);
  for(const side of [-1,1]){
    const z=side*(w/2-.13);
    block(x,bottom/2-1,z,d+.08,bottom+2,.314,paver);
    block(x,.51,z,d+.16,1.22,.34,iron);
    for(let j=0;j<4;j++){
      const dx=-d*(j+.54)/4;
      block(dx,2.26,z+side*.169,1.85,1.91,.059,'#335260');
      block(dx,3.31,z+side*.239,2.23,.123,.399,render);
      line(dx,2.24,z+side*.209,.065,1.91,.068,zinc);
    }
  }
  glass.add(panes(w-.19,h,d-.14,bays*(modern?4:3),levels,id%8),0xffffff,V(x,mid,0));
  // Continuous floor slabs and corner returns keep the short sides detailed.
  for(let i=0;i<=levels;i++){
    const y=bottom+i*step,last=i===levels,band=modern?.84:1.205;
    block(x,y+(last?.02:.241),0,d+.212,last?.65:band,w+.166,last?render:modern&&i%4===0?accent:render);
    if(!last)block(-.022,y-.246,0,.36,.117,w+.014,modern?zinc:soffit);
  }
  for(let j=0;j<=bays*2;j++){
    const z=(j-bays)*3,outer=abs(z)===w/2,wide=j%2===0;
    const col=modern?(wide?.285:.097):(wide?.804:.476);
    block(-.078,mid,z-(outer?.284*Math.sign(z):0),.742,h+.21,outer?.692:col,wide||outer?render:modern?iron:accent);
    if(!modern&&wide){
      const pz=z+(outer?-.447*Math.sign(z):.219);
      line(.336,mid,pz,.103,h,.11,'#b4b2a6');
      for(let i=0;i<levels;i++)line(.343,bottom+.72+i*step,pz,.149,.044,.153,iron);
    }
  }
  for(const side of [-1,1])for(let j=1;j<5;j++){
    const dx=-d*j/5;
    block(dx,mid,side*w*.495,modern?.49:.98,h,.49,render);
  }
  for(let j=0;j<bays;j++){
    const z=6*(j-(bays-1)*.5),bay=balconies||modern&&j%2===0;
    if(bay){
      // Alternating recessed and projected bays. Split corner balconies have
      // deeper returns and tiled parapets as on the block opposite Shima Po.
      const dz=z+(brick?-.31:0),dw=brick?4.27:4.78;
      for(const k of [-1,1])block(.399,mid,dz+k*(dw*.5-.103),1.15,h,.214,render);
      if(id%2===1)block(.94,mid,dz+.082,.399,h,.327,render);
      for(let i=0;i<=levels;i++){
        const y=bottom+i*step;
        block(.449,y+.085,dz,1.801,.184,dw+.173,edge);
        if(i===levels)continue;
        block(1.242,y+.501,dz,.18,.722,dw,accent);
        for(const k of [-1,1])block(.955,y+.48,dz+k*(dw*.5-.06),.633,.681,.131,accent);
        line(1.297,y+1.118,dz,.049,.046,dw,iron);
        if(r()<.64){
          for(let n=0;n<=9;n++)detail.block(V(1.306,y+.983,dz+dw*(n/9-.5)),V(.023,.292,.026),iron);
        }
        if(!modern&&r()<.48){
          line(.985,y+2.615,dz,.03,.033,dw-.294,zinc);
          for(let k=0;k<r.int(1,4);k++){
            const pos=dz-1.31+k*.744,l=r(.63,1.22);
            detail.block(V(1.006,y+2.59-l*.5,pos),V(.051,l,.529),r.pick(['#507796','#dfd2a9','#b87e67','#d5dfdb','#819490']),V(.055,r(-.09,.09),0));
          }
        }
      }
    }else if(!modern){
      // Steel window cages and drip ledges are only needed at street level.
      for(let i=0;i<Math.min(4,levels);i++)for(const k of [-1,1]){
        const y=bottom+i*step+1.821,cz=z+k*1.51;
        line(.328,y-.975,cz,.63,.091,2.422,edge);
        if(r()>.54&&i>0)continue;
        line(.323,y+.934,cz,.603,.079,2.45,accent);
        for(const a of [-.748,0,.753])detail.block(V(.535,y+a,cz),V(.034,.028,2.284),zinc);
        for(let n=-6;n<=6;n++)detail.block(V(.519,y,cz+n*.19),V(.023,1.866,.022),zinc);
      }
    }
    if(!modern)for(let i=0;i<levels;i++){
      if(r()<.28)continue;
      const ax=bay?1.536:.667,y=bottom+step*i+.537,az=z+(bay?1.103:r.pick([-1.27,1.29]));
      line(ax,y,az,.362,.583,.882,r.pick(['#cfcdc2','#bfbeb5','#d8d5c9']));
      fans.add(face,0xffffff,V(ax+.188,y,az),V(1,.584,.877));
      for(const k of [-1,1])detail.block(V(ax-.044,y-.327,az+k*.299),V(.52,.055,.047),iron);
      detail.curve([V(ax-.045,y-.046,az-.417),V(ax-.024,y-.154,az-.537),V(ax-.331,y+.074,az-.573)],.028,stone,5,4);
    }
  }
  // Roof parapets, stair cores, lift housing and ridged tile roofs.
  block(x,top+.293,0,d+.203,.652,w+.252,render);
  block(x,top+.649,0,d+.37,.122,w+.387,edge);
  if(brick){
    for(const k of [-1,1])block(x+k*d*.25,top+1.471,0,d*.55,.217,w+.477,'#765048',V(0,0,-k*.239));
    block(x,top+2.363,0,.226,.23,w+.48,'#61413a');
  }
  const towerHeight=brick?3.045:2.32;
  block(x-.907,top+towerHeight*.5,-1.34,5.2,towerHeight,w*.395,render);
  block(x-.907,top+towerHeight,-1.34,5.61,.189,w*.41,edge);
  for(const k of [-1,1])line(x+1.708,top+towerHeight-.677,-1.34+1.84*k,.055,.689,1.53,iron);
  if(id%3===0)trim.rod(V(x,top+1.75,1),V(x,top+6.61,1),.049,zinc);
  return {bays,w,d,modern,body:tiled(body),glass:glass.build(),trim:trim.build(),
    detail:detail.p.length?detail.build():null,fans:fans.p.length?fans.build():null};
}

// Shima Po. A level steel deck connects the two sidewalks and the Wujia
// complex. Cross section and heights estimated from July 2024 public photos.
// https://www.thepaper.cn/newsDetail_forward_28141261
export function city(scene,batch,m){
  const r=rng(38852),wall=ceramic(),cooler=aircon(),shops=stores();
  const pool=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const glass=[true,false].map((classic,i)=>mat('#f8faf9',classic?.27:.16,{
    map:windows(913+i,classic),emissiveMap:evening(443+i),vertexColors:true,metalness:.18,
    emissive:'#ffeccd',emissiveIntensity:0
  }));
  // Each block varies bay count, floor count and cladding.
  const houses=[[3,5,0],[4,6,1],[3,5,2],[5,7,1],[2,4,2],[3,6,1],[4,7,0],
    [4,9,3],[5,14,3],[3,10,3],[4,6,2],[3,4,0]].map((p,id)=>building(id,...p));
  const south=[0,1,2,3,4,5,6,7,10,11],north=[0,1,2,4,6,7,8,9,10];
  const storeTints=['#fffdf9','#f8fbff','#f3eee6','#fffff2'],homes=['#fffaef','#ecf0f2','#f9e6d5','#fffefa'];
  function place(s,u,side,house,width,pickShop){
    const {modern,body,w,glass:panels,bays,trim,detail,fans}=house;
    // On the inner side of a bend, adjacent plots converge towards their
    // rear corners. Project each boundary onto this building's tangent at
    // both depths and trim its footprint before placing the shop modules.
    const tangent=F(s),out=R(s).multiplyScalar(side),bounds=[s-width/2,s+width/2];
    const bow=max(0,...bounds.map(t=>P(t,u).sub(P(s,u)).dot(out)));
    u+=side*bow;
    for(const t of bounds)for(const x of [u,u+side*house.d]){
      width=min(width,2*abs(P(t,x).sub(P(s,x)).dot(tangent)));
    }
    const origin=P(s,u,.15),a=yaw(s)+(side===1?PI:0);
    const scale=V(1,r(.955,1.038),width/w);
    const front=(x,y,z)=>V(x,y,z).applyAxisAngle(Y,a).add(origin);
    batch.add(body,wall,origin,scale,a,r.pick(homes),true,605);
    batch.add(panels,glass[+modern],origin,scale,a,0xffffff,true,605);
    batch.add(trim,m.paint,origin,scale,a,0xffffff,true,202);
    if(detail)batch.add(detail,m.paint,origin,scale,a,0xffffff,false,76);
    if(fans)batch.add(fans,cooler,origin,scale,a,0xffffff,false,126);
    for(let j=0;j<bays;j++){
      const z=width*((j+.5)/bays-.5),along=s+z*side,dh=P(along,u).y-origin.y;
      const foot=front(0,dh,z),sc=V(1,(4.14*scale.y-dh)/4.14,width/w);
      const idx=pickShop(along,side),unit=shops.units[idx];
      batch.add(unit.print,shops.material,foot,sc,a,r.pick(storeTints),false,250);
      batch.add(unit.trim,m.paint,foot,sc,a,0xffffff,true,235);
      if(unit.detail)batch.add(unit.detail,m.paint,foot,sc,a,0xffffff,false,62);
      if(idx!==13&&idx!==14){
        const slope=(P(along+3*side,u).y-P(along-3*side,u).y)/6;
        const poolTilt=V(-Math.atan(slope),a,0);
        const col=idx===11||idx===7?'#b5e3f9':'#ffd7bd';
        batch.add(pool,shops.spill,front(2.56,dh+.022,z),V(4.57,1,7.07*sc.z),poolTilt,col,false,102);
      }
      // Shallow aprons join thresholds to the back of the sidewalk, even
      // when the route is climbing or the adjacent shop uses another datum.
      batch.add(box,m.plain,front(.555,dh-.167,z),V(1.637,.317,sc.z*5.991),a,'#a39d93',false,222);
    }
  }
  for(const side of [1,-1]){
    const recent=[];
    const choices=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15];
    function nextShop(s,side){
      let k=r.pick(choices);
      for(let n=0;n<13&&recent.includes(k);n++)k=r.pick(choices);
      recent.push(k);if(recent.length>7)recent.shift();
      return k;
    }
    for(let t=start-48;t<finish+58;){
      let pool=t<1520?south:north;
      if(t>finish-263)pool=[0,1,2,4,6,10,11];
      let house=houses[r.pick(pool)],width=house.w*r(.88,1.13);
      const u=(side===1?5.2:-14.8)+side*r(.18,.835);
      if(!clearLot(t+width/2,side,width,house.d)){
        house=houses[4];width=12;
        if(!clearLot(t+6,side,12,house.d)){t+=4;continue}
      }
      const s=t+width/2;
      place(s,u,side,house,width,nextShop);
      t+=width+(r()<.164?r(4.01,7.44):r(.839,2.23));
    }
  }
  return light=>{
    const dusk=light.lamps;
    for(const mat of glass)mat.emissiveIntensity=dusk*.99;
    shops.material.emissiveIntensity=.041+dusk*1.035;
    shops.spill.opacity=.223*dusk;shops.spill.visible=dusk>.005;
  };
}
