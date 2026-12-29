import {T, V, Y, PI, max, min, clamp, mix, damp, sin, cos, exp, smooth} from './geo.js';
import {P,F,R,yaw,grade,bend,sunDir,schools} from './route.js';
export function dolly(camera){
  let side=0,alt=0,dist=1;
  return function(q,dt,cut){
    const s=q.travel,dir=q.dir,v=q.speed/27.778;
    const mode=q.view,fo=F(s).multiplyScalar(dir),ri=R(s).multiplyScalar(dir);
    const rider=P(s,q.off,.92+q.jump*.74);
    const upright=camera.aspect<1;
    const ease=(a,b,k)=>cut?b:damp(a,b,k,dt);
    side=ease(side,q.orbit,10);alt=ease(alt,q.pitch,10);dist=ease(dist,q.zoom,8);
    const intro=!q.playing&&!q.finished,eye=mode===3;
    if(q.finished){
      const gate=schools[dir===1?1:0];
      const a=gate.side;
      const aim=P(gate.s,gate.u+a*1.2,2.55);
      const spot=P(s-dir*(a<0?10:7.4),a>0?-4.5:1.1,2.2);
      camera.position.copy(spot);camera.up.copy(Y);
      camera.lookAt(rider.clone().lerp(aim,.57));
      camera.fov=upright?76:54;camera.updateProjectionMatrix();return;
    }
    const theta=(intro?(upright?-.48:-.65):mode===2?-.335:0)+side;
    const length=(intro?(upright?4.25:4.91):[4.67,3.73,6.03,.01][mode])*(upright?1.18:1)*dist;
    const h=(intro?1.18:[1.37,-.135,2.84,.6][mode])+alt*length;
    const anchor=eye?P(s,q.off+.18*q.lean*dir,1.419+q.jump-.071*q.tuck):rider.clone();
    const position=anchor.clone().addScaledVector(fo,eye?-.066:-cos(theta)*length).addScaledVector(ri,eye?0:sin(theta)*length);
    position.y+=eye?0:max(-.61,h-cos(theta)*length*grade(s)*dir);
    const look=rider.clone();
    if(intro){
      look.addScaledVector(fo,.28).addScaledVector(ri,upright?0:-.72);look.y+=upright?.49:schools[0].kind==='high'?.55:.865;
    }else if(eye){
      look.copy(position).addScaledVector(fo,cos(side)*10).addScaledVector(ri,-sin(side)*10);
      look.y+=grade(s)*dir*10-2.34-alt*10;
    }else{
      const ahead=mode===2?3.6:mode===1?1.7:2.42;
      const lead=Math.max(.02,1-Math.abs(side)*.57);
      const drift=P(s+ahead*dir,q.off,.92+q.jump*.45).sub(P(s,q.off,.92+q.jump*.66));
      look.addScaledVector(drift,lead);look.y+=mode===1?.17:.19;
    }
    camera.position.copy(position);
    camera.up.copy(Y);camera.lookAt(look);
    camera.rotateZ((eye?.105:.041)*q.lean);
    const fov=(intro?49:eye?76:mode===1?53:mode===2?47:47)+8*v+(upright?8:0);
    if(Math.abs(camera.fov-fov)>.008){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld();
  };
}
export function film(renderer,compact){
  const samples=compact?0:4;
  const colorType=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
  const source=new T.WebGLRenderTarget(4,4,{samples,type:colorType,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});
  const low=()=>new T.WebGLRenderTarget(4,4,{type:colorType,depthBuffer:false});
  const bloom=low(),scratch=low(),wide=low(),far=low();
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),blit=new T.Scene();
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new T.Mesh(triangle);quad.frustumCulled=false;blit.add(quad);
  const u={src:{value:source.texture},depthTex:{value:source.depthTexture},pixel:{value:new T.Vector2()},
    dir:{value:new T.Vector2()},hot:{value:bloom.texture},glare:{value:wide.texture},shine:{value:V()},
    tick:{value:0},motion:{value:new T.Matrix4()},velocity:{value:0},near:{value:0},far:{value:0}};
  function pass(code){
    return new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
      defines:compact?{LITE:1}:{},
      vertexShader:`varying vec2 v;
        void main(){v=position.xy*.5+.5;gl_Position=vec4(position,1.);}`,
      fragmentShader:`
        varying vec2 v;
        uniform vec2 pixel,dir;
        uniform sampler2D src,depthTex,hot,glare;
        uniform float tick,velocity,near,far;
        uniform vec3 shine;
        uniform mat4 motion;
        `+code});
  }
  const threshold=pass(`
    void main(){
      vec3 c=vec3(0.);
      for(int i=0;i<4;i++){
        vec2 o=vec2(i%2,i/2)*2.-1.;
        c+=min(vec3(19.),texture2D(src,v+o*pixel).rgb);
      }
      c*=.25;
      float m=max(max(c.r,c.g),c.b);
      gl_FragColor=vec4(c*smoothstep(1.09,3.75,m),1.);
    }`);
  const blur=pass(`
    void main(){
      vec3 c=texture2D(src,v).rgb*.227027;
      c+=(texture2D(src,v+dir*1.384615).rgb+texture2D(src,v-dir*1.384615).rgb)*.316216;
      c+=(texture2D(src,v+dir*3.230769).rgb+texture2D(src,v-dir*3.230769).rgb)*.070270;
      gl_FragColor=vec4(c,1.);
    }`);
  const final=pass(`
    float hash(vec2 p){return fract(52.982*.99*fract(dot(p,vec2(.06711056,.00583715))));}
    float zView(vec2 p){
      float d=texture2D(depthTex,p).x;
      return near*far/(far-d*(far-near));
    }
    vec3 display(vec3 v){
      // Fitted filmic shoulder with slightly more room in blue/cyan skies.
      v=max(vec3(0.),v*.83);
      return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);
    }
    void main(){
      float depth=texture2D(depthTex,v).x,z=zView(v);
      float grain=hash(gl_FragCoord.xy+tick);
      vec4 sample0=texture2D(src,v);
      vec3 color=sample0.rgb;
      #ifndef LITE
      if(z<34.){
        vec2 radius=pixel*clamp(92./z,1.,46.);
        float ao=0.;
        for(int i=0;i<10;i++){
          float a=float(i)*2.399963+grain*1.73;
          vec2 uv=v+vec2(cos(a),sin(a))*radius*(.14+.095*float(i));
          float dz=z-zView(uv);
          ao+=smoothstep(.024,.125,dz)*(1.-smoothstep(.1,.66,dz));
        }
        color*=1.-min(.29,ao*.047)*(1.-smoothstep(16.,33.,z));
      }
      if(velocity>1. && sample0.a>.17 && z>.12 && z<450.){
        vec4 prev=motion*vec4(v*2.-1.,depth*2.-1.,1.);
        vec2 delta=(prev.xy/prev.w*.5+.5-v)*.723;
        float blend=smoothstep(.8,6.,velocity)*smoothstep(.0009,.0042,length(delta));
        delta*=min(1.,.0215/(length(delta)+1.e-5));
        vec3 flow=color;float total=1.;
        for(int i=0;i<9;i++){
          vec2 uv=v+delta*((float(i)+grain)/9.-.448);
          vec4 tap=texture2D(src,uv);
          float weight=smoothstep(.17,.75,tap.a);
          flow+=tap.rgb*weight;total+=weight;
        }
        color=mix(color,flow/total,blend*.55);
      }
      #endif
      vec2 d=shine.xy-v,metric=vec2(pixel.y/pixel.x,1.);
      float r=length(d*metric);
      vec3 halo=texture2D(hot,v).rgb*.124+texture2D(glare,v).rgb*.14;
      color+=halo;
      if(shine.z>.0&&r<1.03){
        float vis=0.,sunlit=0.;
        // Integrate the whole solar disc. One depth comparison at its
        // centre would abruptly turn the lens effect on/off under leaves.
        for(int i=0;i<12;i++){
          float f=(float(i)+grain)/12.;
          vec2 uv=v+d*(1.-f*f);
          vis+=step(.999988,texture2D(depthTex,uv).x);
          float az=float(i)*2.399963;
          vec2 off=vec2(cos(az),sin(az))*.0109*sqrt((float(i)+.5)/12.)/metric;
          sunlit+=step(.99999,texture2D(depthTex,shine.xy+off).x);
        }
        float open=(sunlit/12.)*shine.z;
        float light=(vis/12.)*shine.z;
        float a=atan(d.y,d.x*metric.x)+.098;
        float dst=exp(-r*14.7);
        float streak=(pow(max(0.,cos(a*8.)),44.)+.39*pow(max(0.,cos(a*14.)),88.))*dst;
        float veil=(.156*light*exp(-r*4.55)+.149*open*exp(-r*5.58));
        color+=vec3(1.,.702,.359)*(veil+2.87*open*streak+.04*light*light*exp(-r*2.4));
        vec2 lens=v-.5;vec2 pivot=shine.xy-.5;
        float ghost=length((lens+pivot*.71)*metric);
        color+=vec3(.009,.016,.011)*open*shine.z*(1.-smoothstep(.047,.061,ghost));
      }
      vec2 k=v-.5;
      color*=1.-.53*dot(k,k);
      color=display(color);
      float lum=dot(color,vec3(.2126,.7152,.0722));
      color=mix(vec3(lum),color,1.025);
      color*=vec3(1.017,1.003,.977);
      color+=vec3(.001,.005,.011)*(1.-smoothstep(.0,.29,lum));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=.009*(grain-.5);
    }`);
  const size=new T.Vector2();
  function resize(){
    renderer.getDrawingBufferSize(size);
    const w=size.x,h=size.y;
    source.setSize(w,h);u.pixel.value.set(1/w,1/h);
    for(const rt of [bloom,scratch])rt.setSize(max(1,w>>2),max(1,h>>2));
    for(const rt of [wide,far])rt.setSize(max(1,w>>4),max(1,h>>4));
  }
  function draw(shader,target,src,dx=0,dy=0){
    u.src.value=src.texture;u.dir.value.set(dx/src.width,dy/src.height);
    quad.material=shader;renderer.setRenderTarget(target);renderer.render(blit,ortho);
  }
  const previous=new T.Matrix4(),vp=new T.Matrix4(),inverse=new T.Matrix4();
  let index=0;
  function render(scene,camera,speed,cut){
    renderer.setRenderTarget(source);renderer.render(scene,camera);
    draw(threshold,bloom,source);draw(blur,scratch,bloom,1,0);draw(blur,bloom,scratch,0,1);
    draw(blur,far,bloom,3.6,0);draw(blur,wide,far,0,1.2);
    const sun=u.shine.value.copy(camera.position).addScaledVector(sunDir,100).project(camera);
    sun.x=.5*sun.x+.5;sun.y=.5*sun.y+.5;
    sun.z=sun.z>=1?0:smooth(-.015,.066,sunDir.y)*smooth(.0,.14,min(sun.x,sun.y,1-sun.x,1-sun.y));
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    inverse.copy(vp).invert();u.motion.value.multiplyMatrices(previous,inverse);
    previous.copy(vp);u.tick.value=index++%71;
    u.velocity.value=cut?0:speed;u.near.value=camera.near;u.far.value=camera.far;
    draw(final,null,source);
  }
  resize();return {render,resize};
}
