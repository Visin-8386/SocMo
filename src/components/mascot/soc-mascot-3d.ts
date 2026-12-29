/* eslint-disable @typescript-eslint/ban-ts-comment, prefer-const, @typescript-eslint/no-unused-vars -- mã nguồn engine được bảo toàn nguyên trạng từ bản gốc */
// @ts-nocheck
/* Sóc Dẻ 3D — engine mascot dựng bằng Three.js thuần (fur-shell, tự tối ưu FPS,
   tự pause khi ra khỏi viewport, hỗ trợ prefers-reduced-motion).
   File gốc: soc-mascot-3d.js (bản standalone nạp qua CDN). Bản này bundle cùng
   ứng dụng qua npm `three` để không phát sinh request ra bên thứ ba lúc chạy.
   Đây là mã nguồn được bảo toàn nguyên trạng từ bản gốc nên tắt type-check cục bộ.
   <soc-mascot-3d size="360"></soc-mascot-3d>
   API: el.play('idle'|'wave'|'jump'|'read'|'idea'|'love'|'talk'|'sleep')
        el.talk(5)   // nhép miệng 5 giây (bỏ trống số = nhép đến khi gọi stop)
        el.stop()    // ngừng
        el.resetDrag() // đưa sóc về vị trí gốc (xuất hiện khi nhấp đúp)
   Tương tác: kéo để nắm và di chuyển sóc · Shift + kéo / kéo nút phải để xoay
              · nhấp để chơi · nhấp đúp để về vị trí gốc (phát 'socresume') */
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = h => new THREE.Color(h);
const DUR = { idle: Infinity, wave: 2.6, jump: 1.15, read: 5, idea: 2.8, love: 2.4, talk: 4, sleep: Infinity };
const ORANGE = '#F08A35', DARK = '#B9541B', CREAM = '#FFF0D6';
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function mesh(geo, material, parent, pos, scale, rot) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(...pos);
  if (scale) m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  parent.add(m); return m;
}
const ball = (r, material, parent, pos, scale, rot) => mesh(new THREE.SphereGeometry(r, 40, 30), material, parent, pos, scale, rot);
function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
const tube = (pts, r, material, parent) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
  for (const t of [0, 1]) ball(r, material, parent, curve.getPoint(t).toArray());
  return mesh(new THREE.TubeGeometry(curve, 40, r, 10), material, parent);
};

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, metalness: 0, ...o });
const LITE = matchMedia('(pointer: coarse)').matches; // điện thoại dùng ít lớp lông hơn

// Lông mềm: xếp nhiều lớp vỏ mỏng, mỗi lớp chỉ giữ lại các điểm là sợi lông
function furMat(shell, len, density) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uShell: { value: shell }, uLen: { value: len }, uDen: { value: density } });
    sh.vertexShader = 'attribute vec3 furCoord; attribute float furLen; uniform float uShell,uLen; varying vec3 vFur; varying float vLen;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vFur = furCoord; vLen = furLen;
        transformed += objectNormal * (uShell * uLen * furLen);
        transformed.y -= uShell * uShell * uLen * furLen * .45;`);
    sh.fragmentShader = `uniform float uShell,uDen; varying vec3 vFur; varying float vLen;
      float hs(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x), mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x), f.y),
                   mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x), mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x), f.y), f.z); }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float n = vn(vFur * uDen);
        if (uShell > 0.0 && n < mix(.2, .74, uShell)) discard;
        diffuseColor.rgb *= mix(.82, 1.12, uShell) * (.94 + .12 * vn(vFur * uDen * .28));`)
      .replace('#include <opaque_fragment>', `
        float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.5);
        outgoingLight += diffuseColor.rgb * vec3(1.0, .85, .62) * rimF * (.18 + .28 * uShell);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'soc-fur';
  return m;
}
// Phủ lông lên một geometry. info(x,y,z) trả về [màu, độ dài lông]
function coat(geo, info) {
  const p = geo.attributes.position, col = [], len = [];
  for (let i = 0; i < p.count; i++) { const [c, l] = info(p.getX(i), p.getY(i), p.getZ(i)); col.push(c.r, c.g, c.b); len.push(l); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('furLen', new THREE.Float32BufferAttribute(len, 1));
  if (!geo.attributes.furCoord) geo.setAttribute('furCoord', new THREE.Float32BufferAttribute(Array.from(p.array), 3));
  return geo;
}
function furry(geo, parent, { len = .1, density = 46, layers = 18 } = {}) {
  const g = group(parent), n = LITE ? Math.ceil(layers * .6) : layers;
  for (let i = 0; i <= n; i++) { const m = new THREE.Mesh(geo, furMat(i / n, len, density)); m.frustumCulled = false; g.add(m); }
  return g;
}
const lerpC = (a, b, t) => a.clone().lerp(b, t);
const gauss = (d, r) => Math.exp(-(d * d) / (r * r));
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const eyeTex = () => canvasTex(512, g => {
  const circle = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
  circle(256, 256, 256, '#2A1009');
  let gr = g.createRadialGradient(256, 390, 10, 256, 300, 230);
  gr.addColorStop(0, '#FFC25A'); gr.addColorStop(.35, '#B8641F'); gr.addColorStop(.75, '#4A200C'); gr.addColorStop(1, '#2A1009');
  circle(256, 262, 232, gr);
  circle(256, 245, 132, '#140704');
  circle(338, 160, 68, '#fff'); circle(176, 352, 32, '#fff'); circle(228, 398, 14, 'rgba(255,255,255,.85)');
});
const soft = rgb => canvasTex(128, g => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});

