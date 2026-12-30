/**
 * Vật thể sách 3D: bìa cứng terracotta (bìa trước + e1 mặt trong), bìa sau + e2,
 * hai tập giấy dày có cạnh giấy, và tờ giấy đang lật cong theo đường spline.
 *
 * Mô hình vật lý đơn giản hoá:
 * - 9 “lá”: lá 0 = bìa cứng (xoay cứng quanh gáy), lá 1..8 = 8 tờ giấy.
 * - Trạng thái nghỉ `turned` = số lá đã nằm bên trái (0 = đóng, 1..9 = spread 0..8).
 * - Khi lật lá L (L≥1), hai tập giấy hạ xuống đúng phần còn lại; tờ L bay từ
 *   mặt phải sang mặt trái, các trang bên dưới lộ ra ngay.
 */
import * as THREE from "three";
import { PAGE_H, SHEET_COUNT, type PageId } from "@/data/comic/hop-mau-bien-mat";
import type { TierConfig } from "./tiers";
import { sampleSheetCurve } from "./turn";
import { createClothTexture, createPageMaterial } from "./materials";

export const BOARD_T = 0.013;
export const SHEET_T = 0.0028;
export const GUTTER_DIP = 0.012;

export type BookSurfaceId = PageId | "back-cover";

export type TextureResolver = (id: BookSurfaceId) => THREE.Texture | null;

export interface ActiveTurn {
  /** Lá đang lật: 0 = bìa, 1..8 = tờ giấy. */
  leaf: number;
  /** 0 = lá xuất phát từ phải (lật tới), 1 = lá xuất phát từ trái (lật lui). */
  from: 0 | 1;
  /** Tiến độ 0 (nằm phải) → 1 (nằm trái). */
  p: number;
  /** Vận tốc chuẩn hoá để tăng độ cong khi vuốt nhanh. */
  velocity?: number;
}

const N = SHEET_COUNT;

/* ------------------------------ ánh xạ trang ------------------------------ */

export function leafFrontPage(leaf: number): BookSurfaceId {
  return leaf === 0 ? "cover" : (`p${2 * leaf - 1}` as PageId);
}

export function leafBackPage(leaf: number): BookSurfaceId {
  return leaf === 0 ? "e1" : (`p${2 * leaf}` as PageId);
}

/** Trang lộ ra trên tập phải khi lá L (0..8) đã nhấc lên. */
export function rightUnderPage(leaf: number): PageId | null {
  if (leaf >= N) return null;
  if (leaf === 0) return "p1";
  return `p${2 * leaf + 1}` as PageId;
}

/** Trang lộ ra trên tập trái khi lá L (1..8) đã nhấc lên khỏi bên trái. */
export function leftUnderPage(leaf: number): PageId | null {
  if (leaf <= 1) return null;
  return leafBackPage(leaf - 1) as PageId;
}

/** Các trang cần có texture để vẽ trạng thái nghỉ `turned`. */
export function restPages(turned: number): PageId[] {
  if (turned === 0) return ["cover"];
  const pages: PageId[] = [];
  if (turned - 1 === 0) pages.push("e1");
  else pages.push(leafBackPage(turned - 1) as PageId);
  if (turned >= 9) pages.push("e2");
  else pages.push(leafFrontPage(turned) as PageId);
  return pages;
}

/** Các trang cần có texture trong lúc lật lá L. */
export function turnPages(leaf: number): PageId[] {
  const pages: PageId[] = [];
  if (leaf === 0) {
    pages.push("cover", "e1", "p1");
  } else {
    pages.push(leafFrontPage(leaf) as PageId, leafBackPage(leaf) as PageId);
    const left = leftUnderPage(leaf);
    if (left) pages.push(left);
    const right = rightUnderPage(leaf);
    if (right) pages.push(right);
  }
  return pages;
}

/* ------------------------------- hình học ------------------------------- */

