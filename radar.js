import {area,line,P,finish,stops,ground,grade} from './route.js';
const $=id=>document.getElementById(id);
export const fmt=t=>[Math.floor(t/60),Math.floor(t%60)].map(x=>String(x).padStart(2,'0')).join(':');
export function hud(){
  const canvas=$('profile'),ctx=canvas.getContext('2d');
  const w=canvas.width=516,h=canvas.height=100;
  const rows=area.track.slice(area.zero,area.zero+Math.round(finish)+1);
  const bound=k=>{const a=rows.map(p=>p[k]);return [Math.min(...a),Math.max(...a)]};
  const [west,east]=bound(0),[south,north]=bound(1),[low,high]=bound(2);
  const scale=522/Math.max(east-west,north-south),bar=line==='high'?500:100;
  const x=s=>9+(w-18)*s/finish,y=s=>83-65*(ground(s)-low)/Math.max(4,high-low);
  const gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,'#ffbf546b');gradient.addColorStop(1,'#ffbf5400');
  let prev=-1;
  const chart=$('chart'),map=chart.getContext('2d'),route=$('route'),ink='#ffd273';
  chart.width=chart.height=820;
  const base=document.createElement('canvas');base.width=base.height=820;
  const g=base.getContext('2d');
  const middleX=(west+east)*.5,middleY=(south+north)*.5;
  const project=(east,north)=>[410+(east-middleX)*scale,410+(middleY-north)*scale];
  const pos=s=>{const p=P(s);return project(p.x,-p.z)};
  function poly(path,color,width){
    g.beginPath();g.lineWidth=width;g.strokeStyle=color;
    for(const p of path)g.lineTo(...project(...p));
    g.stroke();
  }
  g.fillStyle='#142727';g.fillRect(0,0,820,820);
  g.lineCap=g.lineJoin='round';
  for(const [x,y,w,d,a] of area.blocks){
    g.save();g.translate(...project(x,y));g.rotate(-a);g.fillStyle='#233836';g.fillRect(-w*scale*.5,-d*scale*.5,w*scale,d*scale);g.restore();
  }
  for(const [i,k,path]of area.roads)poly(path,['#2f4444','#405956','#526d67','#366c85'][k],[1.8,4.5,7.5,8][k]);
  poly(rows,'#101e18',13);poly(rows,ink,6);
  g.textBaseline='middle';g.lineWidth=7;
  function label(t,x,y,size,col,side){
    g.font='600 '+size+'px "Microsoft YaHei",sans-serif';g.textAlign=side;
    g.strokeStyle='#142727';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y);
  }
  for(const point of stops){
    const [x,y]=pos(point.s);
    g.beginPath();g.arc(x,y,10,0,Math.PI*2);g.fillStyle='#142727';g.fill();g.strokeStyle=ink;g.lineWidth=4;g.stroke();
    const align=line==='high'?[
      [0,44,'center'],[-20,-38,'center'],[-13,45,'center'],[13,91,'center'],[26,12,'left'],[-16,-40,'center']
    ]:[[0,48,'center'],[0,-46,'center'],[0,-46,'center'],[0,43,'center']];
    const [dx,dy,anchor]=align[stops.indexOf(point)];
    label(point.name,x+dx,y+dy,point.s===0||point.s===finish?32:26,'#fff',anchor);
  }
  label('↑ 北',750,49,29,ink,'center');
  g.fillStyle='#eefde4';g.fillRect(38,753,bar*scale,4);label(bar+' m',38,727,24,'#d4e5df','left');
  label('© OpenStreetMap 贡献者',786,775,21,'#b3c6bf','right');
  let shown=false;
  function toggle(){
    shown=!shown;route.classList.toggle('open',shown);route.setAttribute('aria-expanded',shown);
    route.title=shown?'收起地图 G':'路线地图 G';prev=-1;
  }
  route.onclick=toggle;
  window.addEventListener('keydown',e=>{if(e.code==='KeyG'&&!e.repeat&&!e.ctrlKey&&!e.metaKey)toggle()});
  function locate(s){
    map.drawImage(base,0,0);
    const [x,y]=pos(s);
    for(const [r,c]of [[28,'#ff88234d'],[16,'#fff'],[11,'#fa691a']]){
       map.fillStyle=c;map.beginPath();map.arc(x,y,r,0,Math.PI*2);map.fill();
    }
  }
  function plot(s){
    ctx.clearRect(0,0,w,h);ctx.lineWidth=3;
    ctx.beginPath();
    for(let i=0;i<=226;i++){const d=finish*i/226;ctx.lineTo(x(d),y(d))}
    ctx.strokeStyle='#c1cbcc';ctx.stroke();
    ctx.lineTo(w-9,h);ctx.lineTo(9,h);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
    const dot=(d,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(d),y(d),r,0,Math.PI*2);ctx.fill()};
    for(const stop of stops)dot(stop.s,5,stop.s<=s?'#ffd273':'#fff');
    dot(s,10,'#071b19');dot(s,7.5,'#ffd273');
  }
  return (q,light)=>{
    $('now').textContent=light.now;
    for(const b of document.querySelectorAll('[data-time]'))b.setAttribute('aria-pressed',+b.dataset.time===light.mode);
    $('sound').setAttribute('aria-pressed',q.sound);
    $('speed').textContent=Math.round(q.speed*3.6);
    $('odo').textContent=(q.roll/1000).toFixed(2);
    $('timer').textContent=fmt(q.elapsed);
    const slope=grade(q.travel)*100*q.dir;
    $('status').textContent=(q.spin?'360° 跳转':q.jump?'腾空':q.brake?'刹车':q.press>.5?'压弯':q.cruise?'巡航':q.drive>.4?'踩踏':q.speed>.1?'滑行':'静止')+'　'+(slope>=0?'↗ ':'↘ ')+Math.abs(slope).toFixed(1)+'%';
    const p=(q.dir===1?stops:[...stops].reverse()).find(x=>(x.s-q.travel)*q.dir>2);
    const d=p?Math.abs(p.s-q.travel):0;
    $('next').textContent=q.playing?(p?p.name.split('·')[0]:(q.dir>0?'镇雄四中':'镇雄一中')):(line==='high'?'高中部':'初中部')+' · 路线图';
    $('remain').textContent=q.playing?Math.round(d)+' m':(finish/1000).toFixed(2)+' km';
    if(Math.abs(prev-q.travel)>.45){plot(q.travel);if(shown)locate(q.travel);prev=q.travel}
  };
}
