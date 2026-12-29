import {T,V,clamp,smooth,mix,grid,mesh} from './geo.js';
async function asset(url){
  const res=await fetch(new URL(url,import.meta.url));
  if(!res.ok)throw Error('Missing '+url);
  return res;
}
const data=await (await asset('./map/zhenxiong.json')).json();
export const line=new URLSearchParams(location.search).get('line')==='junior'?'junior':'high';
export const area={...data,...data.routes[line]};
export const hWalk=0, sunDir=V(1,.4,-.1).normalize(),start=0,finish=area.finish,sMin=-62,sMax=Math.ceil(finish)+62;
export const {stops,crossings,schools}=area;
export const closed=(s,side=0,r=0)=>crossings.some(([t,k,w])=>(!k||!side||side===k)&&Math.abs(t-s)<w/2+r);
export const atGate=(s,side=0,r=0)=>schools.some(p=>(!side||side===p.side)&&Math.abs(s-p.s)<r+12);
export const park=(s,side)=>line==='high'&&((s>340&&s<484&&side===1)||(s>620&&s<762&&side===-1)||(s>2110&&s<2190&&side===1));
export function clearLot(s,side,width=20,depth=16){
  const r=width*.5;
  return !closed(s,side,r+3)&&!atGate(s,side,r+31)&&s+r<sMax-2
   &&!park(s-r,side)&&!park(s+r,side)&&!park(s,side)
   &&Math.abs(bend(s,Math.max(8,r)))*(depth+15)<.52;
}
const track=area.track;
function sample(s,k){
 const a=clamp(s+area.zero,0,track.length-1.00001),i=Math.floor(a);
 return mix(track[i][k],track[i+1][k],a-i);
}
export const ground=s=>sample(s,2),grade=s=>(ground(s+4)-ground(s-4))/8;
export const yaw=s=>Math.atan2(sample(s-1.4,0)-sample(s+1.4,0),sample(s+1.4,1)-sample(s-1.4,1));
export const R=s=>V(Math.cos(yaw(s)),0,-Math.sin(yaw(s))),F=s=>V(-Math.sin(yaw(s)),0,-Math.cos(yaw(s)));
export function P(s,u=0,h=0){
 const a=yaw(s);
 return V(sample(s,0)+Math.cos(a)*u,ground(s)+h,-sample(s,1)-Math.sin(a)*u);
}
export const walkP=P,walkYaw=yaw,walkF=F,walkR=R,localStation=q=>q.travel;
export const lamps=[];
for(let s=-39;s<sMax-2;s+=31)if(!closed(s,0,1.6)&&!atGate(s,0,2))lamps.push(s);
export function bend(s,span=1){
  const a=walkYaw(s-span),b=walkYaw(s+span);
  return Math.atan2(Math.sin(a-b),Math.cos(a-b))/(2*span);
}
const val=(a,s,u)=>typeof a==='function'?a(s,u):a;
export function ribbon(parent,material,left,right,h,opts={}){
  if(opts.from===undefined&&opts.to===undefined){
    const result=[];
    for(let i=sMin;i<sMax;i+=288)result.push(ribbon(parent,material,left,right,h,{...opts,from:i,to:Math.min(i+288,sMax)}));
    return result;
  }
  const {from=sMin,to=sMax,step=1.7,across=1,scale=4,us=scale,vs=scale,flip=false,uv,color}=opts;
  // u: across, v: along the route. Right × forward gives up.
  const geo=grid(across,Math.ceil((to-from)/step),(u,v)=>{
    const s=mix(from,to,v),x=mix(val(left,s),val(right,s),u);
    return P(s,x,val(h,s,u));
  },{reverse:flip,uv:uv||((u,v)=>{
    const s=mix(from,to,v);
    return [u*(val(right,s)-val(left,s))/us,s/vs-Math.floor(from/vs)];
  }),color:color||(material.vertexColors?()=>new T.Color(0xffffff):null)});
  return mesh(parent,geo,material,V(),false,true);
}
export function fascia(parent,material,x,low,high,pointsEast=true,opts={}){
  if(opts.from===undefined&&opts.to===undefined){
    const walls=[];
    for(let i=sMin;i<sMax;i+=288)walls.push(fascia(parent,material,x,low,high,pointsEast,{...opts,from:i,to:Math.min(i+288,sMax)}));
    return walls;
  }
  return ribbon(parent,material,x,x,(s,u)=>mix(val(low,s),val(high,s),u),
    {...opts,flip:pointsEast,uv:(u,v)=>[mix(opts.from??sMin,opts.to??sMax,v)/(opts.scale||2),u]});
}
export function frame(s,u=0,height=0){
  const center=P(s,u,height),f=F(s),r=R(s);
  return (x=0,y=0,z=0)=>center.clone().addScaledVector(r,x).addScaledVector(f,-z).add(V(0,y));
}
