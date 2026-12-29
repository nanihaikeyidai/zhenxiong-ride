import {T,V,PI,TAU,sin,cos,rng,Forge,texture,canvas,mat,grid} from './geo.js';

// Fictional businesses. The menu references local specialities, not a POI survey.
// Paint shelves, merchandise and recessed interiors behind the 3D door frames.
function stock(g,r,kind){
  function oval(x,y,a,b,tint,angle=0){
    g.fillStyle=tint;g.beginPath();g.ellipse(x,y,a,b,angle,0,TAU);g.fill();
  }
  function plant(x,y,s,flowers=false){
    g.fillStyle='#a15c3e';g.fillRect(x-12*s,y-22*s,24*s,23*s);
    g.fillStyle='#cb8e5a';g.fillRect(x-14*s,y-24*s,28*s,6*s);
    for(let k=0;k<16;k++){
      const a=k*2.4,dx=sin(a)*r(8,26)*s,dy=r(26,67)*s;
      oval(x+dx,y-dy,r(4,9)*s,r(9,22)*s,r.pick(['#7d8850','#3c6046','#789645','#58773f','#547263']),a);
      if(flowers&&k%3===0)oval(x+dx,y-dy-8*s,6*s,7*s,r.pick(['#ffcc7a','#cc695a','#e6897b']));
    }
  }
  function frame(x,y,w,h,tint){
    g.fillStyle='#251e1a';g.fillRect(x,y,w,h);
    g.fillStyle=tint;g.fillRect(x+3,y+3,w-6,h-6);
  }
  for(const side of [0,512]){
    g.save();g.beginPath();g.rect(side,186,512,284);g.clip();g.translate(side,0);
    const wall=['#463a2e','#453226','#495948','#705140','#69847b','#2b4346','#573630','#413e33'][kind];
    const fill=g.createLinearGradient(0,165,0,481);
    fill.addColorStop(0,'#16282d');fill.addColorStop(.55,wall);fill.addColorStop(1,'#282927');
    g.fillStyle=fill;g.fillRect(0,176,512,304);
    if(kind===0||kind===7){
      for(let j=0;j<4;j++){
        const y=kind===0?225:268;
        frame(12+j*122,y,115,247,'#2d2620');
        for(let k=0;k<5;k++){
          const base=y+(k+1)*45;
          for(let x=0;x<101;){
            const w=r(4,12),h=r(19,39);
            g.fillStyle=r.pick(['#bb5939','#d7bb90','#76764f','#a98861','#47696c','#d9aa57','#996c42']);
            g.fillRect(17+j*122+x,base-h,w-1,h);
            g.fillStyle='#fbdf9b77';g.fillRect(17+j*122+x,base-h+7,w-1,2);
            x+=w;
          }
          g.fillStyle='#a0764a';g.fillRect(15+j*122,base,109,4);
        }
      }
      if(kind===7){
        for(let i=0;i<3;i++){
          frame(27+i*143,320,89,126,'#e3d9bf');
          g.fillStyle='#835338';g.fillRect(35+i*143,332,75,13);
          g.fillStyle='#9b9080';for(let k=0;k<7;k++)g.fillRect(34+i*143,359+k*11,r(34,74),4);
        }
      }
    }else if(kind===2){
      for(let j=0;j<3;j++){
        const y=305+j*78;
        g.fillStyle='#b09064';g.fillRect(0,y,512,7);
        for(let i=0;i<7;i++)plant(25+i*72+r(-10,12),y,r(.8,1.24),j!==1);
      }
    }else if(kind===4){
      for(let row=0;row<3;row++)for(let j=0;j<3;j++){
        const x=12+165*j,y=226+91*row;
        frame(x,y,160,88,'#385f41');
        const palette=r.pick([['#d76b19','#fda931'],['#a6b441','#e4cd5c'],['#bd4535','#e7764b']]);
        for(let k=0;k<45;k++){
          const u=x+13+15*(k%10)+r(-4,4),v=y+11+13*Math.floor(k/10)+r(-4,4);
          oval(u,v,10,9,palette[r.int(0,1)]);oval(u-3,v-4,4,2,'#ffefaa80');
        }
        g.fillStyle='#efdc96';g.fillRect(x+7,y+67,142,17);
        g.fillStyle='#c64527';g.font='bold 16px Microsoft YaHei, sans-serif';g.textAlign='center';
        g.fillText(r.pick(['昭通苹果','本地鲜果','当季鲜果']),x+78,y+81);
      }
    }else if(kind===5){
      const line=(a,b,color,width)=>{
        g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
      };
      for(const [x,y] of [[22,368],[301,392],[115,265]]){
        for(const i of [0,128]){
          g.strokeStyle='#1b2425';g.lineWidth=6;g.beginPath();g.arc(x+41+i,y,39,0,TAU);g.stroke();
          for(let j=0;j<10;j++)line([x+41+i,y],[x+41+i+37*sin(j*.628),y+37*cos(j*.628)],'#93907d',1.2);
        }
        for(const [a,b,c,d] of [[41,0,79,-53],[41,0,105,0],[105,0,79,-53],[105,0,145,-56],[79,-53,145,-56],[169,0,145,-56]]){
          line([x+a,y+b],[x+c,y+d],'#dd9950',6);
        }
        line([x+65,y-58],[x+89,y-58],'#202325',8);
      }
    }else{
      for(let i=0;i<3;i++){
        frame(22+147*i,219,130,101,kind===1?'#213f3f':'#795238');
        for(let j=0;j<6;j++){
          g.fillStyle='#e9cc91';g.fillRect(33+147*i,230+j*13,r(41,89),3);
          g.fillRect(127+147*i,230+j*13,13,3);
        }
      }
      g.fillStyle='#553623';g.fillRect(0,383,512,91);
      for(let j=0;j<40;j++){g.fillStyle='#c08954';g.fillRect(j*13,384,7,76)}
      g.fillStyle='#d5b580';g.fillRect(0,374,512,11);
      if(kind===3){
        frame(21,296,381,78,'#87694d');
        for(let k=0;k<2;k++)for(let i=0;i<8;i++){
          oval(i*47+46,316+33*k,r(14,22),r(9,14),'#edb465',-.33);
          oval(i*47+44,312+33*k,9,3.1,'#ffe0a0',-.55);
        }
      }else{
        frame(42,339,131,39,'#a69e8b');
        g.fillStyle='#312624';g.fillRect(54,350,108,17);
        for(let i=0;i<5;i++)frame(226+i*29,348,25,27,'#c5b89f');
      }
      plant(449,378,1.9);
    }
    g.fillStyle='rgba(12,36,49,.21)';g.fillRect(0,180,512,300);
    g.restore();
  }
}