function build(scene) {
  const P = {}, root = P.root = group(scene);
  const orange = C('#F47B20'), deep = C('#C24F12'), gold0 = C('#FFA53C'), cream = C('#FFF1D8'), pinkC = C('#FF9C86');
  const ink = mat('#4A1E0E', { roughness: .5 }), frame = mat('#3B2A55', { roughness: .25, metalness: .35 }),
    navy = mat('#2B3A78', { roughness: .55 }), gold = mat('#FFC53D', { roughness: .28, metalness: .55 }),
    red = mat('#E8414B', { roughness: .45 }), cover = mat('#1FA39A', { roughness: .45 }), paper = mat('#FFF8E8'),
    paw = mat('#FFD9B0', { roughness: .8 });

  // Thân hình quả lê
  const body = P.body = group(root);
  const bg = new THREE.SphereGeometry(1, 64, 48), bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), w = 1 - .2 * y;
    bp.setXYZ(i, x * .76 * w, 1.02 + y * .9, z * .68 * w);
  }
  bg.computeVertexNormals();
  furry(coat(bg, (x, y, z) => {
    const belly = z > 0 ? 1 - smooth(.7, 1.12, Math.hypot(x / .54, (y - .98) / .72)) : 0;
    const neck = smooth(1.45, 1.85, y);
    return [lerpC(lerpC(orange, deep, (1 - smooth(.2, .8, y)) * .5 + neck * .45), cream, belly), 1 - .25 * belly];
  }), body, { len: .056, density: 72, layers: 26 });
  for (const s of [-1, 1]) {
    const hip = new THREE.SphereGeometry(.4, 40, 30); hip.scale(.82, .95, 1.05); hip.translate(s * .58, .52, .05);
    furry(coat(hip, (x, y) => [lerpC(deep, orange, smooth(.15, .7, y)), 1]), body, { len: .06, density: 72, layers: 20 });
    const foot = new THREE.SphereGeometry(.28, 40, 30); foot.scale(1, .6, 1.4); foot.translate(s * .48, .17, .55);
    furry(coat(foot, (x, y, z) => [lerpC(orange, cream, smooth(.66, .86, z)), .7]), body, { len: .042, density: 72, layers: 16 });
    for (const t of [-.085, .085]) tube([[s * .48 + t, .29, .86], [s * .48 + t, .22, .965], [s * .48 + t, .11, .975]], .011, ink, body);
  }

  // Đầu: má phính, mõm liền khối
  const head = P.head = group(root, 0, 1.75, .06), h = group(head, 0, .72, 0);
  const hg = new THREE.SphereGeometry(1, 128, 96), hp = hg.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i);
    const cheek = gauss(y + .36, .3), ax = Math.abs(x);
    const muzzle = z > 0 ? gauss(Math.hypot((ax - .15) / 1.15, y + .4), .2) : 0;
    x *= 1.1 * (1 + .15 * cheek); y *= .97; z = z * .95 + muzzle * .15;
    hp.setXYZ(i, x, y, z);
  }
  hg.computeVertexNormals();
  const faceAt = (x, y) => {
    const ax = Math.abs(x);
    const eye = Math.hypot((ax - .4) / .36, (y - .03) / .4), low = Math.hypot(x / .86, (y + .5) / .42);
    return 1 - smooth(.82, 1.14, Math.min(eye, low));
  };
  const headMesh = new THREE.Mesh(hg);
  furry(coat(hg, (x, y, z) => {
    const f = z > .1 ? faceAt(x, y) : 0;
    const blaze = z > 0 ? gauss(x, .1 + .12 * smooth(.3, .9, y)) * smooth(.22, .5, y) : 0;
    let c = lerpC(orange, gold0, smooth(.1, .9, y) * .35);
    c = lerpC(lerpC(c, deep, blaze * .7), cream, f);
    const front = smooth(.45, .8, z) * (1 - smooth(.55, .95, Math.hypot(x, y + .1)));
    const tuft = gauss(y + .4, .2) * smooth(.75, 1.05, Math.abs(x));
    return [c, (1 - .82 * front) + tuft * 1.9];
  }), h, { len: .058, density: 78, layers: 32 });

  // Đặt chi tiết khuôn mặt đúng trên bề mặt đầu
  const ray = new THREE.Raycaster();
  const Z = (x, y) => { ray.set(V(x, y, 4), V(0, 0, -1)); const hit = ray.intersectObject(headMesh)[0]; return hit ? hit.point.z : .4; };
  const on = (x, y, d = .03) => [x, y, Z(x, y) + d];

  // Tai tròn, lông ngắn, không có chỏm
  for (const s of [-1, 1]) {
    const ear = P[s < 0 ? 'earL' : 'earR'] = group(h, s * .68, .68, -.08);
    ear.rotation.z = -s * .4;
    const eg = new THREE.LatheGeometry([...Array(33)].map((_, i) => { const t = i / 32; return new THREE.Vector2(.37 * Math.pow(Math.max(0, Math.cos(t * Math.PI / 2)), .62) * (1 + .18 * Math.sin(t * Math.PI)) + .001, t * .76); }), 48);
    eg.scale(1, 1, .5); eg.computeVertexNormals();
    furry(coat(eg, (x, y, z) => {
      const inner = z > 0 ? 1 - smooth(.65, 1.05, Math.hypot(x / .25, (y - .3) / .31)) : 0;
      return [lerpC(lerpC(orange, deep, smooth(.45, .75, y)), pinkC, inner), 1 - .85 * inner];
    }), ear, { len: .05, density: 76, layers: 18 });
  }

  // Mắt
  P.eyesOpen = group(h); P.eyesHappy = group(h); P.eyesSleep = group(h); P.eyes = []; P.brows = group(h);
  const eg = new THREE.SphereGeometry(.245, 48, 36), ep = eg.attributes.position, uv = eg.attributes.uv;
  for (let i = 0; i < ep.count; i++) uv.setXY(i, ep.getX(i) / .49 + .5, ep.getY(i) / .49 + .5);
  const em = new THREE.MeshBasicMaterial({ map: eyeTex() });
  for (const s of [-1, 1]) {
    const x = s * .42, y = .03, z = Z(x, y) - .035;
    const e = group(P.eyesOpen, x, y, z); e.userData = { x, y }; e.rotation.y = s * .2; P.eyes.push(e);
    mesh(eg, em, e, null, [.94, 1.08, .42]);
    tube([[-.22 * .94, .09, .07], [-.13, .235, .08], [0, .268, .09], [.13, .235, .08], [.22 * .94, .09, .07]], .024, ink, e);
    tube([[s * .2, .15, .07], [s * .26, .2, .05], [s * .3, .27, .03]], .016, ink, e);
    tube([on(x - .18, y - .03, .05), on(x - .1, y + .09, .07), on(x, y + .12, .08), on(x + .1, y + .09, .07), on(x + .18, y - .03, .05)], .03, ink, P.eyesHappy);
    tube([on(x - .18, y + .03, .05), on(x - .1, y - .07, .07), on(x, y - .1, .08), on(x + .1, y - .07, .07), on(x + .18, y + .03, .05)], .026, ink, P.eyesSleep);
    tube([on(s * .29, .49, .06), on(s * .42, .54, .07), on(s * .55, .49, .06)], .028, mat('#B04A12'), P.brows);
  }

  // Mũi, miệng, răng
  ball(.085, mat('#8A2E24', { roughness: .18 }), h, on(0, -.27, .015), [1.3, .85, .8]);
  ball(.022, new THREE.MeshBasicMaterial({ color: '#fff' }), h, on(-.035, -.245, .095));
  for (const s of [-1, 1]) tube([on(0, -.33, .045), on(0, -.42, .025), on(s * .07, -.47, .025), on(s * .15, -.46, .025), on(s * .21, -.41, .025)], .014, ink, h);
  P.mouthOpen = group(h, ...on(0, -.55, .0));
  ball(.11, mat('#8E2430'), P.mouthOpen, [0, 0, -.015], [1.05, .85, .4]);
  ball(.065, mat('#FF7F86'), P.mouthOpen, [0, -.035, .022], [1.1, .6, .4]);
  for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.06, .085, .035), mat('#FFFFFF', { roughness: .2 }), h, on(s * .033, -.505, .03));

  // Má hồng, ria
  const blushM = new THREE.MeshBasicMaterial({ map: soft('255,82,82'), transparent: true, opacity: .5, depthWrite: false });
  const whisk = new THREE.LineBasicMaterial({ color: '#8A4A2A', transparent: true, opacity: .55 });
  for (const s of [-1, 1]) {
    const bl = mesh(new THREE.PlaneGeometry(.38, .25), blushM, h, on(s * .7, -.29, .07));
    bl.lookAt(bl.position.clone().multiplyScalar(2)); bl.renderOrder = 2;
    for (const dy of [0, -.11]) {
      const c = new THREE.QuadraticBezierCurve3(V(...on(s * .55, -.36 + dy * .6, .05)), V(s * 1.05, -.3 + dy, .9), V(s * 1.42, -.36 + dy * 1.7, .62));
      h.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(20)), whisk));
    }
  }

  // Kính tròn gọng mảnh
  const gz = Z(.42, .03) + .25, gl = group(h, 0, .02, gz);
  const glint = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .65, depthWrite: false });
  for (const s of [-1, 1]) {
    const lens = group(gl, s * .43, 0, 0); lens.rotation.y = s * .16;
    mesh(new THREE.TorusGeometry(.335, .024, 20, 96), frame, lens);
    mesh(new THREE.TorusGeometry(.27, .009, 8, 32, .8), glint, lens, null, null, [0, 0, 1.85]);
    tube([[s * .76, .03, -.08], [s * 1.04, .1, -.34], [s * 1.12, .15, -.8]], .019, frame, gl);
  }
  tube([[-.1, .07, .04], [0, .12, .07], [.1, .07, .04]], .019, frame, gl);

  // Nón đầu bếp: vành đứng, thân xếp ly, đỉnh phồng
  const cap = P.cap = group(h, .04, .9, -.02);
  cap.rotation.set(.04, 0, -.12);
  const white = mat('#FFFFFF', { roughness: .78, emissive: '#5E5A66', emissiveIntensity: .32 });
  const seam = mat('#D9D5E2', { roughness: .8 });
  mesh(new THREE.CylinderGeometry(.47, .49, .3, 96, 1, true), white, cap, [0, .08, 0]);
  for (const [y, r] of [[-.07, .49], [.23, .47]]) mesh(new THREE.TorusGeometry(r, .018, 12, 128), seam, cap, [0, y, 0], null, [Math.PI / 2, 0, 0]);
  const pleat = new THREE.CylinderGeometry(1, 1, 1, 192, 24, true), pp = pleat.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i), z = pp.getZ(i), t = pp.getY(i) + .5, a = Math.atan2(z, x);
    const r = (.455 + .17 * t * t) * (1 + .045 * Math.abs(Math.sin(a * 8)) * Math.sin(t * Math.PI * .9));
    pp.setXYZ(i, Math.cos(a) * r, .23 + t * .38, Math.sin(a) * r);
  }
  pleat.computeVertexNormals(); mesh(pleat, white, cap);
  const puff = new THREE.SphereGeometry(1, 160, 96), q = puff.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x);
    const k = 1 + .11 * Math.pow(Math.abs(Math.sin(a * 4)), .6) * (1 - y * y);
    q.setXYZ(i, x * .65 * k, y * (y > 0 ? .34 : .17), z * .65 * k);
  }
  puff.computeVertexNormals(); mesh(puff, white, cap, [0, .66, 0]);
  white.side = THREE.DoubleSide;

  // Nơ bo tròn
  const bow = group(root, 0, 1.68, .76);
  const wing = new THREE.Shape(); wing.moveTo(0, .03); wing.bezierCurveTo(.14, .2, .34, .18, .32, 0); wing.bezierCurveTo(.34, -.18, .14, -.2, 0, -.03);
  const wg = new THREE.ExtrudeGeometry(wing, { depth: .05, bevelSize: .025, bevelThickness: .035, bevelSegments: 5, curveSegments: 24 });
  for (const s of [-1, 1]) mesh(wg, red, bow, [0, 0, 0], [s, 1, 1], [0, s * .2, 0]).material.side = THREE.DoubleSide;
  ball(.08, red, bow, [0, 0, .08], [1, 1.05, .8]);

  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .07 : .15; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(star, { depth: .012, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 });
  const slab = (w, hh, d, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -hh / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + hh - r); s.quadraticCurveTo(x + w, y + hh, x + w - r, y + hh);
    s.lineTo(x + r, y + hh); s.quadraticCurveTo(x, y + hh, x, y + hh - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 }); g.translate(0, 0, -d / 2); return g;
  };
  // Sách đóng
  const book = P.book = group(root, 0, 1.06, .92); book.userData.y = 1.06;
  book.rotation.x = -.08;
  mesh(slab(.54, .62, .1, .03), paper, book, [.025, 0, 0]);
  for (const z of [-.07, .07]) mesh(slab(.58, .68, .012, .07), cover, book, [0, 0, z]);
  mesh(new THREE.CylinderGeometry(.085, .085, .66, 24), cover, book, [-.27, 0, 0], [.55, 1, 1]);
  mesh(sg, gold, book, [.02, 0, .09]);

  // Sách mở
  const ob = P.bookOpen = group(root, 0, 1.08, 1.02);
  ob.rotation.x = .3;
  for (const s of [-1, 1]) {
    const half = group(ob); half.rotation.y = s * .28;
    mesh(slab(.52, .66, .016, .05), cover, half, [s * .26, 0, .04]);
    mesh(slab(.46, .6, .03, .02), paper, half, [s * .245, .015, 0]);
    if (s > 0) mesh(sg, gold, half, [.27, 0, .065], [.9, .9, 1]);
    for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(.34, .018, .004), mat('#C4A171'), half, [s * .25, .2 - i * .095, -.032]);
  }
  P.page = group(ob, 0, .015, -.04);
  mesh(new THREE.BoxGeometry(.45, .58, .006), paper, P.page, [.23, 0, 0]);

  // Tay thon, bàn tay có ngón
  const ag = new THREE.LatheGeometry([[.001, -.14], [.12, -.11], [.19, 0], [.18, .18], [.145, .4], [.12, .56], [.09, .66], [.001, .69]].map(a => new THREE.Vector2(...a)), 40);
  coat(ag, (x, y) => [lerpC(deep, gold0, smooth(.05, .65, y)), .7]);
  for (const s of [-1, 1]) {
    const arm = P[s < 0 ? 'armL' : 'armR'] = group(root, s * .6, 1.45, .36);
    furry(ag, arm, { len: .045, density: 76, layers: 16 });
    const hand = group(arm, 0, .67, 0);
    ball(.13, paw, hand, null, [1, .95, .8]);
    for (const x of [-.075, 0, .075]) ball(.05, paw, hand, [x, .11 - Math.abs(x) * .3, .02], [.85, 1.15, .85]);
    ball(.045, paw, hand, [-s * .12, .02, .03]);
  }

  // Đuôi lớn, xù, cuộn mềm
  const N = 90, M = 56, tg = new THREE.BufferGeometry(), col = [], idx = [], fc = [], fl = [];
  const ANG = [0, 40, 78, 98, 90, 52, -4, -58], RAD = [.18, .38, .58, .73, .8, .73, .57, .36];
  const at = (arr, t) => { const x = t * (arr.length - 1), i = Math.min(x | 0, arr.length - 2), f = x - i,
    p0 = arr[Math.max(i - 1, 0)], p1 = arr[i], p2 = arr[i + 1], p3 = arr[Math.min(i + 2, arr.length - 1)];
    return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
  const c = new THREE.Color();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const t = i / N, a = j / M * Math.PI * 2;
    c.copy(deep).lerp(orange, smooth(0, .4, t)).lerp(gold0, smooth(.4, .85, t))
      .lerp(cream, Math.max(smooth(.82, 1, t) * .85, smooth(.72, 1, Math.abs(Math.cos(a))) * (Math.cos(a) > 0 ? .5 : .12) * smooth(.15, .5, t)));
    col.push(c.r, c.g, c.b); fl.push(.35 + .65 * smooth(.02, .35, t));
    fc.push(t * 3.6, Math.cos(a) * at(RAD, t), Math.sin(a) * at(RAD, t));
    if (i < N && j < M) { const k = i * (M + 1) + j, n = k + M + 1; idx.push(k, k + 1, n, k + 1, n + 1, n); }
  }
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3));
  tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  tg.setAttribute('furLen', new THREE.Float32BufferAttribute(fl, 1));
  tg.setAttribute('furCoord', new THREE.Float32BufferAttribute(fc, 3));
  tg.setIndex(idx);
  furry(tg, root, { len: .135, density: 56, layers: 34 });
  P.tail = (time, bend, speed) => {
    const pos = tg.attributes.position; let x = .68, y = .45, z = -.62, k = 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N, a = (at(ANG, t) - Math.sin(time * speed - t * 3.2) * 8 * t - bend * t * t) * Math.PI / 180;
      const end = t > .8 ? Math.max(.07, Math.sqrt(Math.max(0, 1 - ((t - .8) / .2) ** 2))) : 1, r = at(RAD, t) * end;
      for (let j = 0; j <= M; j++) {
        const b = j / M * Math.PI * 2;
        pos.setXYZ(k++, x - Math.sin(a) * Math.cos(b) * r, y + Math.cos(a) * Math.cos(b) * r, z + Math.sin(b) * r * .8);
      }
      x += Math.cos(a) * 3.6 / N; y += Math.sin(a) * 3.6 / N; z -= .25 / N;
    }
    pos.needsUpdate = true; tg.computeVertexNormals();
  };

  // Bóng đổ mềm dưới chân
  const sh = P.shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2), new THREE.MeshBasicMaterial({ map: soft('90,45,30'), transparent: true, opacity: .42, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(.25, .01, 0); scene.add(sh);

  // Bóng đèn
  const bulb = P.bulb = group(scene, 1.45, 3.75, .5);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft('255,214,60'), transparent: true, depthWrite: false })); glow.scale.set(1.5, 1.5, 1); bulb.add(glow);
  ball(.25, mat('#FFE45C', { emissive: '#FFC21A', emissiveIntensity: .8, roughness: .2 }), bulb, [0, .08, 0]);
  mesh(new THREE.CylinderGeometry(.12, .1, .2, 24), mat('#9AA4BD', { metalness: .6, roughness: .3 }), bulb, [0, -.23, 0]);
  return P;
}

