import { T,V,C,PI,TAU,sin,cos,pow,abs,sqrt,max,min,clamp,mix,smooth,curvePow,grid,mesh,group,loft,Forge,cyl,ball,beveled,mat,profile,canvas,texture,basic } from './geo.js';

export { axle,wheelRadius } from './bike.js';
const ivory='#f3e9d3',ink='#19262e',nickel='#a6b0af';
function trainer(side){
  const shoe=new Forge();
  // Origin on the ankle axis on the sole. Toe points down local -Z.
  function sole(low,height,width,length,offset,color){
    const g=loft([[low,.001,.001],[low,.94*width,.98*length],[low+.002,width,length],
      [low+height-.002,width,length],[low+height,.99*width,.99*length],[low+height,.001,.001]],36,
      (p,a)=>{
        p.x*=pow(max(.015,abs(sin(a))),-.25);
        p.x*=1.0+.09*sin((.067-p.z)*17);
        p.x+=side*.007*smooth(.028,-.117,p.z);
        p.z+=offset;p.y+=.013*pow(smooth(-.107,-.207,p.z),2)+.004*smooth(.052,.077,p.z);
        return p;
      });
    shoe.add(g,color);
  }
  sole(0,.009,.055,.14,-.064,ink);
  sole(.007,.024,.056,.14,-.064,'#f3efe1');
  sole(.02,.003,.0567,.1404,-.064,ink);
  const upper=loft([[.026,.052,.137,0,-.064,.74],[.036,.054,.139,0,-.064,.74],
    [.051,.051,.131,0,-.063,.73],[.061,.047,.118,0,-.054,.72],
    [.068,.046,.094,0,-.03,.89],[.087,.044,.075,0,-.009,.87],[.107,.042,.059,0,.002,.96],
    [.108,.036,.051,0,.002],[.08,.032,.041,0,.002]],40,(p,a,t)=>{
      p.x+=side*.006*smooth(-.018,-.16,p.z);
      p.y+=.015*smooth(-.134,-.199,p.z)-.012*smooth(.085,.106,p.y)*sin(a)**2;
      return p;
    });
  shoe.add(upper,'#f4e5c2');
  const toe=grid(22,5,(u,v)=>{
    const a=mix(PI*.55,PI*1.45,u),x=.053*sin(a)*(1-.055*v),z=-.064+.141*cos(a)*(1-.038*v);
    return V(x+side*.006,.03+v*(.024-.008*abs(sin(a)))+.013*smooth(-.113,-.198,z),z);
  });
  shoe.add(toe,'#dbd7c9');
  for(const i of [-1,1]){
    const path=[V(i*.046,.06,.023),V(i*.051,.07,-.027),V(i*.048,.051,-.058),V(i*.053+side*.004,.054,-.105),V(i*.05+side*.005,.047,-.136)];
    shoe.curve(path,.0049,'#137883',6,14);
    shoe.curve([V(i*.04,.085,.022),V(i*.046,.068,-.024),V(i*.049,.048,-.055)],.0015,'#ef571e',4);
    for(let j=0;j<5;j++){
      const t=j/4;
      shoe.oval(V(i*(.025+t*.004),.095-t*.03,-.055-.073*t),V(.0043,.0026,.0047),nickel);
    }
  }
  shoe.add(beveled(.066,.019,.104,.007,1),'#7c8586',V(0,.082,-.086),V(1,1,1),V(-.414,0,0));
  for(let j=0;j<5;j++){
    const t=j/4,z=-.057-.074*t,h=.1-.031*t;
    const a=.024+t*.005;
    shoe.curve([V(-a,h-.004,z+.005),V(0,h+.004,z),V(a,h-.004,z-.005)],.0028,ivory,5,5);
    if(j<4)shoe.curve([V(-a,h-.01,z-.012),V(.003,h+.001,z-.008),V(a,h-.005,z+.003)],.0022,'#d6ccb5',5,4);
  }
  shoe.rod(V(.044*side,.068,-.06),V(.053*side,.068,-.06),.012,ink);
  shoe.rod(V(.053*side,.068,-.06),V(.055*side,.068,-.06),.008,'#ffb524');
  shoe.block(V(0,.087,.06),V(.044,.017,.007),ink);
  shoe.block(V(0,.088,.064),V(.028,.003,.0013),ivory);
  shoe.add(cyl,'#d3cdbc',V(0,.083,0),V(.036,.047,.04));
  for(const i of [-1,1])for(const z of [.043,.018,-.138,-.167]){
    shoe.block(V(.027*i,z<-.13?.003:-.001,z),V(.023,.009,.017),'#232b2e');
  }
  return shoe.build();
}