// Shop type, sign, subline, enamel, lettering, projecting sign, hardware.
const SHOPS=[
  [6,'红汤米线','酸辣粉   ·   羊肉粉   ·   小锅米线','#a82921','#ffedbe','面馆','noodle'],
  [4,'乌 峰 鲜 果','昭通苹果   会泽石榴   当季鲜果','#27653a','#ffe094','鲜果','fruit'],
  [0,'乌蒙书社','人文社科     教辅资料     文具','#1e4345','#f2e9ce','书社',''],
  [6,'松针包子铺','鲜肉包  /  香菇菜包  /  豆浆','#e6cd99','#75231d','包子','steam'],
  [7,'凤 山 便 利','食品    饮料    日用百货','#af3028','#fff5d7','便利',''],
  [2,'花 间 集','F L O W E R S   &   P L A N T S','#46624f','#f4eede','花店','flower'],
  [6,'镇雄小厨','酸汤鱼   ·   腊肉炒笋   ·   家常菜','#673022','#ffdc92','小厨','noodle'],
  [5,'山城单车','整车销售   ·   维修改装   ·   骑行装备','#255572','#e0ecf3','单车',''],
  [3,'镇雄豆沙粑','豆沙粑     甜酒汤圆     破酥包','#9b381d','#ffecaa','小吃','steam'],
  [1,'山 野 咖 啡','H I L L S I D E    C O F F E E','#302921','#edd8af','咖啡',''],
  [3,'禾麦烘焙','B R E A D    &    C A K E','#cda369','#462c23','面包',''],
  [7,'乌峰大药房','中药饮片     医疗器械     健康咨询','#087053','#f5f4dc','药房',''],
  [6,'炭火烤洋芋','香辣   ·   椒盐   ·   五香','#cf962e','#542820','洋芋','noodle'],
  [7,'南台装饰','室内设计      装修施工      建材配套','#2c4863','#e9dbbc','装饰','closed'],
  [7,'文卫五金','水暖管件    电工电料    配锁','#8b3024','#f6e1ba','五金','closed'],
  [1,'滇 茶 坊','凤庆滇红   ·   云南普洱   ·   春茶','#274b35','#ebd396','茶叶','']
];
const face=new T.PlaneGeometry(1,1).rotateY(PI/2);
const hinge=new T.CylinderGeometry(1,1,1,8);
const sprig=grid(2,4,(u,v)=>V((u-.5)*.16*sin(PI*v),v*.58-.31*v*v,.35*v*v+sin(PI*u)*.054));
const black='#2b3436',silver='#b7b6a7',cream='#ede5ce';
function drawShop(g,i){
  const [type,name,menu,base,ink,blade,style]=SHOPS[i],r=rng(991+i*99);
  g.fillStyle='#1b2529';g.fillRect(0,0,1024,512);
  stock(g,r,type);
  for(const x of [126,382,641,898]){
    g.fillStyle='#837d64';g.fillRect(x-2,122,4,54);g.fillStyle='#b29878';
    g.beginPath();g.arc(x,180,31,PI,TAU);g.fill();
    g.fillStyle='#fff3bb';g.fillRect(x-31,179,62,6);
    const glow=g.createRadialGradient(x,183,1,x,183,118);
    glow.addColorStop(0,'#ffebaded');glow.addColorStop(1,'#ffbe5c00');
    g.fillStyle=glow;g.fillRect(x-120,63,240,240);
  }
  const glint=g.createLinearGradient(0,120,0,470);
  glint.addColorStop(0,'#091918e3');glint.addColorStop(.38,'#8ad7e643');glint.addColorStop(1,'#151e2594');
  g.fillStyle=glint;g.fillRect(0,120,1024,356);
  // Reflected street crowns, a distant line of windows and a frosted door decal.
  for(let j=0;j<78;j++){
    const x=r(0,1024);
    g.beginPath();g.arc(x,310+sin(x*.017)*39+r(-36,36),r(6,48),0,TAU);g.fillStyle='#172e231c';g.fill();
  }
  g.fillStyle='#e1ebde88';g.fillRect(0,367,1024,16);
  g.textAlign='center';g.font='bold 16px Microsoft YaHei,sans-serif';g.fillStyle=base;
  for(const x of [114,350,680,897])g.fillText(name,x,381);
  g.fillStyle='#e6e1da';g.fillRect(65,291,58,61);
  g.fillStyle='#9f2920';g.fillRect(65,291,58,8);
  g.font='bold 11px Microsoft YaHei,sans-serif';g.fillText('营业时间',94,316);g.fillText('07 - 21',94,338);
  // Retractable corrugated steel shutter in two mostly closed units.
  if(style==='closed'){
    const end=type===7&&i===13?457:419;
    for(let y=122;y<end;y+=8){
      const value=Math.round(119+28*sin(y*.006)+r(-5,5));
      g.fillStyle='rgb('+value+','+(value+4)+','+(value+1)+')';g.fillRect(0,y,1024,8);
      g.fillStyle='#232c3877';g.fillRect(0,y,1024,2);g.fillStyle='#eee5d857';g.fillRect(0,y+2,1024,2);
    }
    g.fillStyle='#483d36';g.fillRect(0,end,1024,9);g.fillRect(482,end-15,60,20);
  }
  // Full-width shop name panel plus an individually lit perpendicular blade.
  g.fillStyle=base;g.fillRect(0,0,1024,122);
  const brush=['steam','noodle'].includes(style);
  g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=2;
  if(brush){
    const side=type===3?1:-1;
    g.strokeRect(11,6,1002,109);
    const x=512+side*365;
    g.beginPath();g.arc(x,60,41,0,TAU);g.stroke();
    g.font='bold 51px "KaiTi","Microsoft YaHei",serif';g.fillText(blade[0],x,78);
    g.font='bold 70px "KaiTi","Microsoft YaHei",serif';
    g.fillStyle='#12110f75';g.fillText(name,515,77,690);
    g.fillStyle=ink;g.fillText(name,512,73,690);
    g.font='600 22px "Microsoft YaHei",sans-serif';g.fillText(menu,512,102,670);
    for(let n=0;n<3;n++)g.fillRect(512-side*420+n*19,30+10*n,12,50);
  }else if(type===7){
    g.fillRect(0,110,1024,7);g.fillRect(0,6,1024,3);
    g.font='bold 74px "Microsoft YaHei",sans-serif';g.fillText(name,409,87,550);
    g.fillStyle='#fff8e2';g.fillRect(717,32,278,56);g.fillStyle=base;
    g.font='700 22px "Microsoft YaHei",sans-serif';g.fillText(menu,856,67,252);
    if(i===11){
      g.fillStyle=ink;g.fillRect(57,27,22,68);g.fillRect(27,53,82,18);
    }else{
      for(let j=0;j<4;j++)g.fillRect(19+j*26,29,15,64);
    }
  }else if(type===4||type===5){
    g.fillStyle='#ffdf6e';g.fillRect(0,0,386,122);
    g.fillStyle=base;g.font='800 28px "Microsoft YaHei",sans-serif';g.fillText(menu,193,72,348);
    g.fillStyle=ink;g.font='bold 74px "Microsoft YaHei",sans-serif';g.fillText(name,701,87,518);
  }else{
    g.font='bold 59px "Microsoft YaHei",sans-serif';g.fillText(name,512,68);
    g.font='500 25px "Microsoft YaHei",sans-serif';g.fillText(menu,512,104);
    for(const x of [59,752])g.fillRect(x,63,217,2.5);
  }
  const sideShade=g.createLinearGradient(0,0,0,123);
  sideShade.addColorStop(0,'#18100971');sideShade.addColorStop(.28,'#21120c03');
  sideShade.addColorStop(.82,'#fdf5be0c');sideShade.addColorStop(1,'#2d180e38');
  g.fillStyle=sideShade;g.fillRect(0,0,1024,122);
  g.fillStyle=base;g.fillRect(0,475,1024,37);g.fillStyle=ink;
  g.font='bold 36px "Microsoft YaHei",sans-serif';g.fillText(blade,510,506,113);
}

