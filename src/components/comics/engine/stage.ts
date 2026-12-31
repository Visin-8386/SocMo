/**
 * Sân khấu “bàn bếp tối”: mặt bàn gỗ, khăn lót, quầng đèn vàng, đèn viền lạnh,
 * bụi lơ lửng và color script đổi theo nhịp truyện.
 */
import * as THREE from "three";
import type { Mood } from "@/data/comic/hop-mau-bien-mat";
import type { TierConfig } from "./tiers";
import { createContactShadowTexture, createLinenTexture, createWoodTextures } from "./materials";

interface MoodParams {
  bg: string;
  fog: string;
  key: string;
  keyIntensity: number;
  rim: string;
  rimIntensity: number;
  point: string;
  pointIntensity: number;
  hemi: number;
}

const MOODS: Record<Mood, MoodParams> = {
  cover: { bg: "#0d0907", fog: "#0d0907", key: "#ffd2a2", keyIntensity: 2.75, rim: "#8fb8e0", rimIntensity: 0.62, point: "#ffae62", pointIntensity: 2.9, hemi: 0.36 },
  // Đêm 22h: xanh tím lạnh, viền trăng rõ hơn hẳn các nhịp khác.
  night: { bg: "#080712", fog: "#0a0818", key: "#e8b98c", keyIntensity: 1.95, rim: "#6f86ff", rimIntensity: 1.45, point: "#ff9147", pointIntensity: 2.35, hemi: 0.28 },
  // Bình minh 6h30: hồng đào ấm dần.
  dawn: { bg: "#170c0d", fog: "#190e0f", key: "#ffd0ae", keyIntensity: 2.65, rim: "#ff9e98", rimIntensity: 1.05, point: "#ffb278", pointIntensity: 2.6, hemi: 0.4 },
  honey: { bg: "#120c07", fog: "#130d08", key: "#ffdda2", keyIntensity: 2.95, rim: "#e8bf78", rimIntensity: 0.7, point: "#ffc06c", pointIntensity: 3.1, hemi: 0.4 },
  cream: { bg: "#100d0b", fog: "#110e0c", key: "#fff3e0", keyIntensity: 3.0, rim: "#cddfe9", rimIntensity: 0.9, point: "#ffd2a0", pointIntensity: 2.3, hemi: 0.46 },
  // 37°C: hổ phách nóng, đèn đỏ cam rõ nhất toàn truyện.
  amber: { bg: "#1a0804", fog: "#1c0905", key: "#ffae5c", keyIntensity: 3.15, rim: "#ff7a3c", rimIntensity: 1.0, point: "#ff7028", pointIntensity: 4.0, hemi: 0.36 },
  sky: { bg: "#081018", fog: "#09121b", key: "#fff0d8", keyIntensity: 2.85, rim: "#9bd2ff", rimIntensity: 1.3, point: "#ffc793", pointIntensity: 2.25, hemi: 0.44 },
  morning: { bg: "#0c1214", fog: "#0d1417", key: "#fff2da", keyIntensity: 3.1, rim: "#bee2ff", rimIntensity: 1.15, point: "#ffd6a8", pointIntensity: 2.05, hemi: 0.54 },
};