function icon(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 54px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = kind === 'z' ? '#8A6BD1' : '#FF5D7A'; g.fillText(kind === 'z' ? 'z' : '♥', 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false });
}

class SocMascot3D extends HTMLElement {
  connectedCallback() {
    if (this.renderer) return this.start();
    const size = +this.getAttribute('size') || 360;
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{display:inline-block;width:${size}px;max-width:100%;aspect-ratio:1;cursor:grab;touch-action:pan-y;user-select:none;transition:scale .18s ease,filter .18s ease,rotate .2s ease}
      :host([data-dragging]){cursor:grabbing;scale:1.07;filter:drop-shadow(0 22px 26px rgba(87,60,30,.38))}
      @keyframes soc-land{0%{scale:1.07}45%{scale:.93}100%{scale:1}}
      :host([data-landed]){animation:soc-land .34s ease-out}
      canvas{display:block;width:100%!important;height:100%!important}</style>`;
    try { this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { this.shadowRoot.innerHTML += '<p>Trình duyệt này không hỗ trợ 3D.</p>'; return; }
    const R = this.renderer;
    this.ratio = LITE ? Math.min(devicePixelRatio, 2.5) : Math.min(Math.max(devicePixelRatio * 1.5, 2), 3);
    R.setPixelRatio(this.ratio); this.slow = { n: 0, t: 0 }; 
    this.shadowRoot.appendChild(R.domElement);
    const S = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(31, 1, .1, 50);
    this.camera.position.set(0, 2.9, 10); this.camera.lookAt(0, 2.15, 0);
    S.add(new THREE.HemisphereLight('#FFFFFF', '#E3A98C', 2.15));
    const key = new THREE.DirectionalLight('#FFF0DC', 1.7); key.position.set(-3, 4, 5); S.add(key);
    const rim = new THREE.DirectionalLight('#FFD9A8', 2.2); rim.position.set(4, 4, -4); S.add(rim);
    const rim2 = new THREE.DirectionalLight('#B9D8FF', 1.2); rim2.position.set(-5, 2, -3); S.add(rim2);
    this.P = build(S);
    this.icons = { z: icon('z'), heart: icon('heart') };
    this.state = 'idle'; this.t0 = this.time = 0; this.lastActive = 0; this.parts = []; this.springs = {};
    this.look = { x: 0, y: 0, tx: 0, ty: 0 }; this.yaw = 0; this.blinkAt = -9; this.nextBlink = 2; this.clicks = 0;
    this.dragOffset = { x: 0, y: 0 }; this.lastDropAt = 0; this.suppressMenuUntil = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .25 : 1;
    this.tabIndex = 0;
    // Lắng nghe trên window thay vì chỉ trên host: vẫn kéo được khi capture thất bại
    // hoặc con trỏ đi ra ngoài khung sóc, và chỉ xử lý đúng pointerId đang giữ.
    const onWinMove = e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return;
      const r = this.getBoundingClientRect();
      const w = this.clientWidth || r.width, h = this.clientHeight || r.height;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      if (Math.hypot(dx, dy) <= 5) return;
      if (!d.moved) {
        d.moved = true; this.dataset.dragging = 'true'; delete this.dataset.landed;
        this.style.transition = 'none';
        // Bạn đồng hành gộp phần bù cũ vào khung bao trong sự kiện này (cùng khung hình);
        // nếu không có bạn đồng hành (bản standalone) thì cứ cộng dồn phần bù như cũ.
        const start = { folded: false };
        this.dispatchEvent(new CustomEvent('socdragstart', { bubbles: true, detail: start }));
        if (start.folded) { d.ox = 0; d.oy = 0; }
      }
      if (d.rotate) { this.yaw += dx * .012; return; }
      // Đo lại gốc mỗi lần di chuyển: chịu được đổi tỉ lệ (0.78 -> 1), resize hay giật khung bao.
      // 1.15 khoảng dự phòng cho scale 1.07 + nghiêng tối đa 10 độ lúc nhấc.
      const baseLeft = r.left - this.dragOffset.x, baseTop = r.top - this.dragOffset.y;
      const bw = w * 1.15, bh = h * 1.15;
      const ox = Math.max(12 - baseLeft, Math.min(innerWidth - 12 - baseLeft - bw, this.dragOffset.x + dx));
      const oy = Math.max(68 - baseTop, Math.min(innerHeight - 8 - baseTop - bh, this.dragOffset.y + dy));
      this.dragOffset = { x: ox, y: oy }; this.applyDragOffset();
      this.style.rotate = `${Math.max(-10, Math.min(10, dx * .05))}deg`;
    };
    const onWinUp = e => { if (this.drag?.id === e.pointerId) endDrag(false); };
    const onWinCancel = e => { if (this.drag?.id === e.pointerId) endDrag(true); };
    this.addEventListener('pointerdown', e => {
      if (this.drag || (e.button !== 0 && e.button !== 2)) return;
      const rotate = e.shiftKey || e.button === 2;
      this.drag = {
        id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.yaw,
        ox: this.dragOffset.x, oy: this.dragOffset.y, rotate, moved: false,
      };
      if (rotate) this.suppressMenuUntil = Number.MAX_SAFE_INTEGER;
      try { this.setPointerCapture(e.pointerId); } catch { /* pointer tổng hợp/WebView không có active pointer */ }
      window.addEventListener('pointermove', onWinMove);
      window.addEventListener('pointerup', onWinUp);
      window.addEventListener('pointercancel', onWinCancel);
    });
    const endDrag = cancelled => {
      const d = this.drag; if (!d) return;
      this.drag = null;
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
      if (d.rotate) {
        window.setTimeout(() => { this.suppressMenuUntil = 0; }, 200);
        if (d.moved) {
          delete this.dataset.dragging;
          this.style.transition = 'scale .2s ease,filter .2s ease,rotate .2s ease';
          this.dispatchEvent(new CustomEvent('socdragcancel', { bubbles: true, detail: { ...this.dragOffset } }));
        } else if (!cancelled) this.next();
        return;
      }
      if (d.moved) {
        this.style.transition = 'scale .2s ease,filter .2s ease,rotate .2s ease';
        delete this.dataset.dragging;
        this.style.rotate = '';
        if (cancelled) {
          // Bị ngắt (cuộn cảm ứng, mất capture...): trả sóc về phần bù cũ và báo lại
          // đúng phần bù để bạn đồng hành không bị lệch khi nhảy tiếp.
          this.dragOffset = { x: d.ox, y: d.oy }; this.applyDragOffset();
          this.dispatchEvent(new CustomEvent('socdragcancel', { bubbles: true, detail: { ...this.dragOffset } }));
        } else {
          this.dataset.landed = 'true';
          window.setTimeout(() => delete this.dataset.landed, 360);
          this.lastDropAt = performance.now();
          this.dispatchEvent(new CustomEvent('socdrop', { bubbles: true, detail: { ...this.dragOffset } }));
        }
      } else if (!cancelled) this.next();
    };
    this.endDrag = endDrag;
    this.addEventListener('contextmenu', e => {
      if (this.drag?.rotate || performance.now() < this.suppressMenuUntil) {
        e.preventDefault(); this.suppressMenuUntil = 0;
      }
    });
    this.addEventListener('dblclick', e => {
      e.stopPropagation();
      if (performance.now() - this.lastDropAt < 280) return;
      this.resetDrag();
      this.dispatchEvent(new CustomEvent('socresume', { bubbles: true }));
    });
    this.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.next(); } });
    this.start();
  }
  next() { this.play(this.state === 'sleep' ? 'wave' : ['talk', 'jump', 'idea', 'wave', 'read', 'love'][this.clicks++ % 6]); }
  start() {
    this.onMove = e => {
      const r = this.getBoundingClientRect();
      this.look.tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 320));
      this.look.ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * .4) / 320));
      this.lastActive = this.time;
      if (this.state === 'sleep' && !this.forced) this.play('idle');
    };
    addEventListener('pointermove', this.onMove, { passive: true });
    this.ro = new ResizeObserver(() => { const w = this.clientWidth || 300; this.renderer.setSize(w, w, false); }); this.ro.observe(this);
    this.visible = true;
    this.io = new IntersectionObserver(([e]) => this.visible = e.isIntersecting); this.io.observe(this);
    let last = performance.now();
    this.renderer.setAnimationLoop(ms => { const dt = Math.min(.05, Math.max(0, (ms - last) / 1000)); last = ms; if (!this.visible) return;
      this.frame(dt);
      // Đo tốc độ: dưới ~35 khung/giây thì giảm dần độ phân giải
      const m = this.slow; m.n++; m.t += dt;
      if (m.n >= 90) {
        if (m.t / m.n > 1 / 35 && this.ratio > 1.25) { this.ratio -= .25; this.renderer.setPixelRatio(this.ratio); const w = this.clientWidth || 300; this.renderer.setSize(w, w, false); }
        m.n = m.t = 0;
      } });
  }
  disconnectedCallback() {
    if (!this.renderer) return;
    this.endDrag?.(true);
    this.renderer.setAnimationLoop(null); removeEventListener('pointermove', this.onMove); this.ro.disconnect(); this.io.disconnect();
  }
  // Dùng thuộc tính `translate` riêng (đứng trước rotate/scale trong chuỗi biến đổi)
  // để nghiêng/phóng to quanh tâm hiện tại của sóc, không quanh vị trí gốc.
  applyDragOffset() { this.style.translate = `${this.dragOffset.x}px ${this.dragOffset.y}px`; }
  foldDragOffset() { this.dragOffset = { x: 0, y: 0 }; this.applyDragOffset(); }
  // Gộp phần bù kéo vào vị trí của khung chứa mà không đổi hình ảnh thấy được
  // (dùng ngay trước khi khung chứa nhảy đi chỗ khác).
  clearDragOffset() {
    this.dragOffset = { x: 0, y: 0 };
    delete this.dataset.dragging; delete this.dataset.landed;
    this.style.transition = ''; this.style.rotate = '';
    this.applyDragOffset();
  }
  resetDrag() {
    this.clearDragOffset(); this.yaw = 0;
  }
  cancelDrag() { this.endDrag?.(true); }
  talk(seconds = Infinity) { this.play('talk'); this.talkFor = seconds; }
  stop() { if (this.state === 'talk') this.play('idle'); }
  play(name) {
    if (!this.P || !(name in DUR)) return;
    this.talkFor = DUR.talk; this.state = name; this.t0 = this.time; this.lastActive = this.time; this.forced = name === 'sleep'; this.emitted = 0;
    this.dispatchEvent(new CustomEvent('statechange', { detail: name, bubbles: true }));
  }
  emit(kind, x, y) {
    const s = new THREE.Sprite(this.icons[kind].clone()); s.position.set(x, y, 1); this.scene.add(s);
    this.parts.push({ s, kind, x, age: 0 });
  }
  spring(key, target, dt) {
    const c = this.springs[key] || (this.springs[key] = { v: target, d: 0 });
    c.d += ((target - c.v) * 150 - c.d * 17) * dt; c.v += c.d * dt; return c.v;
  }
  frame(dt) {
    this.time += dt;
    const T = this.time, P = this.P;
    if (T - this.t0 > (this.state === 'talk' ? this.talkFor : DUR[this.state])) this.play('idle');
    if (this.state === 'talk') this.lastActive = T;
    if (this.state === 'idle' && T - this.lastActive > 28) { this.state = 'sleep'; this.t0 = T; this.emitted = 0; }
    const s = this.state, u = T - this.t0, calm = this.calm;
    // Hướng tay (bên phải; tay trái lấy đối xứng theo trục X)
    const hold = [-.3, -.6, .74];
    let L = hold, R = hold, hx = 0, hz = 0, lift = 0, sq = 0, eyes = 'open', open = false, speed = 2.2, bend = 0;
    if (s === 'wave') { const w = Math.sin(u * 11) * .38; R = [.85 + w, .55 - w * .6, .62]; hz = -.12; open = true; speed = 5; }
    if (s === 'jump') {
      if (u < .22) sq = Math.sin(u / .22 * Math.PI / 2) * .14;
      else if (u < .82) { const a = (u - .22) / .6; lift = Math.sin(a * Math.PI) * .5 * calm; sq = -.08 * Math.cos(a * Math.PI) ** 2; bend = Math.cos(a * Math.PI) * 28; }
      else sq = Math.sin((u - .82) / .33 * Math.PI) * .11;
      eyes = 'happy'; open = true;
    }
    if (s === 'read') { L = R = [-.12, -.55, .83]; hx = .14; hz = Math.sin(u * 1.3) * .03; }
    if (s === 'idea') { R = [.75, .65, .4]; hz = .1; hx = -.08; open = true; eyes = u > .9 ? 'happy' : 'open'; speed = 5; }
    if (s === 'love') { hz = Math.sin(u * 4) * .15; eyes = 'happy'; open = true; speed = 6;
      if (u * 4 > this.emitted) { this.emitted = Math.floor(u * 4) + 1; this.emit('heart', (Math.random() - .5) * 2.4, 3.2); } }
    if (s === 'sleep') { hx = .16; hz = .17; eyes = 'sleep'; speed = .9; bend = 16;
      if (u / 1.1 > this.emitted) { this.emitted = Math.floor(u / 1.1) + 1; this.emit('z', .9, 3.3); } }

    // Nhịp nhép miệng theo âm tiết, thỉnh thoảng ngậm lại như ngắt câu
    let mouth = 0;
    if (s === 'talk') {
      const pause = Math.sin(u * 2.3) < -.82 ? 0 : 1;
      mouth = Math.abs(Math.sin(u * 12)) * (.55 + .45 * Math.sin(u * 4.7) ** 2) * pause;
      hx = Math.sin(u * 5) * .035; hz = Math.sin(u * 1.7) * .06;
    }

    const S = (k, v) => this.spring(k, v, dt);
    const lk = this.look, f = Math.min(1, dt * 7), awake = s !== 'sleep' && s !== 'read';
    lk.x += ((awake ? lk.tx : 0) - lk.x) * f; lk.y += ((awake ? lk.ty : 0) - lk.y) * f;
    const br = Math.sin(T * (s === 'sleep' ? 1.6 : 2.6)) * calm;

    P.root.rotation.y += (this.yaw - P.root.rotation.y) * Math.min(1, dt * 10);
    P.root.position.y = lift; P.root.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6);
    P.body.scale.set(1 - br * .006, 1 + br * .012, 1 + br * .012);
    P.head.position.y = 1.75 + br * .025;
    P.head.rotation.set(S('hx', hx) + lk.y * .22, lk.x * .45, S('hz', hz));

    const up = V(0, 1, 0);
    for (const [arm, d, side, key] of [[P.armR, R, 1, 'r'], [P.armL, L, -1, 'l']]) {
      const dir = V(S(key + 'x', d[0]) * side, S(key + 'y', d[1]), S(key + 'z', d[2])).normalize();
      arm.quaternion.setFromUnitVectors(up, dir);
      arm.scale.y = S(key + 'l', side > 0 && (s === 'wave' || s === 'idea') ? 1.4 : 1);
    }

    if (T > this.nextBlink) { this.blinkAt = T; this.nextBlink = T + 2 + Math.random() * 3; }
    const blink = T - this.blinkAt < .16 ? Math.max(.08, Math.abs((T - this.blinkAt) / .08 - 1)) : 1;
    const reading = s === 'read';
    P.eyes.forEach(e => {
      e.scale.y = blink;
      e.position.x = e.userData.x + (reading ? Math.sin(u * 2.4) * .045 : lk.x * .035);
      e.position.y = e.userData.y + (reading ? -.035 : -lk.y * .025);
    });
    P.eyesOpen.visible = eyes === 'open'; P.eyesHappy.visible = eyes === 'happy'; P.eyesSleep.visible = eyes === 'sleep';
    P.mouthOpen.visible = s === 'talk' ? mouth > .08 : open;
    P.mouthOpen.scale.set(s === 'talk' ? 1.3 : 1, s === 'talk' ? .45 + mouth * 1.5 : 1, 1);
    P.brows.position.y = s === 'wave' || s === 'jump' || s === 'idea' ? .05 : 0;
    const tw = Math.max(0, Math.sin(T * 1.3) - .93) * Math.sin(T * 45) * 1.6;
    P.earL.rotation.z = .4 + tw - br * .02; P.earR.rotation.z = -.4 + br * .02;
    P.cap.rotation.z = -.12 + Math.sin(T * 2.2) * .012 * calm - P.head.rotation.z * .15;
    P.book.visible = !reading; P.bookOpen.visible = reading;
    P.book.position.y = P.book.userData.y + br * .012;
    P.shadow.scale.setScalar(1 - lift * .3);
    const flip = smooth(0, .6, u % 1.8); P.page.rotation.y = -.28 + flip * (Math.PI + .56);
    P.page.visible = reading && flip < .99;
    P.bulb.visible = s === 'idea';
    P.bulb.scale.setScalar(Math.min(1, u * 4) + Math.sin(Math.min(1, u * 4) * Math.PI) * .25);
    P.bulb.position.y = 3.75 + Math.sin(u * 4) * .08;
    P.tail(T * calm, S('bend', bend) + lk.x * 6, S('speed', speed));

    this.parts = this.parts.filter(p => {
      p.age += dt; if (p.age > 2) { this.scene.remove(p.s); p.s.material.dispose(); return false; }
      p.s.position.y += dt * .6; p.s.position.x = p.x + Math.sin(p.age * 4) * .12 + (p.kind === 'z' ? p.age * .3 : 0);
      p.s.scale.setScalar((p.kind === 'z' ? .3 + p.age * .2 : .42) * Math.min(1, p.age * 5));
      p.s.material.opacity = Math.min(1, (2 - p.age) * 2);
      return true;
    });
    this.renderer.render(this.scene, this.camera);
  }
}
if (!customElements.get('soc-mascot-3d')) customElements.define('soc-mascot-3d', SocMascot3D);