function tile(i,x,y,w,h){
  const geo=face.clone(),uv=geo.attributes.uv;
  for(let n=0;n<4;n++){
    const u=x+w*uv.getX(n),v=y+h*(1-uv.getY(n));
    uv.setXY(n,((i%4)+u/1024)/4,1-(Math.floor(i/4)+v/512)/4);
  }
  return geo;
}
function model(i){
  // Each module has its own doorway datum. A continuous top fascia meets
  // the level first floor while door thresholds step with the gradient.
  const f=new Forge(),detail=new Forge(),print=new Forge(),r=rng(812+i);
  const [type,,,base,,,style]=SHOPS[i],closed=style==='closed',awning=['noodle','steam','fruit','flower'].includes(style);
  const facade=tile(i,4,124,1016,346);
  print.add(facade,0xffffff,V(-.213,1.545,0),V(1,2.804,5.67));
  print.add(tile(i,3,2,1018,118),0xffffff,V(.294,3.535,0),V(1,.984,5.657));
  f.block(V(-.16,-.145,0),V(1.17,.545,5.88),'#a59e90');
  f.block(V(-.12,.132,0),V(1.12,.078,5.74),'#cac4b6');
  f.block(V(-.11,3.015,0),V(.66,.19,5.79),black);
  f.block(V(.089,3.534,0),V(.393,1.014,5.695),black);
  f.block(V(.198,4.068,0),V(.427,.069,5.788),silver);
  for(const s of [-1,1]){
    f.block(V(-.108,1.87,2.88*s),V(.64,4.6,.238),'#beb6a5');
    f.block(V(.218,.655,2.88*s),V(.036,1.227,.226),'#695f56');
    if(!closed){
      f.block(V(-.158,1.562,s*.931),V(.101,2.853,.087),black);
      f.block(V(-.158,1.563,s*1.979),V(.101,2.849,.052),black);
      detail.block(V(-.058,1.19,s*.129),V(.04,.59,.042),silver);
      for(const y of [.927,1.449])detail.block(V(-.117,y,.129*s),V(.15,.034,.035),silver);
    }
  }
  if(!closed){
    f.block(V(-.16,1.238,0),V(.102,2.14,.041),black);
    f.block(V(-.167,.243,0),V(.116,.185,5.646),'#4c5759');
    f.block(V(-.154,2.355,0),V(.11,.058,5.697),black);
  }
  if(awning){
    // Folding cloth canopy, valance, hinges and stays.
    for(let k=0;k<15;k++){
      const z=(k-7)*.369,shade=k%2&&style!=='noodle'?cream:base;
      f.block(V(.685,2.76,z),V(1.434,.048,.37),shade,V(0,0,-.236));
      f.block(V(1.38,2.493,z),V(.041,.213,.37),shade);
    }
    for(const s of [-1,1])detail.rod(V(.09,2.018,2.69*s),V(1.37,2.58,2.69*s),.023,silver,hinge);
  }else if(!closed&&i%3!==1){
    const z=2.589;
    for(const y of [2.661,3.523])f.block(V(.525,y,z),V(.95,.056,.051),black);
    f.block(V(.915,3.08,z),V(.623,1.192,.143),base);
    const sticker=tile(i,463,476,94,35);
    for(const s of [-1,1])print.add(sticker,0xffffff,V(.915,3.078,z+s*.078),V(1,.293,.565),-PI/2*s);
    for(const y of [2.65,3.511])f.block(V(.908,y,z),V(.6,.024,.165),cream);
  }
  function planter(z){
    const p=V(.58,.253,z);
    detail.add(hinge,'#a56748',p,V(.204,.494,.204));
    detail.add(hinge,'#c07d55',V(.58,.458,z),V(.237,.077,.237));
    for(let k=0;k<16;k++){
      const a=k*2.399;
      detail.add(sprig,r.pick(['#789542','#4c6934','#749749','#506d4e']),V(.58+.08*sin(a),.491,z+.08*cos(a)),V(.93,r(.73,2.04),r(.68,1.14)),V(r(-.59,.38),a,.12));
    }
  }
  if(style==='steam'||style==='noodle'){
    detail.block(V(.388,.512,-1.923),V(.777,.909,1.415),'#969994');
    detail.block(V(.41,.977,-1.923),V(.819,.062,1.47),silver);
    detail.block(V(.789,.512,-1.923),V(.019,.704,1.281),base);
    for(const k of [-1,1])detail.block(V(.801,.673,-1.923+k*.315),V(.027,.06,.18),cream);
    const steam=style==='steam';
    for(let j=0;j<2;j++){
      const z=-2.258+.677*j;
      for(let k=0;k<(steam?3+j:1);k++){
        detail.add(hinge,steam?'#ce9657':'#9d9a89',V(.44,1.11+k*.186,z),V(.289,.189,.289));
        detail.add(hinge,steam?'#805230':black,V(.44,1.053+k*.186,z),V(.294,.018,.294));
      }
    }
    planter(2.473);
  }else if(style==='flower'||style==='fruit'||i%3===1){
    planter(-2.427);if(style==='flower'){planter(-1.885);planter(2.346)}
  }
  return {print:print.build(),trim:f.build(),detail:detail.p.length?detail.build():null};
}
export function stores(){
  const map=texture(canvas(2560,1536,g=>{
    g.scale(.625,.75);
    for(let i=0;i<16;i++){
      g.save();g.translate((i%4)*1024,Math.floor(i/4)*512);g.beginPath();g.rect(0,0,1024,512);g.clip();
      drawShop(g,i);g.restore();
    }
  }));
  const light=texture(canvas(1280,768,g=>{
    g.drawImage(map.image,0,0,1280,768);
    for(let i=0;i<16;i++){
      const x=(i%4)*320,y=Math.floor(i/4)*192;
      g.fillStyle=SHOPS[i][6]==='closed'?'#000':'#00000039';g.fillRect(x,y+46,320,132);
    }
  }));
  const material=mat('#fffdf6',.34,{map,emissiveMap:light,emissive:0xfff2dc,emissiveIntensity:0});
  // Fake bounced shop light on the sloping paving, one instanced pass.
  const pool=texture(canvas(256,128,g=>{
    const down=g.createLinearGradient(0,0,256,0);
    down.addColorStop(0,'#fff6e4c0');down.addColorStop(.51,'#fff5e955');down.addColorStop(1,'#fff1e000');
    g.fillStyle=down;g.fillRect(0,0,256,128);
    g.globalCompositeOperation='destination-in';
    const edge=g.createLinearGradient(0,0,0,128);
    for(const [at,alpha] of [[0,0],[.22,1],[.78,1],[1,0]])edge.addColorStop(at,'rgba(255,255,255,'+alpha+')');
    g.fillStyle=edge;g.fillRect(0,0,256,128);
  }));
  const spill=new T.MeshBasicMaterial({map:pool,color:0xffd8aa,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0});
  return {units:SHOPS.map((_,i)=>model(i)),material,spill};
}