export interface StageHandle {
  key: THREE.DirectionalLight;
  applyMood(mood: Mood, immediate: boolean): void;
  update(dt: number, time: number, pointerX: number, pointerY: number, reducedMotion: boolean): void;
  dispose(): void;
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function createStage(scene: THREE.Scene, tier: TierConfig, reducedMotion: boolean): StageHandle {
  const anisotropy = tier.maxAnisotropy;
  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const wood = createWoodTextures(anisotropy);
  wood.map.repeat.set(2.2, 1.7);
  wood.bump.repeat.set(2.2, 1.7);
  track(wood.map);
  track(wood.bump);

  // Mặt bàn lớn phủ kín hậu cảnh.
  const tableGeo = track(new THREE.PlaneGeometry(18, 13));
  const tableMat = track(
    new THREE.MeshStandardMaterial({
      map: wood.map,
      bumpMap: wood.bump,
      bumpScale: 0.018,
      roughness: 0.56,
      metalness: 0.06,
      envMapIntensity: 0.55,
      color: 0xd8c4b2,
    }),
  );
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.rotation.x = -Math.PI / 2;
  table.position.set(0, 0, 0.5);
  table.receiveShadow = true;
  scene.add(table);

  // Khăn lót vải dệt dưới sách.
  const linenTex = createLinenTexture(anisotropy);
  if (linenTex) {
    track(linenTex);
    linenTex.repeat.set(1.4, 1.05);
    const matW = 2.78;
    const matH = 2.02;
    const shape = roundedRectShape(matW, matH, 0.1);
    const matGeo = track(new THREE.ShapeGeometry(shape, 10));
    const matMat = track(
      new THREE.MeshStandardMaterial({
        map: linenTex,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.22,
        color: 0xd9d6cc,
      }),
    );
    const matMesh = new THREE.Mesh(matGeo, matMat);
    matMesh.rotation.x = -Math.PI / 2;
    matMesh.position.set(0, 0.0012, 0.045);
    matMesh.receiveShadow = true;
    scene.add(matMesh);
    // Đường chỉ chần quanh khăn: một viền mảnh trầm.
    const borderPts = roundedRectShape(matW - 0.1, matH - 0.1, 0.07).getPoints(24).map((p) => new THREE.Vector3(p.x, 0.0018, -p.y + 0.045));
    const borderGeo = track(new THREE.BufferGeometry().setFromPoints(borderPts));
    const borderMat = track(new THREE.LineBasicMaterial({ color: 0x9aa892, transparent: true, opacity: 0.24 }));
    scene.add(new THREE.LineLoop(borderGeo, borderMat));
  }

  // Bóng tiếp xúc mềm dưới sách.
  const shadowTex = createContactShadowTexture();
  if (shadowTex) {
    track(shadowTex);
    const shadowGeo = track(new THREE.PlaneGeometry(3.15, 2.15));
    const shadowMat = track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        color: 0x000000,
      }),
    );
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0.12, 0.0019, 0.03);
    shadowMesh.renderOrder = 1;
    scene.add(shadowMesh);
  }

  /* ------------------------------- ánh sáng ------------------------------- */
  const hemi = new THREE.HemisphereLight(0xcfd9e6, 0x2a1a10, 0.38);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffd2a2, 2.75);
  key.position.set(-1.75, 4.3, 2.55);
  key.target.position.set(0.05, 0, 0.02);
  key.castShadow = true;
  key.shadow.mapSize.set(tier.shadowMapSize, tier.shadowMapSize);
  key.shadow.camera.left = -2.35;
  key.shadow.camera.right = 2.35;
  key.shadow.camera.top = 2.1;
  key.shadow.camera.bottom = -2.1;
  key.shadow.camera.near = 0.6;
  key.shadow.camera.far = 11;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 4;
  scene.add(key);
  scene.add(key.target);

  // Đèn viền lạnh từ phải-sau để tách viền bìa khỏi nền.
  const rim = new THREE.DirectionalLight(0x8fb8e0, 0.62);
  rim.position.set(2.9, 2.1, -2.2);
  rim.target.position.set(0, 0.1, 0);
  scene.add(rim);
  scene.add(rim.target);

  // Quầng đèn vàng nhỏ (không đổ bóng) tạo vệt sáng ấm trên bìa và giấy.
  const point = new THREE.PointLight(0xffae62, 2.9, 5.5, 2);
  point.position.set(-1.35, 1.25, 1.15);
  scene.add(point);

  /* --------------------------- bụi lơ lửng trong đèn --------------------------- */
  let dust: THREE.Points | null = null;
  let dustBase: Float32Array | null = null;
  let dustPhase: Float32Array | null = null;
  if (!reducedMotion && tier.dustCount > 0) {
    const count = tier.dustCount;
    const positions = new Float32Array(count * 3);
    dustBase = new Float32Array(count * 3);
    dustPhase = new Float32Array(count);
    let seed = 12345;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (let i = 0; i < count; i++) {
      const x = (rnd() - 0.5) * 3.6;
      const y = 0.18 + rnd() * 1.45;
      const z = (rnd() - 0.5) * 2.4 + 0.1;
      positions[i * 3] = dustBase[i * 3] = x;
      positions[i * 3 + 1] = dustBase[i * 3 + 1] = y;
      positions[i * 3 + 2] = dustBase[i * 3 + 2] = z;
      dustPhase![i] = rnd() * Math.PI * 2;
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    // Vòng tròn mềm cho hạt bụi.
    const sprite = document.createElement("canvas");
    sprite.width = 32;
    sprite.height = 32;
    const sctx = sprite.getContext("2d");
    if (sctx) {
      const g = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, "rgba(255,235,200,1)");
      g.addColorStop(0.4, "rgba(255,220,170,0.55)");
      g.addColorStop(1, "rgba(255,210,150,0)");
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 32, 32);
    }
    const dot = track(new THREE.CanvasTexture(sprite));
    const mat = track(
      new THREE.PointsMaterial({
        map: dot,
        size: 0.05,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffe2b8,
        sizeAttenuation: true,
      }),
    );
    dust = new THREE.Points(geo, mat);
    dust.frustumCulled = false;
    scene.add(dust);
  }

  // Trạng thái mood hiện tại & đích.
  const cur: MoodParams = { ...MOODS.cover };
  const target: MoodParams = { ...MOODS.cover };
  const tmpA = new THREE.Color();
  const tmpB = new THREE.Color();
  const bgColor = new THREE.Color(MOODS.cover.bg);
  scene.background = bgColor;
  const fog = new THREE.FogExp2(MOODS.cover.fog, 0.085);
  scene.fog = fog;

  const applyLighting = () => {
    key.color.set(cur.key);
    key.intensity = cur.keyIntensity;
    rim.color.set(cur.rim);
    rim.intensity = cur.rimIntensity;
    point.color.set(cur.point);
    point.intensity = cur.pointIntensity;
    hemi.intensity = cur.hemi;
    bgColor.set(cur.bg);
    scene.background = bgColor;
    fog.color.set(cur.fog);
  };
  applyLighting();

  const applyMood = (mood: Mood, immediate: boolean) => {
    const m = MOODS[mood] ?? MOODS.cover;
    Object.assign(target, m);
    if (immediate) {
      Object.assign(cur, m);
      applyLighting();
    }
  };

  const update = (dt: number, time: number, pointerX: number, pointerY: number, reduce: boolean) => {
    const h = Math.min(0.08, Math.max(0.001, dt));
    const k = 1 - Math.exp(-h * 3.0);
    let changed = false;
    const stepNum = (key: "keyIntensity" | "rimIntensity" | "pointIntensity" | "hemi") => {
      const c = cur[key];
      const t = target[key];
      if (Math.abs(c - t) > 0.0005) {
        cur[key] = c + (t - c) * k;
        changed = true;
      }
    };
    const stepColor = (key: "bg" | "fog" | "key" | "rim" | "point") => {
      const c = cur[key];
      const t = target[key];
      if (c !== t) {
        tmpA.set(c);
        tmpB.set(t);
        tmpA.lerp(tmpB, k);
        cur[key] = `#${tmpA.getHexString()}`;
        changed = true;
      }
    };
    stepNum("keyIntensity");
    stepNum("rimIntensity");
    stepNum("pointIntensity");
    stepNum("hemi");
    stepColor("bg");
    stepColor("fog");
    stepColor("key");
    stepColor("rim");
    stepColor("point");
    if (changed) applyLighting();

    // Quầng đèn hơi lay theo con trỏ và “thở” rất khẽ.
    if (!reduce) {
      const breath = Math.sin(time * 0.85) * 0.035;
      point.intensity = cur.pointIntensity + breath;
      point.position.x = -1.35 + pointerX * 0.16;
      point.position.y = 1.25 + pointerY * 0.06;
    } else {
      point.intensity = cur.pointIntensity;
      point.position.x = -1.35;
      point.position.y = 1.25;
    }

    if (dust && dustBase && dustPhase && !reduce) {
      const attr = dust.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const count = dustPhase.length;
      for (let i = 0; i < count; i++) {
        const ph = dustPhase[i];
        arr[i * 3] = dustBase[i * 3] + Math.sin(time * 0.16 + ph) * 0.16 + pointerX * 0.05 * ((i % 5) + 1) * 0.2;
        let y = dustBase[i * 3 + 1] + Math.sin(time * 0.11 + ph * 1.7) * 0.12 + time * 0.008 * ((i % 3) + 1) * 0.3;
        y = 0.18 + ((y - 0.18) % 1.45);
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(time * 0.13 + ph) * 0.12;
      }
      attr.needsUpdate = true;
    }
  };

  const dispose = () => {
    scene.remove(table);
    scene.remove(hemi);
    scene.remove(key);
    scene.remove(key.target);
    scene.remove(rim);
    scene.remove(rim.target);
    scene.remove(point);
    if (dust) scene.remove(dust);
    for (const item of disposables) {
      try {
        item.dispose();
      } catch {
        /* bỏ qua */
      }
    }
  };

  return { key, applyMood, update, dispose };
}