function helmet(){
  const h=new Forge(),satin=new Forge(),skin=new Forge();
  const rows=[[-.036,.102,.111,0,.007],[-.027,.114,.128,0,.004],[.013,.119,.139],
    [.049,.114,.136],[.077,.103,.123],[.099,.086,.108],[.116,.064,.082],
    [.128,.041,.054],[.133,.02,.026],[.135,.0004,.0005]];
  function shell(p,a,t){
    p.y+=(-.036*max(0,cos(a))+.025*max(0,-cos(a)))*(1.-smooth(.0,.66,t));
    p.z+=.031*max(0,cos(a))**3*(1-smooth(.15,.82,t));
    return p;
  }
  const g=loft(rows,96,shell);
  const attr=g.attributes.position,colors=[];
  for(let i=0;i<attr.count;i++){
    const x=abs(attr.getX(i)),col=x<.012?'#12b7c2':x<.017?'#ecf9eb':x<.023?ink:'#ffbd20';
    const c=C(col);colors.push(c.r,c.g,c.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));satin.add(g);
  // An upswept trail helmet peak keeps the eye line clear on steep climbs.
  for(const [dy,col] of [[.002,'#ef8f0d'],[-.003,'#233640']]){
    const visor=grid(26,5,(u,t)=>{
      const x=(u-.5)*.214,bow=Math.pow(x/.108,2);
      return V(x,.013-.027*bow+.013*t+dy,-.126+.074*bow-.068*t*(1-.48*bow));
    },{reverse:dy<0});
    h.add(visor,col);
  }
  h.curve([V(-.107,-.001,-.088),V(-.069,.015,-.148),V(0,.026,-.194),V(.069,.015,-.148),V(.107,-.001,-.088)],.0035,ink,6,24);
  const rim=Array.from({length:56},(_,i)=>{const a=i*TAU/56;return shell(V(.111*sin(a),-.029,.127*cos(a)+.006),a,0)});
  h.curve(rim,.0065,'#1d2221',8,64,true);
  h.oval(V(0,-.052,.093),V(.08,.031,.036),'#292727');
  h.oval(V(0,-.059,.15),V(.025,.019,.011),'#171b1b');
  for(const i of [-1,1]){
    // Four tapered vents at front and rear with a raised brow at their leading edge.
    for(const j of [0,1])for(const back of [true,false]){
      const vent=grid(8,20,(u,t)=>{
        const v=mix(.145+j*.035,.757-j*.21,t);
        const [y,rx,rz]=profile(rows,v);
        const a=(back?0:PI)+i*(.32+j*.53+t*.28+(u-.5)*.31*pow(max(.001,sin(t*PI)),.38));
        const d=.002+.001*sin(u*PI);
        return shell(V((rx+d)*sin(a),y+d,(rz+d)*cos(a)),a,v);
      },{reverse:i<0});
      satin.add(vent,'#162027');
    }
    h.curve([V(i*.102,-.033,.066),V(i*.098,-.084,.005),V(i*.069,-.126,-.043),V(i*.026,-.14,-.058)],.0066,'#171b1b',7);
    h.curve([V(i*.11,-.014,-.054),V(i*.098,-.069,-.044),V(i*.087,-.097,-.008)],.0058,'#212625');
    h.oval(V(.109*i,.015,.048),V(.005,.007,.007),'#d5b671');
    skin.oval(V(i*.087,-.053,-.006),V(.018,.036,.022),'#bc7951');
    skin.oval(V(i*.096,-.054,-.003),V(.011,.022,.014),'#955337');
  }
  // Sculpted brow / nose / cheek / chin cross sections.
  const jaw=[[-.158,.003,.007,0,-.078],[-.156,.023,.03,0,-.076],[-.15,.04,.05,0,-.064],
    [-.139,.052,.072,0,-.045],[-.126,.063,.08,0,-.034],[-.118,.067,.085,0,-.03],
    [-.111,.068,.087,0,-.031],[-.106,.07,.09,0,-.029],[-.101,.072,.091,0,-.027],
    [-.094,.074,.093,0,-.023],[-.088,.075,.094,0,-.022],[-.083,.076,.095,0,-.021],
    [-.077,.078,.096,0,-.02],[-.07,.081,.099,0,-.018],[-.06,.083,.101,0,-.016],
    [-.05,.086,.101,0,-.014],[-.039,.086,.103,0,-.013],[-.031,.087,.104,0,-.013],
    [-.02,.089,.106,0,-.009],[.002,.092,.108,0,-.008],[.065,.079,.091]];
  const near=(x,a,w)=>Math.exp(-((x-a)**2)/(w*w));
  const head=loft(jaw,72,(p,a)=>{
    const forward=max(0,-cos(a)),x=abs(p.x),y=p.y;
    const nose=near(x,0,.013)*(.027*near(y,-.079,.012)+.013*near(y,-.061,.027));
    const cheek=.0058*near(x,.047,.019)*near(y,-.077,.021);
    const orbit=.005*near(x,.035,.026)*near(y,-.049,.01);
    p.z-=forward*(nose+cheek-orbit+.0033*near(x,.018,.012)*near(y,-.105,.009));
    p.y+=.0295*(1-forward)*near(y,-.133,.029);return p;
  });
  const faceColor=[];
  for(let j=0;j<head.attributes.position.count;j++){
    const v=head.attributes.position,x=abs(v.getX(j)),y=v.getY(j),z=v.getZ(j);
    const shade=1-.24*smooth(-.056,-.007,y)-.158*smooth(-.118,-.15,y);
    const warm=near(x,.054,.025)*near(y,-.083,.022)*smooth(.02,-.052,z);
    const c=C('#be835f').lerp(C('#b96d56'),.44*warm).multiplyScalar(shade);
    faceColor.push(c.r,c.g,c.b);
  }
  head.setAttribute('color',new T.Float32BufferAttribute(faceColor,3));
  skin.add(head,0xffffff);
  for(const s of [-1,1]){
    skin.oval(V(s*.01,-.084,-.126),V(.009,.006,.008),'#b27352');
    skin.oval(V(s*.008,-.088,-.131),V(.0043,.0019,.003),'#603a2d');
    const rim=loft([[-.018,.016,.004],[-.016,.028,.005,0,0,.64],[-.008,.035,.005,0,0,.54],
      [.012,.038,.005,0,0,.57],[.017,.033,.005,0,0,.57],[.019,.005,.002]],24);
    const at=V(s*.041,-.051,-.116),rot=V(.17,-s*.354,s*.061);
    h.add(rim,'#162125',at,V(1.087,1.11,1.03),rot);
    satin.add(rim,'#314b56',at.clone().add(V(0,0,-.003)),V(1,1,1),rot);
    h.curve([V(s*.075,-.045,-.104),V(s*.088,-.036,-.065),V(s*.091,-.033,.014)],.0048,'#252726',6);
    h.block(V(s*.08,-.041,-.098),V(.005,.004,.012),'#b69867',s*.36);
    h.curve([V(.098*s,-.022,-.024),V(.084*s,-.037,-.023),V(.084*s,-.059,-.023)],.006,'#302420',6);
  }
  h.curve([V(-.011,-.046,-.128),V(0,-.043,-.131),V(.011,-.046,-.128)],.0034,'#152227',6);
  skin.curve([V(-.025,-.106,-.116),V(-.009,-.106,-.121),V(0,-.107,-.1218),V(.009,-.106,-.121),V(.025,-.106,-.116)],.0025,'#874c41',6,12);
  skin.curve([V(-.018,-.108,-.117),V(0,-.11,-.12),V(.018,-.108,-.117)],.0023,'#b56a57',6);
  h.curve([V(-.026,-.139,-.058),V(0,-.145,-.057),V(.026,-.139,-.058)],.0065,'#282b2a',6);
  const hair=loft([[-.09,.072,.063,0,.035],[-.077,.086,.081,0,.025],[-.058,.092,.089,0,.023],[-.009,.099,.098,0,.018]],34,
    (p,a,t)=>{p.y+=.011*sin(a*5)*(1-t)+.048*max(0,-cos(a));return p});
  h.add(hair,'#261e1a');
  return {liner:h.build(),shell:satin.build(),head:skin.build()};
}
// Knuckles roll forward over the straight, swept grip. The index finger reaches
// to the hydraulic lever while the other fingers and thumb close around the bar.
function glove(side){
  const a=new Forge(),p=(x,y,z)=>V(x*side,y,z);
  const palm=loft([[-.052,.036,.012,0,-.034],[-.039,.043,.024,0,-.042],
    [-.025,.043,.034,0,-.041],[-.014,.039,.039,0,-.026],
    [0,.033,.031,0,-.01],[.016,.031,.027,0,.003]],24);
  a.add(palm,ink);
  for(let k=0;k<4;k++){
    const x=(k-1.5)*.02,z=.14*x;
    const curl=k===0?[p(x,-.027,-.068),p(x,-.04,-.092),p(x,-.06,-.112),p(x,-.076,-.113)]:
      [p(x,-.022,-.056+z),p(x,-.035,-.078+z),p(x,-.06,-.073+z),p(x,-.068,-.051+z)];
    a.curve(curl,.0096,'#172327',7,9);
    a.oval(curl.at(-1),V(.0096,.01,.0095),'#151f23');
    a.oval(p(x,-.013,-.066+z),V(.009,.008,.013),'#2e4a50',V(.33));
  }
  a.curve([p(-.024,-.016,-.023),p(-.044,-.047,-.035),p(-.04,-.066,-.05)],.012,ink,8);
  a.add(cyl,'#252f38',V(0,.008,.001),V(.037,.029,.034),V(.45));
  a.block(p(.036,-.008,-.009),V(.003,.009,.029),'#ffbc26',V(.42));
  return a.build();
}
export function kit(m){
  return {...helmet(),shoes:[trainer(-1),trainer(1)],gloves:[glove(-1),glove(1)],
    shiny:mat(0xffffff,.31,{metalness:.16,vertexColors:true}),
    skin:mat(0xffffff,.63,{vertexColors:true})};
}