function buildSheetAttributes(segU: number, segV: number) {
  const count = (segU + 1) * (segV + 1);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvRecto = new Float32Array(count * 2);
  const uvVerso = new Float32Array(count * 2);
  const indices: number[] = [];
  for (let j = 0; j <= segV; j++) {
    const vIdx = j / segV;
    const z = -PAGE_H / 2 + vIdx * PAGE_H;
    for (let i = 0; i <= segU; i++) {
      const s = i / segU;
      const k = j * (segU + 1) + i;
      positions[k * 3] = s;
      positions[k * 3 + 1] = 0;
      positions[k * 3 + 2] = z;
      normals[k * 3 + 1] = 1;
      uvRecto[k * 2] = s;
      uvRecto[k * 2 + 1] = 1 - vIdx;
      uvVerso[k * 2] = 1 - s;
      uvVerso[k * 2 + 1] = 1 - vIdx;
    }
  }
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * (segU + 1) + i;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  return { count, positions, normals, uvRecto, uvVerso, indices: new Uint16Array(indices) };
}

/** Mặt phẳng trang tĩnh: phải (x 0→1, uv recto) hoặc trái (x 0→-1, uv verso). */
function makeStaticPlaneGeometry(
  side: "right" | "left",
  uv: "recto" | "verso",
  flipX = false,
): THREE.BufferGeometry {
  const segU = 8;
  const segV = 2;
  const data = buildSheetAttributes(segU, segV);
  for (let j = 0; j <= segV; j++) {
    for (let i = 0; i <= segU; i++) {
      const k = j * (segU + 1) + i;
      const s = i / segU;
      const x = side === "left" ? -s : s;
      data.positions[k * 3] = flipX ? -x : x;
    }
  }
  // Lật hướng tam giác cho nửa trái: khi x bị đảo dấu, thứ tự đỉnh cũ sẽ quay mặt
  // xuống dưới và bị back-face cull (trang trái chỉ còn lộ đỉnh tập giấy trắng).
  if (side === "left") {
    for (let i = 0; i < data.indices.length; i += 3) {
      const tmp = data.indices[i + 1];
      data.indices[i + 1] = data.indices[i + 2];
      data.indices[i + 2] = tmp;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(data.normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv === "recto" ? data.uvRecto : data.uvVerso, 2));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  return geo;
}

function makeBoxFromBase(width: number, height: number, depth: number, baseX: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  geo.translate(baseX, height / 2, 0);
  return geo;
}

/* --------------------------------- Sách --------------------------------- */

export interface BookHandle {
  root: THREE.Group;
  /** Cập nhật toàn bộ tư thế sách theo trạng thái nghỉ + lượt lật đang chạy. */
  apply(turned: number, active: ActiveTurn | null): void;
  dispose(): void;
}

export function createBook(resolver: TextureResolver, tier: TierConfig): BookHandle {
  const root = new THREE.Group();
  root.position.y = 0.002;
  const ownGeos: THREE.BufferGeometry[] = [];
  const ownMats: THREE.Material[] = [];
  const ownTex: THREE.Texture[] = [];

  const blankData = new Uint8Array([250, 244, 230, 255]);
  const blankTex = new THREE.DataTexture(blankData, 1, 1);
  blankTex.colorSpace = THREE.SRGBColorSpace;
  blankTex.needsUpdate = true;
  ownTex.push(blankTex);
  const resolve = (id: BookSurfaceId): THREE.Texture => resolver(id) ?? blankTex;

  /* Chất liệu dùng chung */
  const clothTex = createClothTexture(tier.maxAnisotropy);
  if (clothTex) ownTex.push(clothTex);
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x7a260b,
    roughness: 0.8,
    metalness: 0.12,
    envMapIntensity: 0.45,
    bumpMap: clothTex ?? undefined,
    bumpScale: 0.0035,
  });
  ownMats.push(clothMat);

  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e4,
    roughness: 0.9,
    metalness: 0,
    envMapIntensity: 0.2,
  });
  ownMats.push(edgeMat);

  // Vật liệu trang: mỗi mặt một bản để đổi map độc lập.
  const makeMat = (back = false) => {
    // Gắn sẵn texture trắng để chương trình shader có USE_MAP ngay từ đầu;
    // sau đó chỉ cần tráo .map, không phải biên dịch lại material mỗi lần lật.
    const m = createPageMaterial(blankTex);
    if (back) m.side = THREE.BackSide;
    m.shadowSide = THREE.DoubleSide;
    ownMats.push(m);
    return m;
  };
  const rightTopMat = makeMat();
  const leftTopMat = makeMat();
  const leafRectoMat = makeMat();
  const leafVersoMat = makeMat(true);
  const coverArtMat = makeMat();
  const coverInsideMat = makeMat(true);
  const e2Mat = makeMat();

  /* ---------------- Bìa sau (bìa cứng phải, tĩnh) ---------------- */
  const backBoardGeo = makeBoxFromBase(1, BOARD_T, PAGE_H, 0.5);
  ownGeos.push(backBoardGeo);
  const backBoard = new THREE.Mesh(backBoardGeo, clothMat);
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;
  root.add(backBoard);

  const flatRightGeo = makeStaticPlaneGeometry("right", "recto");
  const flatLeftGeo = makeStaticPlaneGeometry("left", "verso");
  // Mặt trong bìa trước: toạ độ cục bộ x = +s (sau khi xoay π quanh Z thành x = −s bên trái)
  // nhưng UV lật ngược (u = 1 − s) để chữ đọc đúng chiều khi bìa mở sang trái.
  const coverInsideGeo = makeStaticPlaneGeometry("right", "verso");
  ownGeos.push(flatRightGeo, flatLeftGeo, coverInsideGeo);

  const e2Mesh = new THREE.Mesh(flatRightGeo, e2Mat);
  e2Mesh.position.y = BOARD_T + 0.0009;
  e2Mesh.receiveShadow = true;
  root.add(e2Mesh);

  const backCoverMesh = new THREE.Mesh(flatRightGeo, clothMat);
  backCoverMesh.position.y = -0.0009;
  root.add(backCoverMesh);

  /* ---------------- Bìa trước (lá cứng xoay quanh gáy) ---------------- */
  const cover = new THREE.Group();
  const coverBoardGeo = new THREE.BoxGeometry(1, BOARD_T, PAGE_H);
  coverBoardGeo.translate(0.5, -BOARD_T / 2, 0);
  ownGeos.push(coverBoardGeo);
  const coverBoard = new THREE.Mesh(coverBoardGeo, clothMat);
  coverBoard.castShadow = true;
  coverBoard.receiveShadow = true;
  cover.add(coverBoard);

  const coverTop = new THREE.Mesh(flatRightGeo, coverArtMat);
  coverTop.position.y = 0.0009;
  coverTop.castShadow = true;
  coverTop.receiveShadow = true;
  cover.add(coverTop);

  const coverInside = new THREE.Mesh(coverInsideGeo, coverInsideMat);
  coverInside.position.y = -BOARD_T - 0.0009;
  coverInside.receiveShadow = true;
  cover.add(coverInside);
  root.add(cover);

  /* ---------------- Hai tập giấy ---------------- */
  const rightStackBoxGeo = makeBoxFromBase(1, 1, PAGE_H, 0.5);
  const leftStackBoxGeo = makeBoxFromBase(1, 1, PAGE_H, -0.5);
  ownGeos.push(rightStackBoxGeo, leftStackBoxGeo);

  const rightBox = new THREE.Mesh(rightStackBoxGeo, edgeMat);
  rightBox.castShadow = true;
  rightBox.receiveShadow = true;
  root.add(rightBox);
  const rightTop = new THREE.Mesh(flatRightGeo, rightTopMat);
  rightTop.receiveShadow = true;
  root.add(rightTop);

  const leftBox = new THREE.Mesh(leftStackBoxGeo, edgeMat);
  leftBox.castShadow = true;
  leftBox.receiveShadow = true;
  root.add(leftBox);
  const leftTop = new THREE.Mesh(flatLeftGeo, leftTopMat);
  leftTop.receiveShadow = true;
  root.add(leftTop);

  /* ---------------- Gáy / khớp gáy ---------------- */
  const spineGeo = new THREE.CylinderGeometry(0.0095, 0.0095, PAGE_H * 0.992, 14, 1, false);
  spineGeo.rotateX(Math.PI / 2);
  ownGeos.push(spineGeo);
  const spine = new THREE.Mesh(spineGeo, clothMat);
  spine.position.set(0, BOARD_T * 0.48, 0);
  spine.castShadow = true;
  spine.receiveShadow = true;
  root.add(spine);

  /* ---------------- Tờ giấy đang lật ---------------- */
  const segU = tier.sheetSegU;
  const segV = tier.sheetSegV;
  const leafData = buildSheetAttributes(segU, segV);
  const leafPos = new THREE.BufferAttribute(leafData.positions, 3);
  leafPos.setUsage(THREE.DynamicDrawUsage);
  const leafNorm = new THREE.BufferAttribute(leafData.normals, 3);
  leafNorm.setUsage(THREE.DynamicDrawUsage);
  const leafIndex = new THREE.BufferAttribute(leafData.indices, 1);

  const leafRectoGeo = new THREE.BufferGeometry();
  leafRectoGeo.setAttribute("position", leafPos);
  leafRectoGeo.setAttribute("normal", leafNorm);
  leafRectoGeo.setAttribute("uv", new THREE.BufferAttribute(leafData.uvRecto, 2));
  leafRectoGeo.setIndex(leafIndex);
  const leafVersoGeo = new THREE.BufferGeometry();
  leafVersoGeo.setAttribute("position", leafPos);
  leafVersoGeo.setAttribute("normal", leafNorm);
  leafVersoGeo.setAttribute("uv", new THREE.BufferAttribute(leafData.uvVerso, 2));
  leafVersoGeo.setIndex(leafIndex);
  ownGeos.push(leafRectoGeo, leafVersoGeo);

  const leafGroup = new THREE.Group();
  const leafRecto = new THREE.Mesh(leafRectoGeo, leafRectoMat);
  const leafVerso = new THREE.Mesh(leafVersoGeo, leafVersoMat);
  for (const m of [leafRecto, leafVerso]) {
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    leafGroup.add(m);
  }
  leafGroup.visible = false;
  root.add(leafGroup);

  // Buffer dùng lại mỗi khung hình.
  const positions = leafData.positions;
  const normals = leafData.normals;

  const apply = (turned: number, active: ActiveTurn | null) => {
    const t = SHEET_T;
    const B = BOARD_T;

    // 1) Bìa cứng.
    const coverP = active && active.leaf === 0 ? Math.max(0, Math.min(1, active.p)) : turned === 0 ? 0 : 1;
    cover.position.y = (1 - coverP) * (2 * B + N * t);
    cover.rotation.z = coverP * Math.PI;
    // Chỉ lấy texture cho mặt bìa đang thực sự lộ ra: khi sách mở hết, mặt ngoài
    // bìa nằm úp xuống bàn; khi đã có tệp giấy bên trái (turned >= 2) thì mặt
    // trong bìa (e1) bị tệp giấy che. Trước đây resolve cả hai ở mọi khung hình
    // làm cover/e1 bị bake lại liên tục và đẩy trang prebake ra khỏi cache.
    coverArtMat.map = coverP < 1 ? resolve("cover") : blankTex;
    const insideCoverVisible = coverP > 0 && (active ? active.leaf <= 1 : turned <= 1);
    coverInsideMat.map = insideCoverVisible ? resolve("e1") : blankTex;

    // 2) Tập giấy & trang trên đỉnh.
    let leftH = 0;
    let rightH = 0;
    let leftPage: BookSurfaceId | null = null;
    let rightPage: BookSurfaceId | null = null;

    if (active) {
      const L = active.leaf;
      if (L >= 1) {
        leftH = (L - 1) * t;
        leftPage = L >= 2 ? leafBackPage(L - 1) : null;
      }
      rightH = (N - L) * t;
      rightPage = L >= N ? null : rightUnderPage(L);
    } else {
      leftH = turned <= 1 ? 0 : (turned - 1) * t;
      leftPage = turned >= 2 ? leafBackPage(turned - 1) : null;
      if (turned === 0) {
        rightH = N * t;
        rightPage = null;
      } else if (turned >= N + 1) {
        rightH = 0;
        rightPage = null;
      } else {
        rightH = (N + 1 - turned) * t;
        rightPage = rightUnderPage(turned - 1);
      }
    }

    const leftVisible = leftH > 0.0004;
    leftBox.visible = leftVisible;
    leftTop.visible = leftVisible && leftPage !== null;
    if (leftVisible) {
      leftBox.scale.y = leftH;
      leftBox.position.y = B;
      leftTop.position.y = B + leftH + 0.0009;
      if (leftPage) leftTopMat.map = resolve(leftPage);
    }

    const rightVisible = rightH > 0.0004;
    rightBox.visible = rightVisible;
    rightTop.visible = rightVisible && rightPage !== null;
    if (rightVisible) {
      rightBox.scale.y = rightH;
      rightBox.position.y = B;
      rightTop.position.y = B + rightH + 0.0009;
      if (rightPage) rightTopMat.map = resolve(rightPage);
    } else {
      // Tập phải đã hết — lộ mặt trong bìa sau (e2).
      e2Mat.map = resolve("e2");
    }

    // 3) Tờ giấy đang lật.
    if (active && active.leaf >= 1) {
      const L = active.leaf;
      const p = Math.max(0, Math.min(1, active.p));
      const eased = p * p * (3 - 2 * p);
      const startTop = B + (N - L) * t;
      const endTop = B + (L - 1) * t;
      leafGroup.position.y = startTop + (endTop - startTop) * eased + 0.0016;
      const direction: 1 | -1 = active.from === 0 ? 1 : -1;
      const samples = sampleSheetCurve(p, { direction, velocity: active.velocity ?? 0, steps: segU });

      // Đường tâm tại từng cột s (kèm độ trũng gáy), rồi tính pháp tuyến giải tích
      // cho cả lưới: n = (0,0,1) × ∂P/∂s = (-∂y/∂s, ∂x/∂s, 0).
      const curveX: number[] = [];
      const curveY: number[] = [];
      for (let i = 0; i <= segU; i++) {
        const s = i / segU;
        const pt = samples[i];
        curveX.push(pt.x);
        curveY.push(pt.y - GUTTER_DIP * Math.exp(-s / 0.055));
      }
      const ds = 1 / segU;
      for (let i = 0; i <= segU; i++) {
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(segU, i + 1);
        const tx = (curveX[i1] - curveX[i0]) / ((i1 - i0) * ds);
        const ty = (curveY[i1] - curveY[i0]) / ((i1 - i0) * ds);
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len;
        const ny = tx / len;
        for (let j = 0; j <= segV; j++) {
          const k = j * (segU + 1) + i;
          positions[k * 3] = curveX[i];
          positions[k * 3 + 1] = curveY[i];
          normals[k * 3] = nx;
          normals[k * 3 + 1] = ny;
          normals[k * 3 + 2] = 0;
        }
      }
      leafPos.needsUpdate = true;
      leafNorm.needsUpdate = true;
      leafRectoMat.map = resolve(leafFrontPage(L));
      leafVersoMat.map = resolve(leafBackPage(L));
      leafGroup.visible = true;
    } else {
      leafGroup.visible = false;
    }
  };

  // Trạng thái ban đầu: sách đóng.
  apply(0, null);

  const dispose = () => {
    for (const g of ownGeos) g.dispose();
    for (const m of ownMats) m.dispose();
    for (const tx of ownTex) tx.dispose();
    root.clear();
  };

  return { root, apply, dispose };
}
