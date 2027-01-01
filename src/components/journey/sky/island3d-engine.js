/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-unused-expressions */
// Engine đảo bay 3D low-poly — tích hợp từ "Quần Đảo Bay 3D.html".
// Dùng three.js cài đặt cục bộ (không CDN), dựng trên canvas được truyền vào.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";



/* ================= factory: mỗi canvas một trạng thái riêng ================= */
export const ISLAND_THEME_IDS = [
  "quan-an", "anh-dao", "mua-dong", "bien", "sa-mac", "phep-thuat", "mua-thu", "khung-long", "keo-ngot",
];

/**
 * Tạo một engine đảo 3D độc lập (mỗi canvas có RNG / X / MATS riêng, không chia sẻ
 * trạng thái toàn cục). Gọi createIslandEngine() rồi mountIsland(canvas, themeId).
 */
export function createIslandEngine() {
  /* ================= tiện ích ================= */
  const PI=Math.PI, TAU=PI*2;
  let RNG=mulberry(1);
  function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  const rnd=(a=0,b=1)=>a+(b-a)*RNG();
  const pick=a=>a[(RNG()*a.length)|0];
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const UP=V(0,1,0);
  const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};

  const MATS={
    std:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0}),
    gloss:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.05}),
    glow:new THREE.MeshBasicMaterial({vertexColors:true})
  };

  /* làm gồ ghề khối đa diện (các đỉnh trùng nhau dịch như nhau) */
  function rough(g,amt,seed=rnd(0,99)){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=Math.round(x*97)/97,l=Math.round(y*97)/97,m=Math.round(z*97)/97;
      p.setXYZ(i,x+(hash(k+seed,l,m)-.5)*amt,y+(hash(k,l+seed,m)-.5)*amt,z+(hash(k,l,m+seed)-.5)*amt);
    }
    return g;
  }

  /* ================= Bag: gom mọi khối thành vài lưới lớn ================= */
  class Bag{
    constructor(){this.b={std:[],gloss:[],glow:[]};this.stack=[new THREE.Matrix4()]}
    at(x,y,z,ry,s,fn){
      const m=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(UP,ry||0),V(s||1,s||1,s||1));
      this.stack.push(this.stack.at(-1).clone().multiply(m));fn();this.stack.pop();
    }
    world(x,y,z){return V(x,y,z).applyMatrix4(this.stack.at(-1))}
    add(geo,color,o={}){
      const g=geo.index?geo.toNonIndexed():geo;
      g.deleteAttribute('uv');
      if(o.flat)g.computeVertexNormals();
      const s=o.s??1,sv=Array.isArray(s)?V(...s):V(s,s,s);
      const q=o.q||new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r||[0,0,0])));
      const m=new THREE.Matrix4().compose(V(...(o.p||[0,0,0])),q,sv);
      g.applyMatrix4(this.stack.at(-1).clone().multiply(m));
      const n=g.attributes.position.count,c=new Float32Array(n*3),p=g.attributes.position;
      const col=typeof color==='function'?null:new THREE.Color(color);
      for(let i=0;i<n;i++){const k=col||color(p.getX(i),p.getY(i),p.getZ(i));c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));
      this.b[o.m||'std'].push(g);
    }
    box(x,y,z,w,h,d,c,o={}){this.add(new THREE.BoxGeometry(w,h,d),c,{...o,p:[x,y,z]})}
    rbox(x,y,z,w,h,d,c,o={}){this.add(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*(o.rad??.22)),c,{...o,p:[x,y,z]})}
    cyl(x,y,z,rt,rb,h,c,seg=10,o={}){this.add(new THREE.CylinderGeometry(rt,rb,h,seg),c,{flat:seg<9,...o,p:[x,y,z]})}
    cone(x,y,z,r,h,c,seg=10,o={}){this.add(new THREE.ConeGeometry(r,h,seg),c,{flat:true,...o,p:[x,y,z]})}
    ball(x,y,z,r,c,o={}){this.add(new THREE.IcosahedronGeometry(r,o.d??2),c,{...o,p:[x,y,z]})}
    rock(x,y,z,r,c,o={}){this.add(rough(new THREE.DodecahedronGeometry(r,0),r*.5),c,{flat:true,r:[rnd(-.3,.3),rnd(0,TAU),rnd(-.3,.3)],...o,p:[x,y,z]})}
    torus(x,y,z,R,t,c,o={}){this.add(new THREE.TorusGeometry(R,t,8,o.seg??28,o.arc??TAU),c,{...o,p:[x,y,z]})}
    beam(a,b,r1,r2,c,seg=7,o={}){
      const A=V(...a),B=V(...b),d=B.clone().sub(A),len=d.length();
      const q=new THREE.Quaternion().setFromUnitVectors(UP,d.normalize());
      this.add(new THREE.CylinderGeometry(r2,r1,len,seg),c,{...o,q,p:A.lerp(B,.5).toArray()});
    }
    build(){
      const grp=new THREE.Group();
      for(const k in this.b){
        if(!this.b[k].length)continue;
        const g=mergeGeometries(this.b[k],false);this.b[k].forEach(x=>x.dispose());this.b[k]=[];
        const mesh=new THREE.Mesh(g,MATS[k]);
        mesh.castShadow=mesh.receiveShadow=k!=='glow';grp.add(mesh);
      }
      return grp;
    }
  }


  const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  /* Vân mềm cho hạt tuyết (đĩa mờ dần ra mép) và cánh hoa (hình cánh bo tròn). */
  const flakeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,31);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(255,255,255,.95)');g.addColorStop(.85,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  const petalTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.translate(32,32);
    x.beginPath();x.moveTo(0,-25);x.bezierCurveTo(19,-22,24,3,0,25);x.bezierCurveTo(-24,3,-19,-22,0,-25);x.closePath();
    const g=x.createRadialGradient(0,-5,2,0,2,27);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.75,'rgba(255,255,255,.88)');g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g;x.fill();return new THREE.CanvasTexture(c)})();

  /* ================= trạng thái một hòn đảo ================= */
  let X=null; // {bag, root, skyRoot, anim, blocks, glows, lights, th, edge}
  // Khi dựng đồ nền (mây, mặt trăng, đảo vệ tinh) thì gắn vào skyRoot thay vì root,
  // để camera nền riêng giữ chúng nằm trọn khung mà không bắt đảo chính phải nhỏ lại.
  let IN_SKY=false;
  function glow(x,y,z,size,color,day=.25){
    const m=new THREE.SpriteMaterial({map:glowTex,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const s=new THREE.Sprite(m);s.position.copy(X.bag.world(x,y,z));s.scale.setScalar(size);s.userData.day=day;(IN_SKY?X.skyRoot:X.root).add(s);X.glows.push(s);
  }
  function lamp(x,y,z,color=0xffb45a){X.lights.push([X.bag.world(x,y,z),color])}
  function block(x,z,r){X.blocks.push([x,z,r])}
  function inside(x,z,m=0){return Math.hypot(x,z)<X.edge(Math.atan2(z,x))-m}
  function free(x,z,r){return inside(x,z,r+.15)&&X.blocks.every(([a,b,c])=>(x-a)**2+(z-b)**2>(c+r)**2)}
  function scatter(n,r,fn,reserve=true){
    let k=0;for(let i=0;i<n*30&&k<n;i++){
      const a=rnd(0,TAU),d=Math.sqrt(rnd())*9.8,x=Math.cos(a)*d,z=Math.sin(a)*d;
      if(!free(x,z,r))continue;if(reserve)block(x,z,r);fn(x,z,k);k++;
    }
  }
  /* lưới chuyển động riêng */
  function moving(fn){const main=X.bag,b=new Bag();X.bag=b;fn(b);X.bag=main;const g=b.build();(IN_SKY?X.skyRoot:X.root).add(g);return g}

  /* ================= thân đảo ================= */
  function strip(rows,segs){
    const pos=[],idx=[];
    rows.forEach(f=>{for(let j=0;j<=segs;j++)pos.push(...f(j/segs*TAU))});
    const w=segs+1;
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<segs;j++){const a=i*w+j,b=a+1,c=a+w,d=c+1;idx.push(a,b,c,b,d,c)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  const polar=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
  function mkEdge(R0){const p=[rnd(0,6),rnd(0,6),rnd(0,6)];return a=>R0*(1+.055*Math.sin(3*a+p[0])+.035*Math.sin(5*a+p[1])+.02*Math.sin(9*a+p[2]))}
  function patchColor(list,sc=.55){const cs=list.map(c=>new THREE.Color(c));return(x,y,z)=>{
    const n=Math.sin(x*sc*1.7+Math.sin(z*sc*2.3))*.5+Math.sin(z*sc*1.3+x*sc)*.5;
    return cs[Math.max(0,Math.min(cs.length-1,Math.floor((n+1)/2*cs.length)))]}}

  function base(th,edge,depth=1.22){
    const b=X.bag,segs=144;
    const top=[];for(let i=0;i<=26;i++){const t=i/26;top.push(a=>{const r=edge(a)*t,x=Math.cos(a)*r,z=Math.sin(a)*r;return[x,.02*Math.sin(x*2.1)*Math.cos(z*1.7)*(1-t),z]})}
    b.add(strip(top,segs),patchColor(th.grass));
    const ph=rnd(0,9);
    const drip=a=>Math.pow(Math.max(0,Math.sin(a*21+ph+Math.sin(a*5)*2)),3)*.7+Math.pow(Math.max(0,Math.sin(a*11+ph*2)),6)*.45;
    b.add(strip([a=>polar(a,edge(a)-.02,0),a=>polar(a,edge(a)+.22,-.06),a=>polar(a,edge(a)+.34,-.25),a=>polar(a,edge(a)+.27,-.5-drip(a)*.7),a=>polar(a,edge(a)+.12,-.62-drip(a)),a=>polar(a,edge(a)-.18,-.55-drip(a)*.6)],288),th.lip);
    b.add(strip([a=>polar(a,edge(a)-.12,-.3),a=>polar(a,edge(a)-.05+.12*Math.sin(a*17),-.95),a=>polar(a,edge(a)*.93+.15*Math.sin(a*13),-1.55),a=>polar(a,edge(a)*.82,-1.9)],segs),th.dirt);
    b.add(strip([a=>polar(a,edge(a)*.82,-1.4),a=>polar(a,edge(a)*.5,-3.8*depth),a=>polar(a,edge(a)*.24,-6*depth),a=>polar(a,.05,-7.8*depth)],40).toNonIndexed(),th.rocks[0],{flat:true});
    const levels=7,R0=edge(0);
    for(let L=0;L<levels;L++){
      const t=L/levels,rad=R0*.83*Math.pow(1-t,.9),y=-1.55-L*.92*depth,n=Math.max(5,Math.round(rad*4.2));
      for(let i=0;i<n;i++){
        const a=i/n*TAU+rnd(-.2,.2),rr=rad*rnd(.82,1.02),s=rnd(.8,1.3)*(1-t*.35);
        b.rock(Math.cos(a)*rr,y+rnd(-.35,.35),Math.sin(a)*rr,s,pick(th.rocks),{s:[rnd(.75,1.15),rnd(1,1.75),rnd(.75,1.15)]});
        if(RNG()<.5)b.rock(Math.cos(a+.2)*rr*.98,y+rnd(.1,.6),Math.sin(a+.2)*rr*.98,s*.5,pick(th.rocks));
      }
    }
    for(let i=0;i<6;i++){const a=rnd(0,TAU),r=i?rnd(.4,2):0;b.cone(Math.cos(a)*r,-7.6*depth-rnd(0,.8)+r*.5,Math.sin(a)*r,rnd(.45,.85),rnd(1.6,2.8),pick(th.rocks),5,{r:[PI,rnd(0,3),0]})}
    /* dây leo */
    if(th.vine)for(let i=0;i<22;i++){
      const a=rnd(0,TAU),len=rnd(1.2,3.6),r=edge(a)+.25;let prev=polar(a,r,-.5);
      for(let k=1;k<=len*5;k++){
        const y=-.5-k*.2,rr=r-k*.022*1.6+Math.sin(k*.9+i)*.07,aa=a+Math.sin(k*.6+i)*.018,p=polar(aa,rr,y);
        b.beam(prev,p,.035,.03,th.vine[0],4);prev=p;
        b.ball(p[0]+rnd(-.14,.14),p[1],p[2]+rnd(-.14,.14),rnd(.08,.16),pick(th.vine),{d:0,s:[1,.55,1],r:[rnd(-.6,.6),rnd(0,3),rnd(-.6,.6)],flat:true});
      }
    }
    /* tinh thể */
    if(th.crystal)for(let i=0;i<8;i++){
      const a=i/8*TAU+rnd(-.3,.3),y=-rnd(1.8,4.6),r=R0*.83*Math.pow(1-(-y-1.55)/(7*.92*depth),.9)+.95;
      crystal(Math.cos(a)*r,y,Math.sin(a)*r,rnd(1,1.5),th.crystal,[Math.sin(a)*.7,0,-Math.cos(a)*.7]);
    }
  }
  function crystal(x,y,z,s,col,rot=[0,0,0]){
    const b=X.bag;
    b.add(new THREE.OctahedronGeometry(.3*s),col,{p:[x,y,z],s:[1,2.6,1],r:rot,m:'glow',flat:true});
    b.add(new THREE.OctahedronGeometry(.2*s),col,{p:[x+.25*s,y-.15*s,z+.1],s:[1,2.2,1],r:[rot[0]+.3,1,rot[2]-.4],m:'glow',flat:true});
    glow(x,y,z,2.2*s,col,.3);
  }

  /* đảo vệ tinh */
  function satellites(th,deco){
    IN_SKY=true;
    [[-13.2,1.2,-1,1.55],[12.8,-3.2,2,1.45],[-8.8,-7.6,4,.8],[11.2,-7.8,-3,.85],[5,3.5,-13,1.1]].forEach(([x,y,z,s],i)=>{
      const g=moving(b=>{
        const e=a=>1+.12*Math.sin(a*5+i);
        b.add(strip([a=>[0,.05,0],a=>polar(a,e(a),0),a=>polar(a,e(a)+.1,-.18),a=>polar(a,e(a)*.85,-.3-.12*Math.max(0,Math.sin(a*9)))],36),th.lip);
        b.add(new THREE.CircleGeometry(.98,24),th.grass[0],{r:[-PI/2,0,0],p:[0,.06,0]});
        b.cone(0,-1.1,0,.85,1.8,th.rocks[1]||th.rocks[0],6,{r:[PI,0,0]});
        for(let k=0;k<7;k++){const a=k/7*TAU;b.rock(Math.cos(a)*.6,-.78-rnd(0,.3),Math.sin(a)*.6,rnd(.28,.42),pick(th.rocks),{s:[1,1.7,1]})}
        deco(i);
      });
      g.position.set(x,y,z);g.scale.setScalar(s);
      X.anim.push(t=>g.position.y=y+Math.sin(t*.7+i*1.9)*.35);
    });
    IN_SKY=false;
  }
  function clouds(col=0xffffff){
    IN_SKY=true;
    for(let i=0;i<5;i++){
      const g=moving(b=>{for(let k=0;k<7;k++)b.ball(k*.55-1.6+rnd(-.2,.2),rnd(-.12,.25),rnd(-.4,.4),rnd(.35,.75)*(k>0&&k<6?1:.6),col,{d:2,s:[1,.72,1]})});
      g.children.forEach(m=>m.castShadow=false);
      const r=rnd(14,19),a0=i/5*TAU+rnd(),y=rnd(-6,8);g.scale.setScalar(rnd(.55,.95));
      X.anim.push(t=>{const a=a0+t*.025;g.position.set(Math.cos(a)*r,y,Math.sin(a)*r);g.rotation.y=-a+PI/2});
    }
    IN_SKY=false;
  }

  /* ================= nước ================= */
  function waterMat(c1,c2,fall,opacity=.92){
    const m=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:!fall,
      uniforms:{t:{value:0},a:{value:new THREE.Color(c1)},b:{value:new THREE.Color(c2)},dim:{value:1},op:{value:opacity}},
      vertexShader:`varying vec2 u;varying vec3 w;uniform float t;void main(){u=uv;vec3 p=position;${fall?'p.x+=sin(u.y*30.-t*7.+u.x*6.)*.03;p.z+=cos(u.y*24.-t*6.)*.03;':''}w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform float t,dim,op;uniform vec3 a,b;varying vec2 u;varying vec3 w;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){${fall?`
        float s=n(vec2(u.x*11.,u.y*9.-t*3.2))*.65+n(vec2(u.x*23.,u.y*17.-t*5.))*.35;
        float k=smoothstep(.48,.75,s)+smoothstep(.38,.5,abs(u.x-.5));
        vec3 c=mix(a,b,clamp(k,0.,1.));float al=op*(1.-smoothstep(.86,1.,u.y))*(1.-smoothstep(.43,.5,abs(u.x-.5))*.6);`:`
        float s=n(w.xz*2.2+vec2(t*.45,t*.2))+n(w.xz*2.6-vec2(t*.3,t*.4));
        float k=smoothstep(.09,.0,abs(s-1.));
        float ring=smoothstep(.82,.98,u.y);
        vec3 c=mix(a,b,clamp(k*.8+ring*.7,0.,1.));float al=op;`}
        gl_FragColor=vec4(c*dim,al);
        #include <colorspace_fragment>
      }`});
    X.anim.push(t=>m.uniforms.t.value=t);X.waters.push(m);return m;
  }
  function ribbon(pts,width,mat){
    const curve=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',.2),N=70,pos=[],uv=[],idx=[];
    const a0=pts[0],a1=pts[pts.length-1],side=V(-(a1[2]-a0[2]),0,a1[0]-a0[0]).normalize();
    for(let i=0;i<=N;i++){
      const p=curve.getPoint(i/N),w=width*(1+ (i/N)*.12)/2;
      for(let j=0;j<=6;j++){const u=j/6,q=p.clone().addScaledVector(side,(u-.5)*2*w);q.y+=Math.sin(u*PI)*.07;pos.push(q.x,q.y,q.z);uv.push(u,i/N)}
    }
    for(let i=0;i<N;i++)for(let j=0;j<6;j++){const a=i*7+j;idx.push(a,a+1,a+7,a+1,a+8,a+7)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m=new THREE.Mesh(g,mat);X.root.add(m);return m;
  }
  function foam(cx,cy,cz,n,spread,color=0xffffff){
    const im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.25,transparent:true,opacity:.7,roughness:1,depthWrite:false}),n);
    const d=[...Array(n)].map(()=>[rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(0,1),rnd(.07,.3)]),o=new THREE.Object3D();
    X.anim.push(t=>{d.forEach(([x,y,z,ph,s],i)=>{const k=(t*.7+ph)%1;o.position.set(cx+x*spread*(.5+k),cy+y*spread*.4+k*spread*.5,cz+z*spread*(.5+k));o.scale.setScalar(s*(1-k*.7)*spread*1.2);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.instanceMatrix.needsUpdate=true});
    im.frustumCulled=false;X.root.add(im);
  }
  /* ao + suối + thác. ang: hướng thác đổ */
  function pondFall(ang,o={}){
    const b=X.bag,c1=o.c1??0x22b8ea,c2=o.c2??0xd8fbff,pr=o.r??2.1;
    const e=X.edge(ang),dx=Math.cos(ang),dz=Math.sin(ang),cd=e-pr-1.1,cx=dx*cd,cz=dz*cd;
    const ph=rnd(0,6),rad=a=>pr*(1+.12*Math.sin(3*a+ph)+.07*Math.sin(5*a));
    const rows=[0,.35,.65,.85,1].map(t=>a=>[cx+Math.cos(a)*rad(a)*t,.07,cz+Math.sin(a)*rad(a)*t]);
    const g=strip(rows,48),uv=[];rows.forEach((_,i)=>{for(let j=0;j<=48;j++)uv.push(j/48,[0,.35,.65,.85,1][i])});
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const pm=new THREE.Mesh(g,waterMat(c1,c2,false,o.op??.95));X.root.add(pm);
    block(cx,cz,pr+.45);block(dx*(e-.8),dz*(e-.8),1);
    /* đá quanh ao */
    for(let a=0;a<TAU;a+=.22){
      let da=Math.atan2(Math.sin(a-ang),Math.cos(a-ang));if(Math.abs(da)<.45)continue;
      b.rock(cx+Math.cos(a)*(rad(a)+.1),.08,cz+Math.sin(a)*(rad(a)+.1),rnd(.18,.34),pick(o.stones??[0xd9d6cf,0xbdb8b0,0xe8e4da]),{s:[1,.75,1]});
    }
    const P=(d,y)=>[dx*d,y,dz*d];
    ribbon([P(cd+pr*.75,.09),P(e-.3,.1),P(e+.35,.02),P(e+.75,-.6),P(e+1.05,-2.5),P(e+1.25,-6),P(e+1.35,-10)],1.25,waterMat(c1,c2,true,o.op??.93));
    foam(dx*(e+1.35),-10,dz*(e+1.35),70,1.1,o.foam??0xffffff);
    foam(dx*(e+.45),-.1,dz*(e+.45),22,.55,o.foam??0xffffff);
    for(const s of[-1,1])b.rock(dx*(e-.15)-dz*s*.85,.12,dz*(e-.15)+dx*s*.85,.34,0xc9c4ba);
    if(o.lily!==false){
      for(let i=0;i<6;i++){const a=rnd(0,TAU),d=rnd(.2,pr*.65),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
        b.cyl(x,.1,z,.27,.27,.03,pick([0x3da544,0x58bd4a]),14);
        if(i<3){for(let k=0;k<6;k++){const q=k/6*TAU;b.ball(x+Math.cos(q)*.09,.18,z+Math.sin(q)*.09,.08,0xff9ec4,{d:1,s:[1,.7,1]})}b.ball(x,.22,z,.06,0xffe14a,{d:1})}
      }
      for(let i=0;i<14;i++){const a=ang+PI+rnd(-2,2),x=cx+Math.cos(a)*(rad(a)+.4),z=cz+Math.sin(a)*(rad(a)+.4),h=rnd(.4,.8);
        b.beam([x,0,z],[x+rnd(-.1,.1),h,z],.025,.02,0x4f9b32,4);b.cyl(x,h,z,.055,.055,.18,0x8a5a2b,6)}
    }
    return{cx,cz,pr};
  }

  /* ================= cây cỏ, đồ vật ================= */
  const GREENS=[0x4caf35,0x62c23c,0x3f9a32,0x7ccf3f];
  function blob(x,y,z,r,cols,n=1){
    const b=X.bag;
    b.add(rough(new THREE.IcosahedronGeometry(r*.9,3),r*.12),cols[0],{p:[x,y,z]});
    const count=Math.round(r*r*75*n),light=new THREE.Color(0xfff6a0);
    for(let i=0;i<count;i++){
      const u=rnd(-1,1),a=rnd(0,TAU),s=Math.sqrt(1-u*u),p=V(s*Math.cos(a),u,s*Math.sin(a));
      const c=new THREE.Color(pick(cols)).lerp(light,Math.max(0,u)*.22).multiplyScalar(1+Math.min(0,u)*.25);
      b.add(new THREE.IcosahedronGeometry(rnd(.1,.19)*Math.min(1.2,.5+r*.5),0),c,{p:[x+p.x*r*.93,y+p.y*r*.93,z+p.z*r*.93],s:[1,.75,1],r:[rnd(0,3),rnd(0,3),0]});
    }
  }
  function tree(x,z,s=1,o={}){
    const b=X.bag,cols=o.cols??GREENS,tr=o.trunk??0x8a5530;
    b.at(x,0,z,rnd(0,TAU),s,()=>{
      const bend=rnd(-.25,.25);
      b.beam([0,0,0],[bend*.5,1,0],.34,.25,tr,8);b.beam([bend*.5,1,0],[bend,2,0],.25,.18,tr,8);
      for(let i=0;i<5;i++){const a=i/5*TAU;b.beam([Math.cos(a)*.18,.35,Math.sin(a)*.18],[Math.cos(a)*.6,0,Math.sin(a)*.6],.13,.04,tr,5)}
      b.beam([bend*.6,1.3,0],[-.9,2.3,.2],.14,.08,tr,6);b.beam([bend*.7,1.5,0],[1,2.5,-.2],.13,.07,tr,6);
      const C=[[bend,3.3,0,1.25],[-1,2.7,.25,.85],[1.05,2.85,-.15,.85],[.2,2.65,.85,.75],[-.25,2.8,-.85,.8],[bend+.2,4.1,0,.75]];
      C.forEach(([a,c,d,r])=>blob(a,c,d,r,cols));
      if(o.fruit)for(let i=0;i<30;i++){const[a,c,d,r]=pick(C),u=rnd(-.6,.7),q=rnd(0,TAU),k=Math.sqrt(1-u*u)*(r+.08);
        const px=a+k*Math.cos(q),py=c+u*(r+.08),pz=d+k*Math.sin(q);
        b.ball(px,py,pz,.13,o.fruit,{d:1,m:'gloss'});b.beam([px,py+.1,pz],[px+.03,py+.2,pz],.015,.012,0x5a3a20,3)}
    });
  }
  function pine(x,z,s=1,col=0x2f8a4a,snow=false){
    const b=X.bag;
    b.at(x,0,z,rnd(0,TAU),s,()=>{
      b.cyl(0,.4,0,.15,.22,.8,0x7a4a2a,7);
      for(let i=0;i<5;i++){
        const r=1.15-i*.18,y=1+i*.52;
        b.add(rough(new THREE.ConeGeometry(r,1,11,2),.13),new THREE.Color(col).multiplyScalar(1+i*.08),{p:[0,y,0],r:[0,i*.7,0],flat:true});
        if(snow){b.add(rough(new THREE.ConeGeometry(r*.64,.58,11),.09),0xf6fbff,{p:[0,y+.27,0],r:[0,i,0],flat:true});
          for(let k=0;k<7;k++){const a=k/7*TAU+i;b.ball(Math.cos(a)*r*.82,y-.38,Math.sin(a)*r*.82,.1,0xffffff,{d:1,s:[1,.6,1]})}}
      }
    });
  }
  function palm(x,z,s=1,lean=rnd(-.5,.5)){
    const b=X.bag;
    b.at(x,0,z,rnd(0,TAU),s,()=>{
      let p=[0,0,0];const H=3.8;
      for(let i=1;i<=11;i++){const t=i/11,q=[lean*t*t*2.6,H*t,0];b.beam(p,q,.25-t*.08,.29-t*.09,i%2?0xa8743f:0x946232,8);p=q}
      for(let f=0;f<9;f++){
        const a=f/9*TAU+rnd(-.2,.2),len=rnd(1.9,2.5),up=rnd(.5,1.1);let prev=p;
        for(let k=1;k<=12;k++){
          const t=k/12,q=[p[0]+Math.cos(a)*len*t,p[1]+up*t*1.6-t*t*(up+1.2),p[2]+Math.sin(a)*len*t];
          b.beam(prev,q,.04,.03,0x5c9b2e,4);
          const w=Math.sin(t*PI*.9+.2)*.62;
          for(const sd of[-1,1])b.beam(q,[q[0]-Math.sin(a)*sd*w+Math.cos(a)*.22,q[1]-.2*w,q[2]+Math.cos(a)*sd*w+Math.sin(a)*.22],.075,.005,f%2?0x3fae3a:0x5cc43e,3);
          prev=q;
        }
      }
      for(let i=0;i<4;i++){const a=i*1.7;b.ball(p[0]+Math.cos(a)*.24,p[1]-.22,p[2]+Math.sin(a)*.24,.2,0x7a4d24)}
    });
  }
  function bush(x,z,r=.45,cols=GREENS,fl){
    blob(x,r*.55,z,r,cols,1.3);blob(x+r*.75,r*.35,z+.1,r*.62,cols,1.3);blob(x-r*.7,r*.3,z-.05,r*.55,cols,1.3);
    if(fl)for(let i=0;i<10;i++){const a=rnd(0,TAU),u=rnd(.2,1),k=Math.sqrt(1-u*u)*r*1.03;X.bag.ball(x+k*Math.cos(a),r*.55+u*r*1.03,z+k*Math.sin(a),.075,pick(fl),{d:1})}
  }
  function flower(x,z,c,s=1){
    const b=X.bag,h=rnd(.18,.36)*s;
    b.beam([x,0,z],[x,h,z],.018,.015,0x3f8f2c,3);
    for(let k=0;k<5;k++){const a=k/5*TAU;b.ball(x+Math.cos(a)*.075*s,h,z+Math.sin(a)*.075*s,.065*s,c,{d:0,s:[1,.5,1]})}
    b.ball(x,h+.03,z,.045*s,0xffdf3a,{d:0});
  }
  function grass(cols,n=1700,fl,nf=110){
    const b=X.bag,geo=new THREE.ConeGeometry(.045,1,3);
    scatter(n,.05,(x,z)=>{for(let i=0;i<4;i++){const h=rnd(.12,.34);b.add(geo.clone(),pick(cols),{p:[x+rnd(-.14,.14),h/2,z+rnd(-.14,.14)],s:[1,h,1],r:[rnd(-.35,.35),rnd(0,3),rnd(-.35,.35)],flat:true})}},false);
    for(let a=0;a<TAU;a+=.035){const r=X.edge(a)+rnd(-.2,.12),h=rnd(.14,.3);b.add(geo.clone(),pick(cols),{p:[Math.cos(a)*r,h/2-.04,Math.sin(a)*r],s:[1.3,h,1.3],r:[Math.sin(a)*.6,0,-Math.cos(a)*.6],flat:true})}
    if(fl)scatter(nf,.08,(x,z)=>{const c=pick(fl);flower(x,z,c);if(RNG()<.6)flower(x+.2,z+.1,c,.8)},false);
  }
  function mushroom(x,z,s=1,cap=0xe63b2e,dot=0xffffff,lit=false){
    const b=X.bag;
    b.at(x,0,z,rnd(0,TAU),s,()=>{
      b.cyl(0,.25,0,.11,.17,.5,0xf5ead2,9);
      b.add(new THREE.SphereGeometry(.4,16,8,0,TAU,0,PI/2),cap,{p:[0,.45,0],s:[1,.85,1],m:lit?'glow':'std'});
      b.cyl(0,.45,0,.39,.39,.03,lit?0xbffcff:0xf0dcc0,16,{m:lit?'glow':'std'});
      for(let i=0;i<9;i++){const a=i*2.4,p=.25+(i%3)*.38;b.ball(Math.sin(p)*Math.cos(a)*.4,.45+Math.cos(p)*.34,Math.sin(p)*Math.sin(a)*.4,.055,dot,{d:1,s:[1,.6,1],m:lit?'glow':'std'})}
      if(lit)glow(0,.7,0,1.9,cap,.15);
    });
  }
  function lantern(x,z,h=1.5){
    const b=X.bag;
    b.cyl(x,.08,z,.18,.22,.16,0x6b4a35,8);b.cyl(x,h/2,z,.06,.08,h,0x7a4a2a,7);
    b.box(x,h+.02,z,.4,.07,.4,0x5b3a28);b.box(x,h+.24,z,.27,.36,.27,0xffd66b,{m:'glow'});
    for(const i of[-1,1])for(const j of[-1,1])b.box(x+i*.14,h+.24,z+j*.14,.045,.4,.045,0x5b3a28);
    b.cone(x,h+.6,z,.34,.32,0xd9542b,4,{r:[0,PI/4,0]});b.ball(x,h+.8,z,.06,0xffcf4d);
    glow(x,h+.24,z,2,0xffb347,.2);lamp(x,h+.3,z);
  }
  function fence(a1,a2,col=0xa86b3c,inset=.55){
    const b=X.bag;let prev=null;
    for(let a=a1;a<=a2+.001;a+=(a2-a1)/Math.max(2,Math.round((a2-a1)*9/1))){
      const r=X.edge(a)-inset,p=[Math.cos(a)*r,0,Math.sin(a)*r];
      b.rbox(p[0],.42,p[2],.2,.86,.2,col,{r:[0,-a,0]});b.ball(p[0],.92,p[2],.12,col,{d:1});
      if(prev)for(const y of[.32,.64])b.beam([prev[0],y,prev[2]],[p[0],y,p[2]],.06,.06,col,6);
      prev=p;block(p[0],p[2],.3);
    }
  }
  function path(from,to,cols,wig=.8,w=1){
    const b=X.bag,len=Math.hypot(to[0]-from[0],to[1]-from[1]),n=Math.ceil(len/.42);
    for(let i=0;i<=n;i++){
      const t=i/n,x=from[0]+(to[0]-from[0])*t+Math.sin(t*PI*2.2)*wig,z=from[1]+(to[1]-from[1])*t;
      block(x,z,.55*w);if(!inside(x,z,.2))continue;
      for(let k=-1;k<=1;k+=2)b.cyl(x+k*.27*w+rnd(-.08,.08),.045,z+rnd(-.1,.1),rnd(.22,.33)*w,rnd(.28,.37)*w,.09,pick(cols),7,{r:[0,rnd(0,3),0],s:[1,1,.8]});
    }
  }
  function barrel(x,z){const b=X.bag;b.cyl(x,.4,z,.3,.3,.8,0x9a5c2e,12);b.cyl(x,.4,z,.37,.37,.45,0xa9683a,12);for(const y of[.16,.64])b.torus(x,y,z,.33,.035,0x55575f,{r:[PI/2,0,0]})}
  function sign(x,z){const b=X.bag;b.cyl(x,.65,z,.07,.09,1.3,0x8a5530,7);[[1.15,.2],[.78,-.22]].forEach(([y,d])=>{b.rbox(x+d,y,z+.08,.95,.28,.09,0xd59447);b.cone(x+d+Math.sign(d)*.56,y,z+.08,.19,.24,0xd59447,3,{r:[0,0,-Math.sign(d)*PI/2],s:[1,1,.35]});for(let i=0;i<4;i++)b.box(x+d-.28+i*.19,y,z+.13,.11,.05,.02,0x6b3f1d)})}

  /* ---- chi tiết nhà ---- */
  function windowAt(x,y,z,w=.65,h=.75,o={}){
    const b=X.bag,fr=o.frame??0x7b4324;
    b.box(x,y,z,w+.16,h+.16,.1,fr);b.box(x,y,z+.04,w,h,.06,o.pane??0xffdd73,{m:'glow'});
    b.box(x,y,z+.08,.06,h,.03,fr);b.box(x,y,z+.08,w,.06,.03,fr);
    if(o.shut)for(const s of[-1,1]){b.rbox(x+s*(w/2+.23),y,z+.04,.26,h+.12,.08,o.shut);for(let i=0;i<4;i++)b.box(x+s*(w/2+.23),y-h*.33+i*h*.22,z+.09,.2,.035,.02,0x1d6fa0)}
    if(o.box){b.rbox(x,y-h/2-.19,z+.14,w+.3,.2,.24,0xa0602f);for(let i=0;i<8;i++){const u=x-w/2-.08+i*(w+.16)/7;b.ball(u,y-h/2-.07,z+.16+rnd(-.05,.08),.09,0x45a336,{d:0});b.ball(u+rnd(-.04,.04),y-h/2,z+.19+rnd(-.05,.05),.06,pick(o.fl??[0xff5a6e,0xffd23e,0xffffff,0xff8ad0]),{d:1})}}
    glow(x,y,z+.3,1.5,0xffa63d,0);
  }
  function door(x,z,w=.85,h=1.25,col=0x8c4a25){
    const b=X.bag;
    b.box(x,h/2,z,w+.24,h,.1,0x5e3018);b.cyl(x,h,z,w/2+.12,w/2+.12,.1,0x5e3018,24,{r:[PI/2,0,0]});
    b.box(x,h/2,z+.04,w,h,.1,col);b.cyl(x,h,z+.04,w/2,w/2,.1,col,24,{r:[PI/2,0,0]});
    for(let i=1;i<5;i++)b.box(x-w/2+i*w/5,h/2+.05,z+.1,.025,h+.2,.02,0x5e3018);
    for(const y of[.3,h-.15])b.box(x-w*.18,y,z+.11,w*.6,.08,.03,0x3d3a3a);
    b.ball(x+w*.28,h*.55,z+.15,.065,0xffcf4d,{d:1,m:'gloss'});
    b.rbox(x,.07,z+.35,w+.6,.14,.6,0xcfc8bb);b.rbox(x,.02,z+.72,w+.9,.1,.4,0xb9b2a6);
  }
  function gable(x,y,z,w,rh,d,wall,roofCols,trim=0x7b4324,snow=false){
    const b=X.bag,sh=new THREE.Shape();sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(0,rh);sh.closePath();
    b.add(new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),wall,{p:[x,y,z-d/2]});
    const ov=.42,half=w/2+ov,drop=rh*ov/(w/2),top=y+rh+.08,len=Math.hypot(half,rh+drop),th=Math.atan2(rh+drop,half);
    const rows=Math.round(len/.3),cols=Math.round((d+.6)/.34),cw=(d+.6)/cols;
    for(const s of[-1,1]){
      b.box(x+s*half/2,top-(rh+drop)/2,z,len,.1,d+.55,roofCols[0],{r:[0,0,-s*th]});
      for(let r=0;r<rows;r++){
        const t=(r+.5)/rows,px=x+s*half*t,py=top-(rh+drop)*t+.1;
        for(let c=0;c<cols;c++)b.rbox(px,py,z-(d+.6)/2+cw*(c+.5)+(r%2?.04:-.04),len/rows*1.28,.09,cw*.94,snow&&r<rows*.7?0xf4f9ff:pick(roofCols),{r:[0,0,-s*(th-.09)],rad:.4});
      }
      for(const zz of[-1,1])b.beam([x,top+.12,z+zz*(d/2+.32)],[x+s*half,top-rh-drop+.12,z+zz*(d/2+.32)],.11,.11,snow?0xffffff:trim,6);
    }
    b.cyl(x,top+.17,z,.15,.15,d+.75,snow?0xffffff:trim,8,{r:[PI/2,0,0]});
    for(const zz of[-1,1])b.ball(x,top+.17,z+zz*(d/2+.4),.2,snow?0xffffff:trim,{d:1});
  }
  function smoke(x,y,z,color=0xffffff){
    const w=X.bag.world(x,y,z),mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.18,transparent:true,opacity:.92,roughness:1});
    for(let i=0;i<7;i++){
      const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.34,2),mat);X.root.add(m);
      X.anim.push(t=>{const k=(t*.13+i/7)%1;m.position.set(w.x-k*1.6+Math.sin(k*9+i)*.18,w.y+k*2.6,w.z);m.scale.setScalar(Math.sin(k*PI)*(.5+k*.7))});
    }
  }
  function flag(x,y,z,col){
    const b=X.bag;b.cyl(x,y+.45,z,.035,.035,.9,0x6b4a35,6);b.ball(x,y+.95,z,.09,0xffcf4d,{d:1});
    const g=new THREE.PlaneGeometry(.95,.45,12,2),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const u=p.getX(i)/.95+.5;p.setY(i,p.getY(i)*(1-u*.8))}
    const base0=p.array.slice(),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:col,side:THREE.DoubleSide}));
    m.position.copy(X.bag.world(x+.5,y+.68,z));X.root.add(m);
    X.anim.push(t=>{for(let i=0;i<p.count;i++){const u=base0[i*3]/.95+.5;p.setZ(i,Math.sin(u*7-t*5)*.13*u)}p.needsUpdate=true;g.computeVertexNormals()});
  }
  function turret(x,z,r,h,wall,roofCols,flagCol){
    const b=X.bag;
    b.cyl(x,.2,z,r+.18,r+.26,.4,0xbdb6aa,20);b.cyl(x,h/2,z,r,r*1.06,h,wall,24);
    for(let i=0;i<34;i++){const a=rnd(-.4,PI+.4),y=rnd(.5,h-.3);b.rbox(x+Math.cos(a)*r*1.02,y,z+Math.sin(a)*r*1.02,.3,.14,.1,pick([0xd9cfba,0xcabfa8]),{r:[0,-a+PI/2,0]})}
    b.torus(x,h,z,r+.03,.11,0x8a5530,{r:[PI/2,0,0]});
    let y=h+.05,rr=r+.55;
    for(let i=0;i<6;i++){b.cyl(x,y+.21,z,rr*.73,rr,.42,roofCols[i%roofCols.length],20);b.torus(x,y+.02,z,rr-.03,.055,roofCols[(i+1)%roofCols.length],{r:[PI/2,0,0]});y+=.38;rr*=.78}
    b.cone(x,y+.2,z,rr,.5,roofCols[0],16);
    if(flagCol)flag(x,y+.35,z,flagCol);
    [.42,.74].forEach(k=>b.at(x,0,z,.3,1,()=>windowAt(0,h*k,r+.02,.34,.5,{box:k>.5})));
  }

  /* Hạt bay tự nhiên (tuyết, cánh hoa, lá, đom đóm):
     - phân bố tròn, mật độ đặc ở tâm và mờ dần về vành → không có viền hộp thả tuyết;
     - mỗi hạt có độ cao vào/ra, độ sâu (cỡ + tốc độ), gió và đung đưa riêng → không có mặt phẳng cắt ngang;
     - co nhỏ dần lúc sinh ra / biến mất và dùng vân mềm thay vì khối đặc. */
  function particles(n,colors,o){
    const geo=new THREE.PlaneGeometry(o.size*2,o.size*2);
    const mat=new THREE.MeshBasicMaterial({map:o.flat?petalTex:flakeTex,color:0xffffff,side:THREE.DoubleSide,transparent:true,depthWrite:false,opacity:o.opacity??.92});
    const im=new THREE.InstancedMesh(geo,mat,n),d=[],ob=new THREE.Object3D();
    const s=o.spread??9;
    for(let i=0;i<n;i++){
      d.push({a:rnd(0,TAU),r:s*Math.pow(rnd(),.62),y0:rnd(0,1),sp:rnd(.65,1.45),depth:rnd(.65,1.45),ph:rnd(0,TAU),sway:rnd(.2,.75),top:rnd(8,11),bot:rnd(-5,-3)});
      im.setColorAt(i,new THREE.Color(pick(colors)));
    }
    X.anim.push(t=>{
      const wind=Math.sin(t*.23)*.5+Math.sin(t*.09+1.4)*.25;
      d.forEach((p,i)=>{
        const fadeR=1-Math.max(0,(p.r/s-.72)/.28);
        let x,y,z,sc,rx,ry,rz;
        if(o.rise){
          const ph=(p.y0+t*.06*(o.speed??1)*p.sp)%1;
          y=.3+p.depth*3+Math.sin(t*p.sp+p.ph)*.55+ph*2.2;
          x=Math.cos(p.a)*p.r*.75+Math.sin(t*.5*p.sp+p.ph)*.7+wind*.5;
          z=Math.sin(p.a)*p.r*.75+Math.cos(t*.4*p.sp+p.ph)*.7;
          sc=p.depth*fadeR*Math.min(1,ph/.08,(1-ph)/.08)*(.6+.4*Math.sin(t*2*p.sp+p.ph));
          rx=t*.6+p.ph;ry=t*.8+p.ph;rz=p.ph;
        }else{
          const ph=(p.y0+t*.085*(o.speed??1)*p.sp)%1;
          y=p.top+(p.bot-p.top)*ph;
          x=Math.cos(p.a)*p.r+Math.sin(t*(.55+p.sp*.3)+p.ph)*p.sway+wind*p.depth;
          z=Math.sin(p.a)*p.r+Math.cos(t*(.45+p.sp*.25)+p.ph)*p.sway*.7;
          sc=p.depth*fadeR*Math.min(1,ph/.08,(1-ph)/.08)*(o.flat?.85:1);
          rx=t*p.sp*.9+p.ph;ry=t*.7+p.ph;rz=p.ph+(o.flat?Math.sin(t*1.3+p.ph)*.6:0);
        }
        ob.position.set(x,y,z);ob.rotation.set(rx,ry,rz);
        ob.scale.set(Math.max(.001,sc),Math.max(.001,sc*(o.flat?1.25:1)),1);
        ob.updateMatrix();im.setMatrixAt(i,ob.matrix);
      });
      im.instanceMatrix.needsUpdate=true;
    });
    im.frustumCulled=false;X.root.add(im);
  }

  /* ================= 9 CHỦ ĐỀ ================= */
  /* luôn trỏ tới lưới đang dựng (đảo chính hoặc đảo vệ tinh) */
  const NOW=new Proxy({},{get:(_,k)=>{const v=X.bag[k];return typeof v==='function'?v.bind(X.bag):v}});
  const ROCK=[0xc4a58c,0xab8c7e,0xd9bc9c,0x977c78,0xe0c2a0];
  const VINE=[0x4f9e2f,0x6cbb38,0x3d8a2c];
  const THEMES=[
  {id:'quan-an',name:'Quán ăn cổ tích',dot:'#ff8a3d',sky:['#2c3040','#171820'],
   grass:[0x5bb536,0x6cc33a,0x7bcc3e,0x63bb37],lip:0x62ba34,dirt:0x8b5a3c,rocks:ROCK,vine:VINE,crystal:0x55e6ff,
   build(){
    const b=NOW;
    pondFall(2.72);
    /* nhà */
    b.at(-.2,0,-2.3,0,1.18,()=>{
      b.rbox(0,.22,0,4,.44,2.9,0xc3bbae,{rad:.3});
      for(let i=0;i<18;i++)b.rbox(-1.85+i*.22,rnd(.12,.34),1.46,.2,.14,.08,pick([0xa9a195,0xd8d0c2]));
      b.box(0,1.45,0,3.5,2.3,2.5,0xfbeac6);
      for(const x of[-1.72,1.72])for(const z of[-1.23,1.23])b.box(x,1.45,z,.16,2.3,.16,0x7b4324);
      for(const y of[.5,1.85,2.57])b.box(0,y,0,3.6,.13,2.6,0x7b4324);
      gable(0,2.6,0,3.5,1.85,2.5,0xfbeac6,[0xe8632a,0xf07a32,0xd9531f,0xf28b3c]);
      door(0,1.29);
      windowAt(-1.15,1.2,1.28,.52,.66,{shut:0x2f97cf,box:1});windowAt(1.15,1.2,1.28,.52,.66,{shut:0x2f97cf,box:1});
      for(let i=0;i<9;i++){const x=-1.2+i*.3,c=i%2?0xffffff:0xe8362f;b.box(x,2.17,1.55,.3,.07,.72,c,{r:[.55,0,0]});b.cyl(x,1.97,1.85,.15,.15,.06,c,14,{r:[PI/2,0,0]})}
      /* biển hiệu nĩa & thìa */
      b.cyl(0,3.28,1.34,.56,.56,.1,0xc4551f,28,{r:[PI/2,0,0]});b.cyl(0,3.28,1.4,.45,.45,.06,0xfff0c9,28,{r:[PI/2,0,0]});
      b.box(-.14,3.17,1.46,.07,.34,.04,0x7b4324);b.box(-.14,3.36,1.46,.19,.07,.04,0x7b4324);for(const d of[-.07,0,.07])b.box(-.14+d,3.47,1.46,.035,.19,.04,0x7b4324);
      b.box(.14,3.17,1.46,.07,.34,.04,0x7b4324);b.ball(.14,3.43,1.46,.11,0x7b4324,{s:[1,1.35,.35]});
      /* ống khói + mũ đầu bếp */
      b.box(-1,3.95,-.4,.5,1.3,.5,0xc96a4a);for(let i=0;i<6;i++)b.box(-1,3.45+i*.2,-.4,.54,.03,.54,0xf0d2b4);b.rbox(-1,4.65,-.4,.66,.16,.66,0x8a4a34);
      smoke(-1,4.9,-.4);
      b.cyl(0,4.75,.5,.5,.46,.3,0xe23c2e,20);b.cyl(0,5.08,.5,.52,.47,.45,0xffffff,20);
      for(let i=0;i<7;i++){const a=i/7*TAU;b.ball(Math.cos(a)*.38,5.42,.5+Math.sin(a)*.38,.4,0xfdfdff)}b.ball(0,5.62,.5,.45,0xffffff);
    });
    turret(2.7,-3,.9,4.5,0xf3e8cf,[0xe96a2c,0xf5833a],0x2f7fe0);
    block(-.2,-2.3,2.5);block(2.7,-3,1.3);
    path([0,-.4],[.2,9.6],[0xe9d7ae,0xdcc697,0xf1e3c0],.7);
    lantern(-1.35,1.6);lantern(1.6,.4);barrel(-2.6,-.9);barrel(-3,-.4);block(-2.8,-.7,.7);sign(-1.2,4.8);block(-1.2,4.8,.6);
    /* vườn rau */
    for(let r=0;r<4;r++){
      const z=1.3+r*.72;
      b.rbox(4.4,.07,z,3.2,.16,.48,0x7a4a2e);
      for(let i=0;i<8;i++){const x=3+i*.4;
        if(r===0){bushSmall(x,z,0x3f9a32);b.ball(x+.08,.34,z+.12,.09,0xe8342c,{d:1,m:'gloss'})}
        else if(r===1){b.cone(x,.2,z,.1,.22,0xff8a1f,7,{r:[PI,0,0]});for(let k=0;k<3;k++)b.cone(x+(k-1)*.06,.44,z,.035,.32,0x4caf35,4,{r:[0,0,(1-k)*.4]})}
        else if(r===2){b.ball(x,.27,z,.17,0x9fd655,{s:[1,.85,1]});for(let k=0;k<4;k++){const a=k*PI/2+i;b.ball(x+Math.cos(a)*.13,.2,z+Math.sin(a)*.13,.11,0x6db53c,{d:1,s:[1,.6,1]})}}
        else if(i%2==0){b.ball(x,.32,z,.24,0xf6871f,{s:[1,.75,1]});b.cyl(x,.54,z,.035,.05,.14,0x4f7a28,5)}
      }
      for(let i=0;i<7;i++)block(2.9+i*.5,z,.4);
    }
    function bushSmall(x,z,c){for(let k=0;k<3;k++)b.ball(x+rnd(-.08,.08),.22+k*.06,z+rnd(-.08,.08),.14,c,{d:0,flat:true})}
    fence(.22,1.22);fence(1.9,2.3);
    tree(-4.6,-2.4,1.55,{fruit:0xe83a2e});block(-4.6,-2.4,1.3);
    tree(-6.6,.2,.9,{cols:[0x63bd35,0x7fd043,0x4ea330]});block(-6.6,.2,.9);
    tree(6,-.6,1.15,{fruit:0xffa01f});block(6,-.6,1.1);
    tree(-2.5,-5.6,1.15,{cols:[0xf58cc0,0xffa9d0,0xe874ac]});block(-2.5,-5.6,1.2);
    [[5,-4.6,1.3],[6.5,-3,.95],[1,-6.8,1.1],[-6,-4.6,1]].forEach(([x,z,s])=>{pine(x,z,s);block(x,z,s*.8)});
    scatter(9,.6,(x,z)=>bush(x,z,rnd(.3,.5),GREENS,[0xffffff,0xff8ac0,0xffe04a]));
    scatter(7,.3,(x,z)=>{mushroom(x,z,rnd(.6,1));mushroom(x+.35,z+.15,rnd(.35,.55))});
    grass([0x6fc63a,0x86d445,0x55ad30],1500,[0xffffff,0xffd83a,0xff7aa8,0xb58cff,0xff6a4a],130);
    particles(30,[0xfff3a0,0xffffff],{size:.15,rise:true});
    satellites(this,i=>{i%2?bush(0,0,.5):(pine(-.25,0,.55),bush(.4,.2,.3))});clouds();
   }},

  {id:'anh-dao',name:'Đền hoa anh đào',dot:'#ff9ccb',sky:['#5a4a78','#c9809c'],
   grass:[0x8cc152,0x9ccd5a,0x7fb648],lip:0x86bd4c,dirt:0x8a5846,rocks:[0x9a8590,0x857080,0xb39ca4,0x6f5d70],vine:VINE,crystal:0xff9ce0,
   build(){
    const b=NOW;
    const P=pondFall(2.55,{r:2.5,c1:0x2a9fc4,stones:[0x8f8c94,0xaaa6ad,0x77737d]});
    /* cá koi */
    for(let i=0;i<6;i++){
      const g=moving(k=>{const c=pick([0xff6a2a,0xffffff,0xffb02a]);X.bag.ball(0,0,0,.14,c,{s:[1.9,.45,.8]});X.bag.ball(.08,.04,0,.07,0xe8392c,{s:[1.5,.5,1]});X.bag.cone(-.33,0,0,.12,.22,c,4,{r:[0,0,-PI/2],s:[1,1,.25]})});
      const r=rnd(.4,1.7),sp=rnd(.4,.8)*(i%2?1:-1),ph=rnd(0,TAU);
      X.anim.push(t=>{const a=ph+t*sp;g.position.set(P.cx+Math.cos(a)*r,.11,P.cz+Math.sin(a)*r);g.rotation.y=-a-Math.sign(sp)*PI/2});
    }
    /* cầu đỏ */
    b.at(P.cx,0,P.cz,.75,1,()=>{
      let prev=null;
      for(let i=0;i<=16;i++){const t=i/16,x=-2.9+t*5.8,y=.15+Math.sin(t*PI)*.95;
        b.box(x,y,0,.34,.1,1.05,0xc8452f,{r:[0,0,Math.cos(t*PI)*.45]});
        for(const z of[-.52,.52]){if(i%2==0){b.box(x,y+.32,z,.09,.62,.09,0xd93a28);b.ball(x,y+.67,z,.07,0x2e2a33,{d:1})}
          if(prev)b.beam([prev[0],prev[1]+.55,z],[x,y+.55,z],.05,.05,0xe0432c,5)}
        prev=[x,y]}
    });
    /* chùa 3 tầng */
    b.at(1.4,0,-2.8,-.15,1,()=>{
      b.rbox(0,.25,0,4.2,.5,3.6,0xb6aeb4);b.rbox(0,.1,2,1.5,.22,.6,0xc9c2c8);
      let y=.5;
      for(let f=0;f<3;f++){
        const s=1-f*.2,w=2.8*s,h=1.25*s+.15;
        b.box(0,y+h/2,0,w,h,w*.85,0xfaf0dc);
        for(const x of[-w/2,-w/6,w/6,w/2])for(const z of[-w*.425,w*.425])b.cyl(x,y+h/2,z,.07,.07,h,0xc0392b,8);
        b.box(0,y+h-.08,0,w+.1,.16,w*.85+.1,0xb3352a);
        if(f===0){door(0,w*.425+.02,.7,.7,0x7a2a22);for(const x of[-w*.33,w*.33])windowAt(x,y+.65,w*.425+.02,.36,.46)}
        else windowAt(0,y+h*.45,w*.425+.02,.5*s,.4*s);
        y+=h;
        /* mái cong */
        const R=w*.98,sq=(a,r,yy,curl)=>{const c=Math.cos(a),s2=Math.sin(a),m=1/Math.max(Math.abs(c),Math.abs(s2)),k=Math.pow(Math.abs(Math.sin(2*a)),6);return[c*m*r*(1+k*curl*.12),yy+k*curl*.45,s2*m*r*(.92+0*k)*(1+k*curl*.12)]};
        b.add(strip([a=>sq(a,.05,y+.85*s,0),a=>sq(a,R*.42,y+.55*s,0),a=>sq(a,R*.72,y+.22,.4),a=>sq(a,R,y+.06,1),a=>sq(a,R*.96,y-.08,1),a=>sq(a,R*.6,y,0)],96),(x,yy,z)=>new THREE.Color(Math.sin((x-z)*16)>0?0x3d4a6b:0x4a5a80),{flat:true});
        for(let k=0;k<4;k++){const a=PI/4+k*PI/2,p=sq(a,R,y+.1,1);b.ball(p[0],p[1],p[2],.11,0xf2c14e,{d:1,m:'gloss'});b.cyl(p[0],p[1]-.28,p[2],.1,.1,.24,0xff5a3c,8,{m:'glow'});glow(p[0],p[1]-.28,p[2],1,0xff6a3a,.1)}
        y+=.35*s;
      }
      b.cyl(0,y+.95,0,.05,.09,1.2,0xf2c14e,8,{m:'gloss'});for(let i=0;i<4;i++)b.torus(0,y+.8+i*.2,0,.2-i*.03,.04,0xf2c14e,{r:[PI/2,0,0],m:'gloss'});b.ball(0,y+1.65,0,.12,0xf2c14e,{m:'gloss'});
      lamp(0,1.2,2.4,0xff8a4a);
    });
    block(1.4,-2.8,2.7);
    /* cổng torii */
    b.at(1.3,0,5.5,0,1,()=>{for(const x of[-1.2,1.2]){b.cyl(x,1.35,0,.15,.2,2.7,0xd93a28,12);b.cyl(x,.15,0,.27,.3,.3,0x2e2a33,12)}
      b.box(0,2.3,0,2.9,.18,.2,0xd93a28);b.box(0,2.72,0,3.3,.2,.3,0xd93a28);b.box(0,2.9,0,3.6,.16,.4,0x2e2a33);
      for(const x of[-1.75,1.75])b.box(x,2.98,0,.45,.15,.4,0x2e2a33,{r:[0,0,x>0?.3:-.3]});b.box(0,2.5,0,.4,.42,.14,0x2e2a33);b.box(0,2.5,.08,.24,.28,.04,0xf2c14e)});
    block(.1,5.5,.4);block(2.5,5.5,.4);
    path([1.4,-.4],[1.3,9.6],[0xc9c3c9,0xb5afb8,0xddd7db],.15);
    /* đèn đá */
    [[-.2,1.3],[3,1.3],[-.1,3.7],[2.9,3.7]].forEach(([x,z])=>{const c=0xbdb8bf;b.cyl(x,.1,z,.24,.3,.2,c,6);b.cyl(x,.5,z,.1,.13,.65,c,6);b.cyl(x,.87,z,.28,.18,.14,c,6);b.box(x,1.08,z,.28,.28,.28,0xffcf70,{m:'glow'});for(const i of[-1,1])for(const j of[-1,1])b.box(x+i*.15,1.08,z+j*.15,.06,.3,.06,c);b.cone(x,1.38,z,.38,.3,c,6);b.ball(x,1.58,z,.08,c);glow(x,1.08,z,1.3,0xffb860,.1);block(x,z,.45)});
    const SAK=[0xffaad2,0xff8fc4,0xffc4df,0xf77ab5];
    [[-4.4,-2.6,1.45],[5.8,-.5,1.2],[-2,-5.8,1.1],[5.6,3.9,.85],[-6.7,-.4,.75],[5,-4.8,.9]].forEach(([x,z,s])=>{tree(x,z,s,{cols:SAK,trunk:0x6a3f38});block(x,z,s*.8)});
    /* tre */
    for(let i=0;i<26;i++){const x=rnd(-1.8,.2),z=rnd(-7.7,-6),h=rnd(2.2,4.2);for(let k=0;k<6;k++){b.cyl(x,h/6*(k+.5),z,.07,.075,h/6-.04,0x7db83f,7);if(k>2)for(let j=0;j<3;j++){const a=rnd(0,TAU);b.cone(x+Math.cos(a)*.28,h/6*(k+1),z+Math.sin(a)*.28,.08,.5,0x5fa534,3,{r:[Math.sin(a)*1.3,0,-Math.cos(a)*1.3],s:[1,1,.3]})}}}
    block(-.8,-6.8,1.4);
    fence(.2,1.25,0xc0392b);
    scatter(8,.55,(x,z)=>bush(x,z,rnd(.28,.45),[0x5fa84a,0x74bb52,0x4c9440],SAK));
    scatter(5,.4,(x,z)=>{b.rock(x,.15,z,rnd(.3,.55),0x8f8993,{s:[1,.7,1]});b.ball(x,.4,z,.18,0x6fa544,{d:1,s:[1.4,.4,1.4]})});
    grass([0x93c956,0xa9d661,0x74b043],1500,[0xffffff,0xffc2de,0xff8fc0],100);
    for(let i=0;i<420;i++){const a=rnd(0,TAU),d=Math.sqrt(rnd())*8.6;b.add(new THREE.CircleGeometry(.065,5),pick(SAK),{p:[Math.cos(a)*d,.1,Math.sin(a)*d],r:[-PI/2+rnd(-.2,.2),0,rnd(0,3)]})}
    particles(260,SAK,{size:.32,speed:.7,flat:true});
    satellites(this,i=>{i%2?tree(0,0,.4,{cols:SAK}):bush(0,0,.45,[0x5fa84a,0x74bb52],SAK)});clouds(0xffe1ee);
   }},

  {id:'mua-dong',name:'Làng tuyết Giáng Sinh',dot:'#bfe8ff',sky:['#0f1a3d','#35578c'],night:true,
   grass:[0xeef6ff,0xf8fcff,0xe2eefc],lip:0xf4f9ff,dirt:0x7a5a52,rocks:[0x8290a8,0x6c7890,0x9aa8bf,0x59647c],crystal:0x9fdcff,
   build(){
    const b=NOW;
    /* hồ băng */
    b.cyl(-4.4,.05,2.8,2.3,2.4,.08,0x9edcf5,28,{m:'gloss'});block(-4.4,2.8,2.5);
    for(let i=0;i<9;i++)b.box(-4.4+rnd(-1.4,1.4),.095,2.8+rnd(-1.4,1.4),rnd(.3,1),.01,.035,0xe8faff,{r:[0,rnd(0,3),0]});
    for(let a=0;a<TAU;a+=.25)b.rock(-4.4+Math.cos(a)*2.4,.1,2.8+Math.sin(a)*2.4,rnd(.18,.34),0xf3f9ff,{s:[1,.7,1]});
    /* nhà gỗ */
    const cabin=(x,z,ry,s)=>b.at(x,0,z,ry,s,()=>{
      b.box(0,1.1,0,2.7,2.2,2.1,0x8a5630);
      for(let i=0;i<9;i++){const y=.14+i*.25;for(const zz of[-1.08,1.08])b.cyl(0,y,zz,.14,.14,3,i%2?0x9b6236:0x8a5630,8,{r:[0,0,PI/2]});for(const xx of[-1.38,1.38])b.cyl(xx,y+.12,0,.14,.14,2.4,i%2?0x8a5630:0x9b6236,8,{r:[PI/2,0,0]})}
      gable(0,2.25,0,2.85,1.55,2.15,0x8a5630,[0xa8392f,0xbb4436],0x5e3018,true);
      door(0,1.24,.65,1.05,0x2f7a4a);for(const xx of[-.9,.9])windowAt(xx,1.2,1.24,.42,.55,{box:0});windowAt(0,2.9,1.12,.45,.4);
      b.torus(0,1.3,1.4,.2,.07,0x2f8a3e);b.ball(0,1.1,1.45,.08,0xe8342c,{d:1});
      b.box(.85,3.5,-.4,.42,1.1,.42,0x9a5a48);b.rbox(.85,4.1,-.4,.58,.18,.58,0xffffff);smoke(.85,4.3,-.4,0xdfe6f2);
      for(let i=0;i<16;i++){const x=-1.6+i*.213;b.cone(x,2.08-rnd(0,.08),1.38,.05,rnd(.18,.45),0xcdefff,5,{r:[PI,0,0],m:'gloss'});b.ball(x,2.3+Math.sin(i*1.2)*.05,1.42,.065,pick([0xff4040,0xffd23e,0x41e06a,0x4ab4ff]),{d:1,m:'glow'})}
      lamp(0,1,2);
    });
    cabin(-.6,-2.8,0,1.15);cabin(4.6,-1.8,-.55,.8);block(-.6,-2.8,2.5);block(4.6,-1.8,1.7);
    /* cây thông Noel */
    b.at(3.6,0,3,0,1,()=>{
      pine(0,0,1.45,0x1f7a48,false);
      for(let i=0;i<70;i++){const t=rnd(),y=1.1+t*3.7,r=(1-t)*1.45+.15,a=i*2.4;b.ball(Math.cos(a)*r,y,Math.sin(a)*r,i%3?.09:.13,pick([0xff3b3b,0xffd23e,0x4ab4ff,0xff7ad9,0xffffff]),{d:1,m:i%3?'glow':'gloss'})}
      b.add(new THREE.OctahedronGeometry(.34),0xffe35a,{p:[0,5.25,0],s:[1,1.2,.45],m:'glow'});b.add(new THREE.OctahedronGeometry(.34),0xffe35a,{p:[0,5.25,0],s:[1,1.2,.45],r:[0,0,PI/4],m:'glow'});
      glow(0,5.25,0,3.2,0xffd84a,.4);lamp(0,3,1,0xffd070);
      for(let i=0;i<8;i++){const a=i/8*TAU,x=Math.cos(a)*1.35,z=Math.sin(a)*1.35,s=rnd(.28,.5),c=pick([0xe8342c,0x2f7fe0,0x2fa85a,0x9b4fd0]);b.rbox(x,s/2,z,s,s,s,c,{r:[0,rnd(0,2),0]});b.box(x,s/2,z,s*1.04,s*1.04,s*.2,0xffd84a);b.box(x,s/2,z,s*.2,s*1.05,s*1.03,0xffd84a)}
    });
    block(3.6,3,2);
    /* người tuyết */
    const snowman=(x,z,s)=>b.at(x,0,z,rnd(-.3,.5),s,()=>{
      b.ball(0,.55,0,.62,0xffffff,{d:3});b.ball(0,1.35,0,.45,0xffffff,{d:3});b.ball(0,1.98,0,.33,0xffffff,{d:3});
      for(const e of[-.11,.11])b.ball(e,2.06,.3,.045,0x222228,{d:1});for(let i=-2;i<=2;i++)b.ball(i*.06,1.86+i*i*.012,.31,.028,0x222228,{d:0});
      b.cone(0,1.96,.47,.065,.34,0xff8a1f,8,{r:[PI/2,0,0]});for(const y of[1.5,1.3,1.1])b.ball(0,y,.45,.05,0x222228,{d:1});
      b.torus(0,1.7,0,.3,.1,0xe8342c,{r:[PI/2,0,0]});b.rbox(.2,1.45,.38,.18,.55,.08,0xe8342c,{r:[-.2,0,.2]});
      b.cyl(0,2.25,0,.34,.34,.06,0x2b2b35,16);b.cyl(0,2.48,0,.22,.22,.42,0x2b2b35,16);b.cyl(0,2.35,0,.228,.228,.1,0xc0392b,16);
      for(const k of[-1,1]){b.beam([k*.35,1.42,0],[k*1,1.75,.1],.045,.03,0x6a4228,5);b.beam([k*.75,1.62,.06],[k*.82,1.9,.1],.028,.02,0x6a4228,4)}
    });
    snowman(-1.9,2.4,1);snowman(-2.7,4.9,.6);block(-1.9,2.4,.8);block(-2.7,4.9,.6);
    path([-.6,-.8],[.4,9.6],[0xc8d6ea,0xbfcce2,0xd7e2f2],.6);
    lantern(-2,.6);lantern(1.2,1.6);lantern(-.9,5.6);
    /* xe trượt */
    b.at(1.8,0,6.1,.6,1,()=>{for(const z of[-.3,.3]){b.box(0,.12,z,1.3,.07,.07,0xd9a441);b.torus(.65,.3,z,.18,.04,0xd9a441,{arc:PI,r:[0,0,-PI/2]});for(const x of[-.4,.4])b.box(x,.25,z,.07,.25,.07,0x8a5530)}b.rbox(0,.45,0,1.3,.16,.75,0xc0392b);b.rbox(-.55,.75,0,.14,.55,.75,0xc0392b);b.rbox(.05,.72,0,.55,.4,.5,0x2fa85a)});block(1.8,6.1,.9);
    [[-5.2,-2.4,1.35],[-3.8,-4.9,1.2],[-7,-.3,.9],[2.4,-6.2,1.25],[6.3,1,1.05],[6.1,-4,.9],[0,-7,1],[-6,-4,.8],[5.8,4.2,.7]].forEach(([x,z,s])=>{pine(x,z,s,0x2a6f55,true);block(x,z,s*.8)});
    fence(.2,1.2,0x9a6a48);fence(1.95,2.6,0x9a6a48);
    scatter(26,.3,(x,z)=>{b.ball(x,.02,z,rnd(.2,.5),0xffffff,{s:[1,.38,1]})});
    scatter(9,.35,(x,z)=>{bush(x,z,rnd(.22,.34),[0x2f7a55,0x3a8a60]);b.ball(x,.42,z,.26,0xffffff,{s:[1.15,.42,1.15]});for(let i=0;i<5;i++)b.ball(x+rnd(-.3,.3),rnd(.15,.35),z+.27,.05,0xe8342c,{d:1})});
    for(let a=0;a<TAU;a+=.05){const r=X.edge(a)+.2;b.cone(Math.cos(a)*r,-.85-rnd(0,.2),Math.sin(a)*r,rnd(.04,.09),rnd(.2,.8),pick([0xd6f2ff,0xb4e2ff]),5,{r:[PI,0,0],m:'gloss'})}
    particles(650,[0xffffff,0xe6f3ff],{size:.24,speed:1});
    satellites(this,i=>{pine(0,0,.62,0x2a6f55,true);if(i%2)b.ball(.5,.12,.3,.22,0xffffff)});clouds(0xdbe6fa);
   }},

  {id:'bien',name:'Thiên đường nhiệt đới',dot:'#35d6c8',sky:['#4fb8e8','#bdeaf5'],
   grass:[0xf7dc9a,0xfbe4a8,0xf2d38c],lip:0xf0cf88,dirt:0xc08a55,rocks:[0xc59a70,0xa87c5c,0xd9b488,0x8f6a55],vine:VINE,crystal:0x49f0d8,
   build(){
    const b=NOW;
    pondFall(2.45,{r:2.9,c1:0x12c4c8,stones:[0xc9a884,0xb59272,0xe2c9a4],lily:false});
    /* thảm cỏ */
    const e=a=>4.1+.5*Math.sin(a*4+1)+.3*Math.sin(a*7);
    b.at(.5,0,-3,0,1,()=>b.add(strip([a=>[0,.09,0],a=>polar(a,e(a)*.6,.08),a=>polar(a,e(a),.05),a=>polar(a,e(a)+.12,0)],64),patchColor([0x55b83a,0x6fc83e])));
    /* nhà chòi mái lá */
    b.at(-.8,0,-2.6,.1,1.1,()=>{
      b.box(0,.5,0,3.3,.16,2.7,0xb07a44);for(let i=0;i<13;i++)b.box(-1.56+i*.26,.6,0,.23,.05,2.7,pick([0xc48d52,0xb57d45]));
      for(const x of[-1.45,1.45])for(const z of[-1.15,1.15]){b.cyl(x,.25,z,.14,.16,.5,0x7a4a2a,8);b.cyl(x,1.6,z,.11,.11,2,0x8a5a32,8)}
      b.box(0,1.45,-.3,2.6,1.7,1.6,0xe8c27e);for(let i=0;i<20;i++)b.cyl(-1.27+i*.134,1.45,.52,.065,.065,1.7,i%2?0xd9ae68:0xeccb8c,6);
      door(0,.56,.6,.9,0x2a9ab0);windowAt(-.85,1.55,.6,.45,.45);windowAt(.85,1.55,.6,.45,.45);
      for(let l=0;l<6;l++){const r=2.65-l*.42,y=2.65+l*.34;b.cone(0,y,0,r,.75,l%2?0xd8a84a:0xc99538,16);
        for(let i=0;i<34-l*4;i++){const a=i/(34-l*4)*TAU;b.cone(Math.cos(a)*r*.94,y-.42,Math.sin(a)*r*.94,.09,.45,pick([0xe0b456,0xc4902f]),4,{r:[PI-Math.sin(a)*.5,0,Math.cos(a)*.5]})}}
      b.ball(0,4.75,0,.22,0x8a5a32);b.rbox(0,2.15,1.25,1.3,.42,.1,0x8a5a32);for(let i=0;i<5;i++)b.ball(-.4+i*.2,2.15,1.33,.08,0xffd23e,{d:1});
      lamp(0,1.6,1.4);
    });
    block(-.8,-2.6,2.7);
    /* hải đăng */
    b.at(4.9,0,-2.6,0,1,()=>{
      for(let i=0;i<9;i++)b.rock(Math.cos(i*.7)*.9,.15,Math.sin(i*.7)*.9,.4,0x9a8a80);
      for(let i=0;i<5;i++){const r=.85-i*.08;b.cyl(0,.45+i*.8,0,r-.08,r,.8,i%2?0xe8453a:0xfdfaf2,20)}
      door(0,.83,.4,.55);windowAt(0,2.1,.7,.22,.3);
      b.cyl(0,4.5,0,.72,.72,.14,0x3a4a5c,20);for(let i=0;i<14;i++){const a=i/14*TAU;b.cyl(Math.cos(a)*.66,4.75,Math.sin(a)*.66,.025,.025,.4,0x3a4a5c,5)}b.torus(0,4.95,0,.66,.04,0x3a4a5c,{r:[PI/2,0,0]});
      b.cyl(0,4.95,0,.38,.38,.7,0xfff1a0,12,{m:'glow'});b.cone(0,5.62,0,.62,.65,0xe8453a,14);b.ball(0,6,0,.12,0xffcf4d);
      glow(0,4.95,0,3.5,0xfff0a0,.2);
    });
    block(4.9,-2.6,1.4);
    const beam=new THREE.Mesh(new THREE.ConeGeometry(1,7,24,1,true),new THREE.MeshBasicMaterial({color:0xfff3b0,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
    beam.geometry.translate(0,-3.5,0);beam.geometry.rotateZ(PI/2);const piv=new THREE.Group();piv.position.set(4.9,4.95,-2.6);piv.add(beam);X.root.add(piv);X.anim.push(t=>piv.rotation.y=t*.8);
    [[-4.6,-3,1.25,-.5],[-3.6,-4.8,1,.3],[2.4,-5.4,1.3,.5],[6.4,1,1.1,.45],[-6.7,.3,.85,-.4],[2.8,-.9,.8,.4]].forEach(([x,z,s,l])=>{palm(x,z,s,l);block(x,z,.7)});
    /* dù + ghế */
    const umb=(x,z,c)=>{b.cyl(x,.9,z,.05,.05,1.8,0xf0ead8,8,{r:[0,0,.1]});for(let i=0;i<10;i++)b.add(new THREE.ConeGeometry(1.15,.55,4,1,true,i/10*TAU,TAU/10),i%2?0xffffff:c,{p:[x-.09,1.85,z],flat:true});b.ball(x-.09,2.15,z,.08,c);
      b.rbox(x+.75,.22,z+.3,.55,.1,1.25,0x2fa8d8);b.rbox(x+.75,.42,z-.35,.55,.5,.1,0x2fa8d8,{r:[-.6,0,0]});block(x,z,1.2)};
    umb(2,2.4,0xff5a5f);umb(4.6,3.9,0xffa62b);
    /* ván lướt, đuốc, cầu gỗ */
    [[.3,.5,0xff6b9a],[.9,.4,0x35c4e8],[1.5,.5,0xffd23e]].forEach(([x,z,c])=>{b.ball(x,.85,z-1,.5,c,{s:[.5,1.85,.12],d:3});b.box(x,.85,z-.93,.07,1.5,.02,0xffffff)});block(.9,-.5,1);
    for(const [x,z] of[[-1.8,.6],[.8,4.6],[-1,6.4]]){b.cyl(x,.65,z,.06,.09,1.3,0x8a5a32,7);b.cyl(x,1.35,z,.15,.08,.25,0x6a4228,8);b.cone(x,1.68,z,.14,.45,0xff8a1f,7,{m:'glow'});b.cone(x,1.6,z,.08,.25,0xffe35a,7,{m:'glow'});glow(x,1.65,z,1.6,0xff8a2a,.3);lamp(x,1.7,z,0xff8a3a);block(x,z,.3)}
    for(let i=0;i<16;i++){const z=1+i*.55;if(!inside(-.3,z,.1))break;b.rbox(-.3+Math.sin(i*.3)*.3,.09,z,1.1,.09,.44,pick([0xb57d45,0xa56f3c,0xc48d52]),{r:[0,rnd(-.06,.06),0]});block(-.3,z,.7)}
    /* thuyền */
    const boat=moving(k=>{const B=X.bag;B.ball(0,0,0,.6,0xe8453a,{s:[1.6,.45,.75],d:3});B.ball(0,.14,0,.55,0xfdf4e0,{s:[1.55,.25,.68],d:3});B.cyl(0,.9,0,.04,.04,1.6,0x8a5a32,8);const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(.85,0);sh.lineTo(0,1.25);B.add(new THREE.ShapeGeometry(sh),0xffffff,{p:[.05,.42,.02]});B.add(new THREE.ShapeGeometry(sh),0xffffff,{p:[-.05,.42,0],r:[0,PI,0]})});
    const pa=2.45,pd=X.edge(pa)-4;X.anim.push(t=>{boat.position.set(Math.cos(pa)*pd+Math.cos(t*.3)*1.1,.2+Math.sin(t*2)*.04,Math.sin(pa)*pd+Math.sin(t*.3)*1.1);boat.rotation.y=-t*.3-PI/2;boat.rotation.z=Math.sin(t*1.6)*.05});
    /* sao biển, vỏ sò, cua, dừa */
    scatter(14,.3,(x,z,i)=>{if(i%3==0){const c=pick([0xff6a4a,0xff9a3a,0xff5a8a]);for(let k=0;k<5;k++){const a=k/5*TAU;b.cone(x+Math.cos(a)*.17,.06,z+Math.sin(a)*.17,.085,.32,c,5,{r:[0,-a,-PI/2],s:[1,1,1]})}b.ball(x,.07,z,.1,c,{d:1})}
      else if(i%3==1){b.ball(x,.05,z,.17,pick([0xffd9e6,0xfff0e0,0xffc9a8]),{s:[1,.35,.8],d:1,flat:true});b.ball(x+.25,.05,z+.2,.08,0xffffff,{d:0})}
      else{const c=0xe84a32;b.ball(x,.15,z,.17,c,{s:[1.2,.6,.9]});for(const s of[-1,1]){b.ball(x+s*.27,.22,z+.12,.09,c);for(let k=0;k<3;k++)b.beam([x+s*.15,.14,z-.08+k*.09],[x+s*.33,.02,z-.14+k*.13],.022,.015,c,4);b.ball(x+s*.07,.29,z+.1,.035,0x222228,{d:0})}}});
    scatter(8,.5,(x,z)=>bush(x,z,rnd(.25,.45),[0x2fa04a,0x4cbc48,0x6fce45],[0xff4f81,0xffd23e,0xff7a2a]));
    scatter(10,.3,(x,z)=>b.rock(x,.08,z,rnd(.1,.28),pick([0xc9a884,0xe2c9a4])));
    scatter(380,.04,(x,z)=>b.ball(x,.01,z,rnd(.025,.06),pick([0xfff0c8,0xe4bf78,0xffffff]),{d:0}),false);
    particles(24,[0xffffff],{size:.14,rise:true});
    satellites(this,i=>{i<4&&i%2==0?palm(0,0,.45,.4):(palm(.2,0,.35,-.4),bush(-.3,.2,.3))});clouds();
   }},

  {id:'sa-mac',name:'Ốc đảo sa mạc',dot:'#f2b441',sky:['#e7895a','#f8d8a0'],
   grass:[0xeebd6c,0xf3c677,0xe6b062],lip:0xe3ab5c,dirt:0xb0683c,rocks:[0xc27a4a,0xa96038,0xd89660,0x8e4e34,0xe2ad78],crystal:0xffc24a,
   build(){
    const b=NOW;
    const P=pondFall(2.5,{r:2.4,c1:0x1fb6b0,stones:[0xd99a62,0xc4844e,0xe8b880],lily:true});
    /* thảm cỏ quanh ốc đảo */
    scatterRing:for(let i=0;i<260;i++){const a=rnd(0,TAU),d=P.pr+rnd(.35,1),x=P.cx+Math.cos(a)*d,z=P.cz+Math.sin(a)*d;if(!inside(x,z,.2))continue;b.cone(x,.14,z,.06,rnd(.2,.45),pick([0x5da83a,0x7cbc44]),3,{r:[rnd(-.3,.3),0,rnd(-.3,.3)]})}
    [[-1.9,-1.2,.9,.5],[0,-3.4,1.15,.3],[-2.4,1.6,.7,.4],[2.2,.3,0,0]].forEach(([x,z,s,l])=>{if(s){palm(P.cx+x,P.cz+z,s,l);block(P.cx+x,P.cz+z,.5)}});
    /* kim tự tháp */
    const pyr=(x,z,n,s)=>{for(let i=0;i<n;i++){const w=(n-i)*s*.62,y=i*s*.42+s*.21;b.box(x,y,z,w,s*.42,w,i%2?0xe7b566:0xdca552);for(let k=0;k<w*3;k++){const u=rnd(-w/2,w/2);b.box(x+u,y,z+w/2+.01,.03,s*.4,.02,0xb98240)}}
      b.cone(x,n*s*.42+s*.25,z,s*.45,s*.55,0xffd24a,4,{r:[0,PI/4,0],m:'gloss'});glow(x,n*s*.42+s*.3,z,2,0xffd24a,.25);block(x,z,n*s*.4)};
    pyr(-2.6,-4.8,8,.95);pyr(-6,-1.8,5,.75);
    /* cung điện mái vòm */
    b.at(3,0,-2.8,-.2,1,()=>{
      b.rbox(0,.2,0,4.4,.4,3,0xd9a06a);b.box(0,1.45,0,3.4,2.2,2.2,0xfff1d6);b.box(0,2.6,0,3.65,.18,2.4,0x2f8fb8);
      for(let i=0;i<14;i++)for(const z of[-1.12,1.12])b.box(-1.65+i*.254,2.82,z,.15,.26,.14,0xfff1d6);
      const dome=(x,y,z,r)=>{b.cyl(x,y,z,r,r,.4,0xfff1d6,24);b.add(new THREE.SphereGeometry(r*1.08,24,16,0,TAU,0,PI*.62),0x2aa6c8,{p:[x,y+r*.6,z],m:'gloss'});b.cone(x,y+r*1.8,z,r*.3,r*.65,0x2aa6c8,12,{flat:false});b.ball(x,y+r*2.2,z,.1,0xffd24a,{m:'gloss'});b.torus(x,y+.22,z,r+.02,.06,0xffd24a,{r:[PI/2,0,0]})};
      dome(0,2.9,0,1);
      for(const x of[-2.05,2.05]){b.cyl(x,2,.8,.36,.42,3.6,0xfff1d6,16);b.torus(x,3.5,.8,.4,.08,0x2f8fb8,{r:[PI/2,0,0]});dome(x,3.95,.8,.4);windowAt(x,2.6,1.2,.18,.34,{frame:0x2f8fb8})}
      door(0,1.12,.8,1.2,0x2f7fa0);b.torus(0,1.62,1.2,.62,.09,0xffd24a,{arc:PI});
      for(const x of[-1.15,1.15])windowAt(x,1.5,1.12,.4,.65,{frame:0x2f8fb8});
      lamp(0,1.6,2);
    });
    block(3,-2.8,2.7);
    /* lều + gian hàng */
    b.at(4.7,0,2.4,-.6,1,()=>{for(let i=0;i<12;i++)b.add(new THREE.ConeGeometry(1.4,1.6,1,1,true,i/12*TAU,TAU/12),i%2?0xfff0d0:0xd9453a,{p:[0,.8,0],flat:true});b.cyl(0,1.75,0,.04,.04,.4,0x6a4228,6);b.cone(.18,1.9,0,.1,.35,0xffd23e,3,{r:[0,0,-PI/2],s:[1,1,.2]});b.cone(0,.55,1.02,.45,1.05,0x5a2a22,3,{s:[1,1,.2],r:[-.6,0,0]})});block(4.7,2.4,1.6);
    b.at(1.3,0,3.2,.25,1,()=>{for(const x of[-.8,.8])for(const z of[-.45,.45])b.cyl(x,.8,z,.05,.05,1.6,0x8a5530,6);b.box(0,.6,0,1.7,.14,1,0xb07a44);for(let i=0;i<7;i++)b.box(-.78+i*.26,1.65,.05,.26,.06,1.25,i%2?0xffffff:0x2aa6c8,{r:[.2,0,0]});for(let i=0;i<18;i++)b.ball(rnd(-.7,.7),.75,rnd(-.3,.3),.11,pick([0xff8a1f,0xe8342c,0xffd23e,0x7cbc44]),{d:1})});block(1.3,3.2,1.1);
    for(let i=0;i<9;i++){const x=[2.6,3,2.8,.1,.4,6.3,6.6,6,5.9][i],z=[3.4,3.9,4.4,1.8,1.4,.4,.9,-.1,1.4][i];const s=rnd(.7,1.15);b.ball(x,.28*s,z,.28*s,0xc4623a,{s:[1,1.1,1]});b.cyl(x,.6*s,z,.13*s,.1*s,.18*s,0xc4623a,10);b.torus(x,.3*s,z,.27*s,.03,0xffe0b0,{r:[PI/2,0,0]})}
    /* lạc đà */
    const camel=(x,z,ry,s)=>b.at(x,0,z,ry,s,()=>{const c=0xc99050;b.ball(0,1.15,0,.55,c,{s:[1.4,.85,.8]});b.ball(-.3,1.55,0,.3,c);b.ball(.3,1.55,0,.28,c);
      for(const i of[-.5,.5])for(const j of[-.24,.24]){b.beam([i,1,j],[i+.08,.5,j],.13,.08,c,6);b.beam([i+.08,.5,j],[i,0,j],.08,.07,c,6);b.ball(i+.02,.05,j,.11,0x8a5a30,{d:1,s:[1.2,.6,1]})}
      b.beam([.65,1.25,0],[1.15,1.65,0],.2,.14,c,8);b.beam([1.15,1.65,0],[1.2,2.15,0],.14,.11,c,8);b.ball(1.34,2.2,0,.2,c,{s:[1.45,.85,.85]});for(const j of[-.1,.1]){b.cone(1.2,2.42,j,.06,.18,c,5);b.ball(1.45,2.27,j*1.3,.033,0x222228,{d:0})}
      b.rbox(0,1.5,0,.55,.28,1,0xd9453a);b.box(0,1.66,0,.56,.05,.7,0xffd23e);b.beam([-.75,1.25,0],[-.95,.7,0],.04,.03,c,5)});
    camel(-.4,4.6,.4,.95);camel(1,6.2,.1,.7);block(-.4,4.6,1.2);block(1,6.2,.9);
    /* xương rồng */
    const cactus=(x,z,s)=>b.at(x,0,z,rnd(-.6,.6),s,()=>{const g=0x3f9a54,rib=(x0,y0,h,r)=>{b.cyl(x0,y0+h/2,0,r,r,h,g,9,{flat:true});b.ball(x0,y0+h,0,r,g);for(let k=0;k<h*14;k++){const a=rnd(0,TAU);b.ball(x0+Math.cos(a)*r,y0+rnd(0,h),Math.sin(a)*r,.025,0xeaf7c0,{d:0})}};
      rib(0,0,2,.27);for(const s2 of[-1,1]){const y=rnd(.7,1.2);b.cyl(s2*.35,y,0,.14,.14,.55,g,9,{r:[0,0,PI/2]});rib(s2*.58,y-.05,rnd(.5,.9),.15)}b.ball(0,2.3,0,.13,0xff5a8a,{s:[1,.6,1]})});
    [[6.4,-1.8,1],[-6.6,1.2,.7],[.3,-6.8,1.2],[5.6,4.6,.8],[6,-4.2,.9],[-4.9,-4.3,.75]].forEach(([x,z,s])=>{cactus(x,z,s);block(x,z,s*.8)});
    scatter(14,.4,(x,z,i)=>{if(i%2){const r=rnd(.2,.32);b.add(new THREE.IcosahedronGeometry(r,1),0x4fa85c,{p:[x,r*.8,z],flat:true});b.ball(x,r*1.85,z,.09,pick([0xff5a8a,0xffd23e]),{s:[1,.6,1]})}else{b.rock(x,.18,z,rnd(.22,.5),pick([0xd08a54,0xb97444]));b.rock(x+.35,.08,z+.2,.16,0xe0a268)}});
    path([3,-.8],[2.6,9.6],[0xd99a62,0xf6d9a4,0xcf8c58],.7);
    fence(.25,1.1,0xb9773f);
    scatter(500,.04,(x,z)=>b.ball(x,.01,z,rnd(.02,.065),pick([0xffdc9a,0xd8984f,0xfff0c8]),{d:0}),false);
    scatter(90,.1,(x,z)=>{for(let i=0;i<4;i++)b.cone(x+rnd(-.1,.1),.1,z+rnd(-.1,.1),.025,rnd(.15,.3),0xb5a044,3,{r:[rnd(-.5,.5),0,rnd(-.5,.5)]})},false);
    particles(60,[0xfff0c0,0xffd890],{size:.13,rise:true});
    satellites(this,i=>{i%2?cactus(0,0,.5):(palm(0,0,.4,.3),b.rock(.5,.15,.2,.25,0xd08a54))});clouds(0xfff0dc);
   }},

  {id:'phep-thuat',name:'Đêm phép thuật',dot:'#b86bff',sky:['#0b0824','#3b1f66'],night:true,
   grass:[0x3f8f86,0x4a9d8c,0x37807f,0x5560a8],lip:0x46948a,dirt:0x4c3560,rocks:[0x6a5a94,0x54467c,0x8070ac,0x433766],vine:[0x2f9a8a,0x56c8a8,0x7a6ad0],crystal:0xc46bff,
   build(){
    const b=NOW;
    pondFall(2.68,{r:2.2,c1:0x6a3cff,c2:0x9ffcff,foam:0xc9b8ff,stones:[0x8a7ab8,0x6d5f9c,0xa898d4]});
    /* tháp phù thủy */
    b.at(-.3,0,-2.6,0,1,()=>{
      for(let i=0;i<12;i++)b.rock(Math.cos(i*.52)*1.6,.2,Math.sin(i*.52)*1.6,.5,0x7a6aa8);
      let y=0,x=0;const seg=[[1.35,1.7,.0],[1.1,1.5,.14],[.88,1.4,-.1]];
      seg.forEach(([r,h,tilt],i)=>{b.cyl(x,y+h/2,0,r*.92,r,h,[0xb9a8d8,0xa998cc,0xc6b6e2][i],10,{r:[0,0,tilt*.4],flat:true});
        for(let k=0;k<26;k++){const a=rnd(-.5,PI+.5);b.rbox(x+Math.cos(a)*r*.93,y+rnd(.15,h-.15),Math.sin(a)*r*.93,.34,.17,.12,pick([0x9484bc,0xd3c6ec]),{r:[0,-a+PI/2,0]})}
        y+=h;x+=tilt;b.cyl(x,y,0,r+.14,r+.02,.2,0x5a3f7a,10)});
      door(0,1.33,.7,1,0x5a2f6a);windowAt(.05,2.5,1.1,.45,.6,{pane:0x8dfff0});windowAt(-.55,3.9,.75,.3,.4,{pane:0xffd36b});windowAt(.5,3.9,.75,.3,.4,{pane:0xffd36b});
      let rr=1.6;for(let i=0;i<9;i++){const h=.38;b.cyl(x+i*i*.018,y+.3+i*h*.9,0,rr*.8,rr,h+.06,i%2?0x3b2a8c:0x4a37a8,12,{r:[0,0,-i*.035]});rr*=.79;
        for(let k=0;k<2;k++){const a=rnd(0,PI);b.add(new THREE.OctahedronGeometry(.09),0xffe36b,{p:[x+i*i*.018+Math.cos(a)*rr*1.1,y+.3+i*h*.9,Math.sin(a)*rr*1.1],m:'glow'})}}
      b.add(new THREE.OctahedronGeometry(.3),0xffe36b,{p:[x+1.55,y+3.5,0],m:'glow'});glow(x+1.55,y+3.5,0,2.6,0xffd84a,.5);
      glow(0,2.5,1.4,2,0x6dfff0,.2);lamp(0,1.6,2.2,0x8dffe8);
    });
    block(-.3,-2.6,2.4);
    /* cổng phép */
    b.at(4.4,0,.6,-.55,1,()=>{for(let i=0;i<19;i++){const a=-.45+i/18*(PI+.9);b.rock(Math.cos(a)*1.5,1.55+Math.sin(a)*1.5,0,.34,i%2?0x7d6ca8:0x655690);if(i%3==1)b.add(new THREE.OctahedronGeometry(.1),0x7dffea,{p:[Math.cos(a)*1.5,1.55+Math.sin(a)*1.5,.33],s:[1,1.6,.4],m:'glow'})}b.rbox(0,.1,0,3.6,.25,1.1,0x5d4e86);glow(0,1.55,0,4.5,0xa44bff,.45);lamp(0,1.6,.8,0xb05cff)});
    const portal=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float t;varying vec2 u;void main(){float r=length(u)*2.,a=atan(u.y,u.x);float s=sin(a*4.+r*11.-t*3.)*.5+.5;vec3 c=mix(vec3(.18,.03,.45),vec3(.75,.35,1.),s*r);c+=vec3(.5,1.,.95)*pow(1.-r,2.);gl_FragColor=vec4(c,.93);}'});
    const pm=new THREE.Mesh(new THREE.CircleGeometry(1.22,48),portal);pm.position.set(4.4,1.55,.6);pm.rotation.y=-.55;X.root.add(pm);X.anim.push(t=>portal.uniforms.t.value=t);block(4.4,.6,1.8);
    /* nấm khổng lồ */
    [[-4.6,-2.8,3.8,0xb44cff],[-6.3,-.6,2.2,0x35d8ff],[-3.2,-4.9,2.4,0xff5ac8],[5.4,-3.4,3.2,0x35d8ff],[3.4,-5.3,2,0xb44cff],[6.5,3,1.4,0xff5ac8],[-2.4,4.8,1,0x35d8ff]].forEach(([x,z,s,c])=>{mushroom(x,z,s,c,0xffffff,true);mushroom(x+s*.35,z+s*.22,s*.4,c,0xffffff,true);block(x,z,s*.42)});
    /* cụm tinh thể + trụ đá */
    [[2.6,3.6,0x6dfff0],[-1.8,1.8,0xc46bff],[5.8,-1.2,0xff6ad0],[1.9,-6,0x6dc8ff]].forEach(([x,z,c])=>{for(let i=0;i<5;i++)crystal(x+rnd(-.45,.45),rnd(.25,.75),z+rnd(-.45,.45),rnd(.5,1.3),c,[rnd(-.4,.4),rnd(0,3),rnd(-.4,.4)]);lamp(x,1,z,c);block(x,z,.8)});
    path([-.3,-.7],[1,9.6],[0x9c8cc8,0x8474b0,0xb3a5dc],.9);
    lantern(-1.2,3.4);lantern(2.1,5.6);
    /* đá bay + sách + cầu phép */
    for(let i=0;i<10;i++){const g=moving(()=>{const B=X.bag;B.rock(0,0,0,rnd(.22,.45),0x7060a0);B.add(new THREE.OctahedronGeometry(.09),pick([0x7dffea,0xffe36b,0xff8ae0]),{p:[0,.45,0],s:[1,1.6,1],m:'glow'})});
      const a=i/10*TAU,r=rnd(3.2,6.5),y=rnd(4.5,7.5);X.anim.push(t=>{g.position.set(Math.cos(a+t*.12)*r,y+Math.sin(t+i)*.35,Math.sin(a+t*.12)*r);g.rotation.y=t*.5+i})}
    const orb=moving(()=>{const B=X.bag;B.ball(0,0,0,.4,0xbffcff,{m:'glow',d:3});B.torus(0,0,0,.7,.035,0xffd36b,{r:[1.2,0,0],m:'glow'});B.torus(0,0,0,.9,.03,0xc46bff,{r:[.4,.7,0],m:'glow'})});X.anim.push(t=>{orb.position.set(1.7,3.6+Math.sin(t*1.3)*.25,2);orb.rotation.set(t*.4,t*.7,0)});
    [[-6,-4.2,1],[1.4,-7,1.2],[6.6,-1.8,.8],[-5.6,3.6,0]].forEach(([x,z,s])=>{if(s){tree(x,z,s,{cols:[0x3a5fb0,0x4a78c8,0x6a50b8,0x2f8a9a],trunk:0x4a3560,fruit:0xffe36b});block(x,z,s*.9)}});
    fence(.25,1.15,0x6a4a80);
    scatter(10,.4,(x,z)=>bush(x,z,rnd(.25,.42),[0x2f7a90,0x3f9aa8,0x5a58b0],[0x8dfff0,0xff9ae8,0xffe36b]));
    scatter(14,.2,(x,z)=>mushroom(x,z,rnd(.3,.6),pick([0x35d8ff,0xb44cff,0xff5ac8]),0xffffff,RNG()<.5));
    grass([0x4fb8a0,0x67d0b4,0x6a72c8],1500,[0xbffcff,0xff9ae8,0xffe36b,0xc9a8ff],120);
    IN_SKY=true;
    const moon=moving(()=>{X.bag.ball(0,0,0,1.5,0xfff6cf,{d:4,m:'glow'});[[.5,.3,.3],[-.4,-.5,.24],[-.3,.6,.18]].forEach(([x,y,r])=>X.bag.ball(x,y,1.33,r,0xe8dca8,{m:'glow',s:[1,1,.4]}))});moon.position.set(-11,9,-10);moon.lookAt(0,4,20);glow(-11,9,-10,8,0xfff0b0,.6);
    IN_SKY=false;
    particles(150,[0xfff38a,0x8dfff0,0xff9ae8],{size:.20,rise:true});
    satellites(this,i=>{i%2?mushroom(0,0,1.2,pick([0x35d8ff,0xff5ac8]),0xffffff,true):crystal(0,.6,0,1.4,0x6dfff0)});
   }},

  {id:'mua-thu',name:'Nông trại mùa thu',dot:'#e2712b',sky:['#6f8fc4','#f3c995'],
   grass:[0xb8b23e,0xc9b844,0x9ea83a,0xd4a840],lip:0xaeac3a,dirt:0x80502f,rocks:ROCK,vine:[0x9a8a2a,0xc98a28,0x7a8a2c],crystal:0xffb02e,
   build(){
    const b=NOW;
    pondFall(2.62,{r:2,c1:0x3aa0d0});
    /* cối xay gió */
    b.at(-2,0,-3.6,.2,1,()=>{
      b.cyl(0,.3,0,1.7,1.85,.6,0xaaa296,8);b.cyl(0,2.5,0,1,1.55,4,0xf6e6c4,8,{flat:true});
      for(let i=0;i<40;i++){const a=rnd(0,PI),y=rnd(.7,4.2),r=1.55-(y-.5)/4*.55;b.rbox(Math.cos(a)*r*.95,y,Math.sin(a)*r*.95,.3,.13,.1,0xe2cda4,{r:[0,-a+PI/2,0]})}
      b.cyl(0,4.55,0,1.25,1.25,.18,0x7b4324,8);b.cone(0,5.35,0,1.4,1.5,0x9a3f2a,8);b.cone(0,5.0,0,1.55,.6,0xb04c30,8);b.ball(0,6.15,0,.18,0xffcf4d);
      door(0,1.42,.7,1,0x7b4324);windowAt(0,2.8,1.2,.45,.55,{box:1});lamp(0,1.4,2.2);
    });
    const rot=moving(()=>{const B=X.bag;B.cyl(0,0,0,.24,.24,.4,0x6a4228,10,{r:[PI/2,0,0]});for(let i=0;i<4;i++){const a=i*PI/2,c=Math.cos(a),s=Math.sin(a),q=[0,0,a];B.box(c*1.5,s*1.5,.12,3,.1,.1,0x7b4324,{r:q});for(let k=0;k<7;k++){const d=.75+k*.34;B.box(c*d-s*.33,s*d+c*.33,.12,.05,.6,.06,0x8a5530,{r:q})}B.box(c*1.8-s*.35,s*1.8+c*.35,.07,2.3,.6,.03,0xfff4dc,{r:q})}});
    rot.position.set(-2+Math.sin(.2)*1.55,4.15,-3.6+Math.cos(.2)*1.55);rot.rotation.order='YXZ';rot.rotation.y=.2;X.anim.push(t=>rot.rotation.z=t*.7);block(-2,-3.6,2.3);
    /* nhà kho đỏ */
    b.at(3.4,0,-2.8,-.3,1,()=>{b.box(0,1.15,0,3,2.3,2.4,0xc0432f);for(let i=0;i<13;i++)b.box(-1.44+i*.24,1.15,1.21,.03,2.3,.03,0x93301f);
      gable(0,2.3,0,3,1.4,2.4,0xc0432f,[0x5a4a52,0x6a5860,0x4c3e48],0xfdf4e0);
      for(const x of[-.52,.52]){b.box(x,.85,1.24,.95,1.7,.08,0xa8382a);for(const s of[-1,1])b.box(x,.85,1.3,.07,1.92,.04,0xfdf4e0,{r:[0,0,s*.5]});for(const y of[.04,1.68])b.box(x,y,1.3,1,.08,.05,0xfdf4e0);for(const s of[-.47,.47])b.box(x+s,.85,1.3,.08,1.7,.05,0xfdf4e0)}
      windowAt(0,2.75,1.22,.55,.5,{frame:0xfdf4e0});lamp(0,1.6,2)});
    block(3.4,-2.8,2.4);
    /* đống rơm */
    [[5.6,-.4],[6.4,.3],[5.9,.9]].forEach(([x,z])=>{b.cyl(x,.45,z,.48,.48,.75,0xe8bd4a,16,{r:[PI/2,0,rnd(0,3)]});b.torus(x,.45,z+.2,.485,.025,0xa8802a);b.torus(x,.45,z-.2,.485,.025,0xa8802a);block(x,z,.65)});
    /* bí ngô */
    const pumpkin=(x,z,r)=>{for(let i=0;i<8;i++){const a=i/8*TAU;b.ball(x+Math.cos(a)*r*.42,r*.7,z+Math.sin(a)*r*.42,r*.66,i%2?0xf0801f:0xfa9228,{s:[1,1.1,1]})}b.beam([x,r*1.25,z],[x+.08,r*1.75,z],.06,.035,0x5f7a2a,6);b.ball(x+r*.7,r*.2,z,r*.4,0x6f9a30,{s:[1,.2,.7],d:1})};
    for(let r=0;r<3;r++){b.rbox(3.8,.05,2.3+r*.95,3.6,.12,.7,0x8a5a32);for(let i=0;i<5;i++){pumpkin(2.4+i*.72+rnd(-.1,.1),2.3+r*.95,rnd(.18,.34))}for(let i=0;i<7;i++)block(2.2+i*.55,2.3+r*.95,.5)}
    /* bù nhìn */
    b.at(1.6,0,3.3,.2,1,()=>{b.cyl(0,.8,0,.06,.07,1.6,0x8a5530,6);b.box(0,1.35,0,1.4,.08,.08,0x8a5530);b.rbox(0,1.15,0,.55,.65,.35,0x3f74b8);for(const s of[-1,1]){b.rbox(s*.42,1.35,0,.45,.2,.22,0x3f74b8);for(let i=0;i<5;i++)b.cone(s*(.73+rnd(0,.06)),1.35+rnd(-.08,.08),rnd(-.06,.06),.035,.22,0xf2cc5a,3,{r:[0,0,-s*PI/2]})}b.ball(0,1.72,0,.27,0xf0d9a8);for(const e of[-.09,.09])b.ball(e,1.76,.25,.038,0x222228,{d:0});b.cyl(0,1.93,0,.45,.45,.05,0xc99838,16);b.cone(0,2.14,0,.27,.4,0xc99838,12)});block(1.6,3.3,.8);
    /* lúa mì */
    for(let i=0;i<700;i++){const x=rnd(-4.2,-1.3),z=rnd(4.3,7.6);if(!inside(x,z,.6))continue;const h=rnd(.45,.65),lx=rnd(-.08,.08);b.beam([x,0,z],[x+lx,h,z],.012,.01,0xd0a83a,3);b.ball(x+lx,h+.08,z,.05,pick([0xf5c84a,0xe8b53a]),{d:0,s:[.8,2.2,.8]})}
    for(let i=0;i<4;i++)block(-3.7+i*.8,5.8,1);
    /* cừu */
    const sheep=(x,z,ry)=>b.at(x,0,z,ry,1,()=>{for(let i=0;i<16;i++)b.ball(rnd(-.3,.3),.55+rnd(-.1,.18),rnd(-.18,.18),.24,0xfbf6ea);b.ball(.52,.68,0,.2,0x3a3238,{s:[1.15,1,.9]});b.ball(.48,.88,0,.14,0xfbf6ea);for(const j of[-1,1]){b.ball(.45,.74,j*.22,.08,0x3a3238,{s:[.7,.45,1.4]});b.ball(.72,.72,j*.09,.03,0xffffff,{d:0});for(const i of[-.22,.22])b.cyl(i,.2,j*.15,.065,.06,.4,0x3a3238,6)}b.ball(-.55,.65,0,.12,0xfbf6ea)});
    sheep(-1.8,.2,.5);sheep(-.9,1.9,2.4);sheep(-2.6,1.2,-.6);[[-1.8,.2],[-.9,1.9],[-2.6,1.2]].forEach(([x,z])=>block(x,z,.7));
    path([.6,-1.4],[.2,9.6],[0xc99a62,0xb4844e,0xdcb27c],.7);
    fence(.2,1.25);fence(1.55,1.62);fence(1.95,2.3);
    lantern(-.8,3.8);sign(1.2,5.6);block(1.2,5.6,.6);
    const AUT=[[0xe8622a,0xf5802a,0xc94a22],[0xf2b22a,0xfac83a,0xe09a1f],[0xc93a2a,0xe04f30,0xa82c24]];
    [[-5.3,-1.8,1.35,0],[.9,-6,1.2,1],[6.2,-3.6,1.05,2],[-6.6,1,.85,1],[5.8,3.4,.0,0],[-4.6,-4.8,1,2],[6.7,1.9,.75,0]].forEach(([x,z,s,c])=>{if(s){tree(x,z,s,{cols:AUT[c],fruit:c===1?0xd93a28:null});block(x,z,s*.9)}});
    scatter(10,.45,(x,z)=>bush(x,z,rnd(.26,.44),pick(AUT)));
    scatter(5,.3,(x,z)=>{mushroom(x,z,rnd(.5,.8),0xb8642a,0xf5e0b8);mushroom(x+.3,z+.1,.4,0xb8642a,0xf5e0b8)});
    for(let i=0;i<600;i++){const a=rnd(0,TAU),d=Math.sqrt(rnd())*8.7;b.add(new THREE.CircleGeometry(.09,5),pick([0xe8622a,0xf2b22a,0xc93a2a,0xb8782a]),{p:[Math.cos(a)*d,.08,Math.sin(a)*d],s:[1,.65,1],r:[-PI/2+rnd(-.3,.3),0,rnd(0,3)]})}
    grass([0xc4bc44,0xd9b848,0x99a438],1100,[0xffffff,0xffd83a,0xff8a3a],60);
    particles(110,[0xe8622a,0xf2b22a,0xc93a2a],{size:.32,speed:.8,flat:true});
    satellites(this,i=>{i%2?tree(0,0,.4,{cols:AUT[i%3]}):(pumpkin(0,0,.4),bush(-.4,-.2,.3,AUT[1]))});clouds(0xfff2e0);
   }},

  {id:'khung-long',name:'Thung lũng khủng long',dot:'#e8452c',sky:['#3a1d2e','#c4623c'],
   grass:[0x4f9a34,0x5fa838,0x418a30],lip:0x52982f,dirt:0x6a3e30,rocks:[0x6e5654,0x584546,0x846a60,0x45363c],vine:[0x2f7a2c,0x4a9a32],crystal:0xff7a2a,
   build(){
    const b=NOW;
    /* núi lửa */
    const VX=-2.6,VZ=-3.6;
    const vr=(a,r)=>r*(1+.09*Math.sin(a*7)+.06*Math.sin(a*13+1));
    b.at(VX,0,VZ,0,1,()=>{
      const rows=[[4,0],[3.3,.8],[2.5,1.9],[1.9,3],[1.35,4.2],[1.1,4.9],[.85,4.75],[.6,4.3]].map(([r,y])=>a=>polar(a,vr(a,r),y));
      b.add(strip(rows,48).toNonIndexed(),(x,y,z)=>new THREE.Color(y>4.3?0x3a2a2e:y>2.5?0x6a4a44:y>1?0x7a5a48:0x5a7a34),{flat:true});
      b.cyl(0,4.45,0,.9,.9,.1,0xff7a1a,24,{m:'glow'});glow(0,5.1,0,5,0xff5a14,.5);lamp(0,5.6,0,0xff5a1a);
      for(const a0 of[.5,1.45,2.4]){let prev=null;for(let i=0;i<=16;i++){const t=i/16,y=4.85*(1-t)+.08,r=y>4.2?1.15:y>3?1.35+(4.2-y)*.46:y>1.9?1.9+(3-y)*.55:y>.8?2.5+(1.9-y)*.73:3.3+(.8-y)*.88,a=a0+Math.sin(i*.8+a0*3)*.12,p=polar(a,vr(a,r)+.06,y);if(prev)b.beam(prev,p,.11+t*.09,.12+t*.1,i%3?0xff6a14:0xffb52a,6,{m:'glow'});prev=p}b.ball(prev[0],.05,prev[2],.55,0xff6a14,{s:[1,.15,1],m:'glow'});glow(prev[0],.3,prev[2],2,0xff6a14,.25)}
      for(let i=0;i<34;i++){const a=rnd(0,TAU),r=rnd(2.6,4);b.rock(Math.cos(a)*r,rnd(.1,.3)+(4-r)*.7,Math.sin(a)*r,rnd(.25,.55),pick([0x5a4448,0x7a5a50]))}
      smoke(0,5,0,0x8a7a80);smoke(.4,5.3,.2,0xb0a0a4);
    });
    block(VX,VZ,4.2);
    for(let i=0;i<26;i++){const g=moving(()=>X.bag.add(new THREE.IcosahedronGeometry(rnd(.06,.15),0),pick([0xffb52a,0xff6a14,0xffe35a]),{m:'glow'}));const a=rnd(0,TAU),sp=rnd(.3,1.3),ph=rnd();X.anim.push(t=>{const k=(t*.45+ph)%1;g.position.set(VX+Math.cos(a)*sp*k*2.2,4.6+k*6-k*k*5,VZ+Math.sin(a)*sp*k*2.2);g.scale.setScalar(1-k*.6)})}
    pondFall(2.55,{r:2,c1:0x1f9ac4});
    /* khủng long cổ dài */
    const sauro=(x,z,ry,s,col,belly)=>b.at(x,0,z,ry,s,()=>{
      b.ball(0,1.45,0,.95,col,{s:[1.45,.95,.95],d:3});b.ball(0,1.2,0,.8,belly,{s:[1.4,.75,.98],d:3});
      for(const i of[-.8,.8])for(const j of[-.55,.55]){b.cyl(i,.65,j,.27,.31,1.3,col,10);for(let k=-1;k<=1;k++)b.ball(i+.28,.08,j+k*.15,.08,0xf5ead0,{d:1})}
      const tube=(pts,r0,r1)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p)));for(let i=0;i<=26;i++){const p=c.getPoint(i/26),r=r0+(r1-r0)*i/26;b.ball(p.x,p.y,p.z,r,col)}};
      tube([[1,1.6,0],[1.8,2.3,0],[2.1,3.3,0],[2.5,3.9,0]],.55,.27);tube([[-1.1,1.45,0],[-2.1,1.15,.1],[-2.9,.6,.4],[-3.5,.3,1]],.55,.07);
      b.ball(2.75,4,0,.42,col,{s:[1.4,.95,1],d:3});for(const j of[-1,1]){b.ball(2.85,4.18,j*.32,.12,0xffffff);b.ball(2.92,4.19,j*.41,.065,0x222228,{d:1});b.ball(3.27,4.05,j*.14,.04,0x2a4a2a,{d:0})}
      b.torus(2.95,3.93,0,.3,.025,0x2a4a2a,{arc:PI*.6,r:[PI/2,0,-PI*.3]});
      for(let i=0;i<22;i++){const u=rnd(-.9,.9),a=rnd(-1,1);b.ball(u,1.45+Math.cos(a)*.86*Math.sqrt(1-u*u/2),Math.sin(a)*.86*Math.sqrt(1-u*u/2),rnd(.09,.18),0x3f8a70,{s:[1,.5,1],d:1})}
    });
    sauro(3.1,1.2,-.35,1,0x5fb894,0xf0dfa0);block(3,1.2,2.4);
    sauro(5.2,4.6,PI+.5,.42,0x7acba4,0xf5e6b0);block(5.2,4.6,1.1);
    /* khủng long ba sừng */
    b.at(-1.7,0,4.2,-.5,.85,()=>{const c=0xe08a3a;b.ball(0,.85,0,.68,c,{s:[1.4,.9,.95],d:3});for(const i of[-.5,.55])for(const j of[-.4,.4])b.cyl(i,.35,j,.18,.21,.7,c,9);
      b.ball(1.05,.95,0,.45,c,{s:[1.2,.95,1]});b.cyl(.85,1.25,0,.75,.75,.14,0xc96a2a,18,{r:[0,0,PI/2-.35]});for(let i=0;i<9;i++){const a=-1.9+i*.475;b.cone(.72,1.3+Math.cos(a)*.75,Math.sin(a)*.75,.1,.24,0xf5ead0,6,{r:[a,0,.35]})}
      for(const j of[-.22,.22]){b.cone(1.45,1.45,j,.1,.65,0xfdf4e0,8,{r:[0,0,-.75]});b.ball(1.38,1.1,j*1.6,.07,0x222228,{d:1})}b.cone(1.68,.98,0,.09,.3,0xfdf4e0,8,{r:[0,0,-.5]});b.cone(-1.25,.7,0,.3,1,c,8,{r:[0,0,PI/2+.2],flat:false})});block(-1.7,4.2,1.4);
    /* tổ trứng */
    const nest=(x,z)=>{for(let i=0;i<34;i++){const a=i/34*TAU;b.beam([x+Math.cos(a)*.7,.12+rnd(0,.15),z+Math.sin(a)*.7],[x+Math.cos(a+.8)*.7,.12+rnd(0,.15),z+Math.sin(a+.8)*.7],.05,.04,pick([0x9a6a34,0x7a5028]),5)}for(let i=0;i<4;i++){const a=i*1.7,px=x+Math.cos(a)*.3,pz=z+Math.sin(a)*.3;b.ball(px,.33,pz,.24,0xfdf0d8,{s:[1,1.35,1]});for(let k=0;k<3;k++)b.ball(px+rnd(-.15,.15),.35+rnd(-.1,.2),pz+.22,.045,0x6ab89a,{d:1})}block(x,z,.95)};
    nest(1.4,5);
    /* bộ xương */
    for(let i=0;i<6;i++){const x=-4.8+i*.34,z=.2+i*.22;b.torus(x,.05,z,.5-i*.035,.065,0xf2e9d4,{arc:PI,r:[0,-1,0]});b.ball(x,.52-i*.035,z,.1,0xf2e9d4,{d:1})}b.ball(-5.2,.3,-.1,.38,0xf2e9d4,{s:[1.3,.8,1]});for(const j of[-1,1])b.ball(-5.3+j*.12,.42,.18,.085,0x33282a,{d:1});block(-4.2,.6,1.4);
    const fern=(x,z,s)=>b.at(x,0,z,rnd(0,TAU),s,()=>{for(let f=0;f<8;f++){const a=f/8*TAU;let prev=[0,.1,0];for(let k=1;k<=8;k++){const t=k/8,q=[Math.cos(a)*t*1.1,.1+t*2-t*t*1.5,Math.sin(a)*t*1.1];b.beam(prev,q,.028,.02,0x3a7a28,4);for(const sd of[-1,1])b.beam(q,[q[0]-Math.sin(a)*sd*.28*(1-t*.6),q[1]-.03,q[2]+Math.cos(a)*sd*.28*(1-t*.6)],.045,.004,pick([0x4caf35,0x6cc43e]),3);prev=q}}});
    scatter(22,.5,(x,z)=>fern(x,z,rnd(.5,.95)));
    [[1.4,-5.8,1.2,.4],[4.6,-4.2,1,-.3],[6.6,-1.4,1.15,.5],[-6.8,1.4,.7,-.5]].forEach(([x,z,s,l])=>{palm(x,z,s,l);block(x,z,.7)});
    [[3.2,-5.4,1],[6,-3,.85],[0,-7.2,.9]].forEach(([x,z,s])=>{tree(x,z,s,{cols:[0x2f7a2c,0x3f9030,0x57a834]});block(x,z,s*.8)});
    scatter(16,.35,(x,z)=>{b.rock(x,.15,z,rnd(.2,.45),pick([0x6e5654,0x8a7068]))});
    grass([0x65b03a,0x7cc242,0x3f8a2c],1400,[0xff5a2a,0xffd23e,0xff4f81],70);
    particles(90,[0xffb52a,0xff6a14,0x8a7a80],{size:.17,speed:.35});
    satellites(this,i=>{i%2?fern(0,0,.8):(palm(0,0,.4,.4),b.ball(.4,.3,.2,.22,0xfdf0d8,{s:[1,1.35,1]}))});clouds(0xd9a89a);
   }},

  {id:'keo-ngot',name:'Vương quốc kẹo ngọt',dot:'#ff5fa2',sky:['#8a7ce0','#ffc6de'],
   grass:[0x9ee8c4,0xaef0d0,0x8fdfb8],lip:0xff8fc0,dirt:0x9a5a38,rocks:[0x8a4a2e,0x6f3a26,0xb06a3c,0xe8b06a,0xf6c8d8],crystal:0xff6ad8,
   build(){
    const b=NOW,CANDY=[0xff4f81,0xffd23e,0x4fd0ff,0x8ee04a,0xb678ff,0xff8a2a];
    pondFall(2.6,{r:2.2,c1:0x6e3418,c2:0xb8723c,foam:0xd9a06a,stones:CANDY,lily:false});
    for(let i=0;i<7;i++){const a=rnd(0,TAU);b.ball(Math.cos(2.6)*(X.edge(2.6)-3.3)+Math.cos(a)*rnd(0,1.4),.13,Math.sin(2.6)*(X.edge(2.6)-3.3)+Math.sin(a)*rnd(0,1.4),.16,0xffffff,{s:[1,.7,1]})}
    /* nhà bánh gừng */
    b.at(-.2,0,-2.6,0,1.2,()=>{
      b.rbox(0,1.15,0,3.2,2.3,2.4,0xc47a3c,{rad:.04});
      gable(0,2.3,0,3.2,1.7,2.4,0xc47a3c,[0xff7ab0,0xffffff,0xff98c2],0xffffff);
      for(let i=0;i<12;i++){b.cyl(-1.5+i*.273,2.25,1.24,.14,.14,.06,0xffffff,12,{r:[PI/2,0,0]})}
      for(let i=0;i<9;i++)for(const x of[-1.58,1.58])b.ball(x,.2+i*.25,1.22,.11,i%2?0xff4f81:0xffffff,{m:'gloss'});
      door(0,1.23,.75,1.15,0x8a3f22);windowAt(-.95,1.2,1.22,.5,.55,{frame:0xffffff,pane:0xffd873});windowAt(.95,1.2,1.22,.5,.55,{frame:0xffffff,pane:0xffd873});
      for(let k=0;k<3;k++)b.torus(0,3.1,1.25,.45-k*.15,.075,k%2?0xffffff:0xff4f81,{m:'gloss'});
      for(let i=0;i<9;i++){const a=i/9*PI;b.ball(Math.cos(a)*.65,1.2+Math.sin(a)*.65,1.34,.09,pick(CANDY),{m:'gloss'})}
      b.cyl(.95,3.7,-.3,.24,.24,1.1,0xfff0d8,14);for(let i=0;i<4;i++)b.torus(.95,3.3+i*.27,-.3,.245,.045,0xff4f81,{r:[PI/2+.25,0,0]});smoke(.95,4.4,-.3,0xffd0e4);
      b.ball(0,4.3,0,.34,0xe8243c,{m:'gloss',d:3});b.beam([0,4.55,0],[.25,5,0],.03,.02,0x5a8a2a,6);
      lamp(0,1.4,2);
    });
    block(-.2,-2.6,2.7);
    const lolli=(x,z,s,c)=>b.at(x,0,z,rnd(-.5,.5),s,()=>{b.cyl(0,1,0,.09,.09,2,0xffffff,10);b.cyl(0,2.6,0,.85,.85,.3,0xffffff,32,{r:[PI/2,0,0],m:'gloss'});
      for(const side of[-.17,.17]){let prev=null;for(let i=0;i<=70;i++){const a=i*.26,r=.02+i/70*.74,p=[Math.cos(a)*r,2.6+Math.sin(a)*r,side];if(prev)b.beam(prev,p,.065,.065,c,6,{m:'gloss'});prev=p}}
      b.torus(0,2.6,0,.85,.15,c,{m:'gloss',seg:40});b.ball(-.15,1.75,.1,.14,c,{s:[1.5,.7,.6]});b.ball(.15,1.75,.1,.14,c,{s:[1.5,.7,.6]})});
    [[-4.4,-2.6,1.45,0xff4f81],[-6.4,-.6,.95,0x4fd0ff],[5.8,-1,1.2,0xffa62a],[3.2,-5.4,1.3,0xb678ff],[-2.6,-5.6,1.1,0x8ee04a],[6.6,2.2,.7,0xff4f81]].forEach(([x,z,s,c])=>{lolli(x,z,s,c);block(x,z,s*.75)});
    const cane=(x,z,s,ry)=>b.at(x,0,z,ry,s,()=>{let prev=[0,0,0];for(let i=1;i<=24;i++){const p=i<=15?[0,i*.12,0]:[.4-Math.cos((i-15)/9*PI)*.4,1.8+Math.sin((i-15)/9*PI)*.4,0];b.beam(prev,p,.12,.12,i%2?0xe8243c:0xffffff,10,{m:'gloss'});b.ball(...p,.12,i%2?0xe8243c:0xffffff,{m:'gloss',d:1});prev=p}});
    for(let i=0;i<4;i++){const z=1+i*1.6;cane(-1.3,z,.95,0);cane(1.7,z,.95,PI);block(-1.3,z,.35);block(1.7,z,.35)}
    path([0,-.3],[.3,9.6],[0xffd0e0,0xfff0a8,0xc8f0ff,0xe4d0ff],.3);
    /* cupcake */
    const cupcake=(x,z,s,c)=>b.at(x,0,z,rnd(0,6),s,()=>{b.cyl(0,.35,0,.55,.4,.7,0xf2b25a,20);for(let i=0;i<18;i++){const a=i/18*TAU;b.beam([Math.cos(a)*.4,0,Math.sin(a)*.4],[Math.cos(a)*.56,.7,Math.sin(a)*.56],.035,.045,0xe09a40,4)}
      for(let k=0;k<4;k++){const r=.52-k*.12;b.torus(0,.76+k*.2,0,r*.72,r*.35,c,{r:[PI/2,0,0]})}b.ball(0,1.55,0,.17,0xe8243c,{m:'gloss'});for(let i=0;i<20;i++){const a=rnd(0,TAU),k=rnd(0,3),r=(.52-k*.12)*.98;b.box(Math.cos(a)*r,.84+k*.2,Math.sin(a)*r,.1,.035,.035,pick(CANDY),{r:[rnd(0,3),rnd(0,3),0]})}});
    cupcake(3.2,1,1.25,0xff9ac4);cupcake(4.6,2.2,.85,0x9adcff);cupcake(5,-3.6,1.5,0xc8a0ff);block(3.2,1,1);block(4.6,2.2,.7);block(5,-3.6,1.2);
    /* donut & kem */
    const donut=(x,y,z,c,rx,ry)=>{b.at(x,y,z,ry,1,()=>b.at(0,0,0,0,1,()=>{b.torus(0,0,0,.5,.25,0xe0a050,{r:[rx,0,0]});const m=new THREE.Matrix4().makeRotationX(rx),n=V(0,0,1).applyMatrix4(m);b.torus(n.x*.09,n.y*.09,n.z*.09,.5,.21,c,{r:[rx,0,0],m:'gloss'});for(let i=0;i<34;i++){const a=rnd(0,TAU),p=V(Math.cos(a)*rnd(.38,.62),Math.sin(a)*rnd(.38,.62),.31).applyMatrix4(m);b.box(p.x,p.y,p.z,.1,.035,.035,pick(CANDY),{r:[rx,0,rnd(0,3)],m:'glow'})}}))};
    donut(2.9,.75,4.2,0xff6aa8,-.25,-.2);donut(4.6,.25,5,0x7a3a1e,-PI/2,0);donut(-2.2,.25,5.4,0x6ad8ff,-PI/2,0);[[2.9,4.2],[4.6,5],[-2.2,5.4]].forEach(([x,z])=>block(x,z,.9));
    const ice=(x,z,s)=>b.at(x,0,z,0,s,()=>{b.cone(0,.8,0,.5,1.6,0xe8aa55,14,{r:[PI,0,0]});for(let i=0;i<8;i++){const a=i/8*TAU;b.beam([0,.05,0],[Math.cos(a)*.5,1.6,Math.sin(a)*.5],.025,.035,0xc4843a,4)}[[1.85,.55,0xff9ac4],[2.45,.46,0xfff0c0],[2.95,.36,0x9ae8c0]].forEach(([y,r,c])=>{b.ball(0,y,0,r,c,{d:3});for(let i=0;i<10;i++){const a=i/10*TAU;b.ball(Math.cos(a)*r*.85,y-r*.45,Math.sin(a)*r*.85,r*.25,c)}});b.ball(0,3.4,0,.15,0xe8243c,{m:'gloss'})});
    [[5.4,-.6+4,0],[-6.6,1.6,.7],[1.4,-6.8,1.3],[6.4,-2.8,.9],[-5.8,-3.8,1]].forEach(([x,z,s])=>{if(s){ice(x,z,s);block(x,z,s*.7)}});
    /* gấu dẻo */
    const bear=(x,z,c,s)=>b.at(x,0,z,rnd(-.6,.6),s,()=>{const o={m:'gloss'};b.ball(0,.55,0,.34,c,{...o,s:[1,1.15,.8]});b.ball(0,1.07,0,.28,c,o);for(const i of[-1,1]){b.ball(i*.2,1.3,0,.11,c,o);b.ball(i*.37,.67,.08,.14,c,o);b.ball(i*.2,.16,.1,.17,c,o);b.ball(i*.09,1.12,.25,.035,0x222228,{d:0})}b.ball(0,1,.27,.1,c,{...o,s:[1,.7,.7]})});
    [[-2.4,1.4,0xe8243c,1],[-3.2,.3,0xffc21f,.8],[2.6,2.6,0x5ac83a,.75],[-4.9,4.6,0xff7a1a,.6]].forEach(([x,z,c,s])=>{bear(x,z,c,s);block(x,z,.55)});
    fence(.2,1.25,0xb06a3c);
    scatter(24,.3,(x,z,i)=>{const c=pick(CANDY);if(i%2){b.add(new THREE.SphereGeometry(rnd(.18,.34),16,8,0,TAU,0,PI/2),c,{p:[x,0,z],m:'gloss'});for(let k=0;k<8;k++)b.ball(x+rnd(-.17,.17),rnd(.12,.28),z+rnd(-.17,.17),.028,0xffffff,{d:0})}else{b.ball(x,.18,z,.18,c,{m:'gloss'});b.torus(x,.18,z,.185,.035,0xffffff,{r:[1,rnd(0,3),0]});for(const s of[-1,1])b.cone(x+s*.27,.18,z,.12,.18,c,8,{r:[0,0,s*PI/2]})}});
    scatter(800,.04,(x,z)=>b.box(x,.04,z,.13,.04,.04,pick(CANDY),{r:[0,rnd(0,3),0]}),false);
    for(let a=0;a<TAU;a+=.14){const r=X.edge(a)+.32;b.ball(Math.cos(a)*r,-.28,Math.sin(a)*r,.11,pick(CANDY),{m:'gloss'})}
    particles(80,CANDY,{size:.24,speed:.5});
    satellites(this,i=>{i%2?cupcake(0,0,.65,pick(CANDY)):lolli(0,0,.45,pick(CANDY))});clouds(0xffc2e0);
   }}
  ];

  /**
   * Dựng hòn đảo 3D tương tác (kéo xoay trên desktop, tự xoay nhẹ, tôn trọng reduced-motion).
   * Trên thiết bị cảm ứng không chiếm vuốt dọc để người dùng vẫn cuộn trang bình thường.
   * Trả về hàm huỷ: dừng animation loop, giải phóng WebGL và lắng nghe resize.
   */
  function mountIsland(canvas, themeId = "quan-an", options = {}) {
  const coarse =
    typeof options.coarsePointer === "boolean"
      ? options.coarsePointer
      : window.matchMedia("(pointer: coarse)").matches;
  const reduced =
    typeof options.reducedMotion === "boolean"
      ? options.reducedMotion
      : window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;
  // Hai lớp: đảo chính ở camera gần (to, xoay 360°), đồ nền xa ở camera riêng
  // khớp hướng nhìn nên luôn nằm trọn khung mà không ép đảo phải nhỏ lại.
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 300);
  const skyScene = new THREE.Scene();
  const skyCamera = new THREE.PerspectiveCamera(30, 1, 1, 400);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.enableZoom = options.enableZoom !== false;
  controls.minDistance = 14;
  controls.maxDistance = 130;
  controls.autoRotateSpeed = options.spin ?? 0.55;
  controls.autoRotate = !reduced;
  controls.enableRotate = !coarse;
  canvas.style.touchAction = coarse ? "pan-y" : "none";

  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x8a6a58, 1.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.3);
  sun.position.set(12, 20, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9db8ff, 0.6);
  fill.position.set(-14, 4, -6);
  scene.add(fill);
  const skyHemi = new THREE.HemisphereLight(0xdff0ff, 0x8a6a58, 1.8);
  skyScene.add(skyHemi);
  const skySun = new THREE.DirectionalLight(0xfff0d8, 2.3);
  skySun.position.copy(sun.position);
  skyScene.add(skySun);
  const skyFill = new THREE.DirectionalLight(0x9db8ff, 0.6);
  skyFill.position.copy(fill.position);
  skyScene.add(skyFill);
  const lamps = [0, 1, 2, 3].map(() => {
    const l = new THREE.PointLight(0xffb45a, 0, 9, 1.6);
    scene.add(l);
    return l;
  });

  const seed = options.seed || 7;
  let interacted = false;
  const FOCUS = new THREE.Vector3(0, -0.9, 0);
  controls.target.copy(FOCUS);
  // Không khóa góc dọc: xoay tự do 360° như trước (kể cả nhìn từ dưới đáy đảo).
  controls.minPolarAngle = 0;
  controls.maxPolarAngle = Math.PI;

  let islandRadius = 12, skyRadius = 20;
  /** Đo bán kính thật theo đỉnh hình học (không dùng đường chéo của Box3 vốn phóng
      đại đảo đĩa thành khối lập phương) để camera đảo giữ được kích thước lớn nhất
      có thể mà vẫn chứa trọn mọi góc xoay 360°. */
  const fitRadius = () => {
    if (!X) return;
    const v = new THREE.Vector3();
    const measure = (root) => {
      let maxR = 0;
      root.traverse((o) => {
        if (!o.isMesh && !o.isSprite) return;
        if (o.isInstancedMesh) return;
        if (o.isMesh && o.geometry?.attributes?.position) {
          const pos = o.geometry.attributes.position, m = o.matrixWorld;
          for (let i = 0; i < pos.count; i++) {
            const d = v.fromBufferAttribute(pos, i).applyMatrix4(m).distanceTo(FOCUS);
            if (d > maxR) maxR = d;
          }
        } else {
          const sph = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere());
          maxR = Math.max(maxR, sph.radius + sph.center.distanceTo(FOCUS));
        }
      });
      return maxR;
    };
    let rIsl = 0, rSky = 0;
    for (const t of [0, 1.7, 3.4, 5.1]) {
      for (const f of X.anim) f(t, 0);
      X.root.updateMatrixWorld(true);
      X.skyRoot.updateMatrixWorld(true);
      rIsl = Math.max(rIsl, measure(X.root));
      rSky = Math.max(rSky, measure(X.skyRoot));
    }
    islandRadius = rIsl;
    skyRadius = rSky;
    canvas.dataset.fit = `${rIsl.toFixed(1)}/${rSky.toFixed(1)}`;
    for (const f of X.anim) f(0, 0);
  };
  /** Camera nền khớp hướng nhìn với camera đảo nhưng đứng xa hơn theo đúng
      bán kính lớp nền → mây/trăng/vệ tinh xoay cùng góc nhìn mà không cạnh nào cắt. */
  const syncSkyCamera = () => {
    const tanV = Math.tan(THREE.MathUtils.degToRad(skyCamera.fov / 2));
    const tanMin = Math.min(tanV, tanV * camera.aspect);
    const sinMin = tanMin / Math.sqrt(1 + tanMin * tanMin);
    const dSky = Math.max(60, (skyRadius * 1.04) / sinMin);
    skyCamera.aspect = camera.aspect;
    skyCamera.updateProjectionMatrix();
    skyCamera.up.copy(camera.up);
    skyCamera.position.copy(camera.position).sub(FOCUS).normalize().multiplyScalar(dSky).add(FOCUS);
    skyCamera.lookAt(FOCUS);
  };
  const frame = () => {
    const w = canvas.clientWidth || 600;
    const h = canvas.clientHeight || 450;
    const a = w / h;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const tanMin = Math.min(tanV, tanV * a);
    const sinMin = tanMin / Math.sqrt(1 + tanMin * tanMin);
    const base = Math.max(11.8 / tanV, (a < 0.8 ? 10.4 : 14.6) / (tanV * a)) + 4;
    const d = Math.max(base, (islandRadius * 1.01) / sinMin) * (options.zoom ?? 1);
    camera.position.set(0.16, 0.36, 0.92).normalize().multiplyScalar(d);
    controls.target.copy(FOCUS);
    controls.update();
    syncSkyCamera();
  };
  const renderBoth = () => {
    renderer.clear();
    renderer.render(skyScene, skyCamera);
    renderer.clearDepth();
    renderer.render(scene, camera);
  };
  const resize = () => {
    const w = canvas.clientWidth || 600;
    const h = canvas.clientHeight || 450;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!interacted) frame();
    else syncSkyCamera();
  };
  controls.addEventListener("start", () => { interacted = true; });

  const disposeIsland = () => {
    if (!X) return;
    for (const [sc, root] of [[scene, X.root], [skyScene, X.skyRoot]]) {
      sc.remove(root);
      root.traverse((o) => {
        o.geometry?.dispose();
        if (o.material && !Object.values(MATS).includes(o.material)) o.material.dispose();
      });
    }
    X = null;
  };
  const load = (id) => {
    const th = THEMES.find((t) => t.id === id) || THEMES[0];
    disposeIsland();
    RNG = mulberry(seed * 1009 + THEMES.indexOf(th) * 77);
    X = { bag: new Bag(), root: new THREE.Group(), skyRoot: new THREE.Group(), anim: [], blocks: [], glows: [], lights: [], waters: [] };
    X.edge = mkEdge(9);
    base(th, X.edge);
    th.build();
    IN_SKY = false;
    X.root.add(X.bag.build());
    fitRadius();
    scene.add(X.root);
    skyScene.add(X.skyRoot);
    const n = !!th.night;
    hemi.color.set(n ? 0x8fa6ff : 0xe4f2ff);
    hemi.groundColor.set(n ? 0x2a2240 : 0x9a7862);
    hemi.intensity = n ? 0.95 : 1.75;
    sun.color.set(n ? 0x9fb8ff : 0xfff0d6);
    sun.intensity = n ? 0.85 : 2.25;
    fill.intensity = n ? 0.45 : 0.55;
    skyHemi.color.copy(hemi.color);
    skyHemi.groundColor.copy(hemi.groundColor);
    skyHemi.intensity = hemi.intensity;
    skySun.color.copy(sun.color);
    skySun.intensity = sun.intensity;
    skyFill.intensity = fill.intensity;
    X.glows.forEach((s) => { s.material.opacity = n ? 0.8 : s.userData.day; });
    lamps.forEach((l, i) => {
      const q = X.lights[i];
      l.intensity = q && n ? (th.id === "phep-thuat" ? 7 : 13) : 0;
      if (q) { l.position.copy(q[0]); l.color.set(q[1]); }
    });
    X.waters.forEach((m) => { m.uniforms.dim.value = n ? 0.55 : 1; });
  };

  load(themeId);
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // Tối ưu vòng lặp render:
  // - Dừng hẳn setAnimationLoop khi canvas ngoài viewport hoặc tab bị ẩn.
  // - Reduced-motion: không chạy loop; vẽ một khung tĩnh và chỉ vẽ lại khi OrbitControls đổi.
  const startedAt = performance.now();
  let running = false;
  let inView = true;
  let pageVisible = document.visibilityState !== "hidden";
  let io = null;
  let onVisibility = null;
  let onControlsChange = null;

  const tick = () => {
    const t = (performance.now() - startedAt) / 1000;
    if (X) for (const f of X.anim) f(t, 0);
    controls.update();
    syncSkyCamera();
    renderBoth();
  };

  const syncLoop = () => {
    const shouldRun = inView && pageVisible && !reduced;
    if (shouldRun && !running) {
      running = true;
      renderer.setAnimationLoop(tick);
    } else if (!shouldRun && running) {
      running = false;
      renderer.setAnimationLoop(null);
    }
  };

  if (reduced) {
    controls.autoRotate = false;
    controls.enableDamping = false;
    if (X) for (const f of X.anim) f(0, 0);
    syncSkyCamera();
    renderBoth();
    onControlsChange = () => {
      if (X) for (const f of X.anim) f(0, 0);
      syncSkyCamera();
      renderBoth();
    };
    controls.addEventListener("change", onControlsChange);
  } else {
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          syncLoop();
        },
        { threshold: 0 },
      );
      io.observe(canvas);
    }
    onVisibility = () => {
      pageVisible = document.visibilityState !== "hidden";
      syncLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    syncLoop();
  }

  return () => {
    renderer.setAnimationLoop(null);
    running = false;
    io?.disconnect();
    if (onVisibility) document.removeEventListener("visibilitychange", onVisibility);
    if (onControlsChange) controls.removeEventListener("change", onControlsChange);
    ro.disconnect();
    controls.dispose();
    disposeIsland();
    renderer.dispose();
  };
  }

  return { mountIsland, THEMES };
}
