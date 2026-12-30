/**
 * Camera ảo fov 30° cho sách 3D: tự canh khung theo vùng cần nhìn (spread / một trang / bìa),
 * lia mượt khi đổi trang, nghiêng rất nhẹ theo con trỏ và “thở” khi đứng yên.
 */
import * as THREE from "three";

export const CAMERA_FOV = 30;
const ELEVATION = 0.93; // rad, ~53° so với mặt bàn
const LOOK_Y = 0.03;
const TARGET_Z = 0.02;

export interface CameraRegion {
  cx: number;
  halfW: number;
  halfD: number;
  /** Giới hạn NDC tuỳ chọn khi canh khung (mặc định 0.95 / 0.84 / −0.62). */
  limitX?: number;
  limitTop?: number;
  limitBottom?: number;
}

export interface CameraPointer {
  x: number;
  y: number;
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private aspect: number;
  private region: CameraRegion = { cx: 0, halfW: 1.16, halfD: 0.78 };
  private curCx = 0.5;
  private curDist = 4.2;
  private targetCx = 0.5;
  private targetDist = 4.2;
  private parallaxX = 0;
  private parallaxY = 0;
  private tmpCamera: THREE.PerspectiveCamera;
  private corner: THREE.Vector3 = new THREE.Vector3();

  constructor(aspect: number) {
    this.aspect = Math.max(0.3, aspect);
    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, this.aspect, 0.1, 60);
    this.tmpCamera = new THREE.PerspectiveCamera(CAMERA_FOV, this.aspect, 0.1, 60);
  }

  private fitDistance(region: CameraRegion): number {
    const cam = this.tmpCamera;
    cam.aspect = this.aspect;
    cam.updateProjectionMatrix();
    const corners: Array<[number, number]> = [
      [region.cx - region.halfW, -region.halfD],
      [region.cx + region.halfW, -region.halfD],
      [region.cx - region.halfW, region.halfD],
      [region.cx + region.halfW, region.halfD],
    ];
    let lo = 1.1;
    let hi = 18;
    const limitX = region.limitX ?? 0.95;
    const limitTop = region.limitTop ?? 0.84;
    const limitBottom = region.limitBottom ?? -0.62;
    for (let iter = 0; iter < 22; iter++) {
      const d = (lo + hi) / 2;
      cam.position.set(region.cx, LOOK_Y + Math.sin(ELEVATION) * d, TARGET_Z + Math.cos(ELEVATION) * d);
      cam.lookAt(region.cx, LOOK_Y, TARGET_Z);
      cam.updateMatrixWorld(true);
      let ok = true;
      for (const [x, z] of corners) {
        this.corner.set(x, 0.03, z);
        this.corner.project(cam);
        if (Math.abs(this.corner.x) > limitX || this.corner.y > limitTop || this.corner.y < limitBottom) {
          ok = false;
          break;
        }
      }
      if (ok) hi = d;
      else lo = d;
    }
    return hi;
  }

  setRegion(region: CameraRegion, immediate: boolean, keepWidth = false): void {
    this.region = region;
    if (keepWidth) {
      // Giữ nguyên khoảng cách ngang cũ khi chỉ đổi vùng ngang (dùng khi resize nhẹ).
    }
    this.targetCx = region.cx;
    this.targetDist = this.fitDistance(region);
    if (immediate) {
      this.curCx = this.targetCx;
      this.curDist = this.targetDist;
    }
  }

  resize(aspect: number, immediate = false): void {
    this.aspect = Math.max(0.3, aspect);
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.targetDist = this.fitDistance(this.region);
    if (immediate) this.curDist = this.targetDist;
  }

  get isMoving(): boolean {
    return Math.abs(this.curCx - this.targetCx) > 0.0008 || Math.abs(this.curDist - this.targetDist) > 0.006;
  }

  update(dt: number, time: number, pointer: CameraPointer, reducedMotion: boolean): void {
    const h = Math.min(0.05, Math.max(0.001, dt));
    const k = reducedMotion ? 1 : 1 - Math.exp(-h * 5.2);
    this.curCx += (this.targetCx - this.curCx) * k;
    this.curDist += (this.targetDist - this.curDist) * k;

    const px = reducedMotion ? 0 : pointer.x;
    const py = reducedMotion ? 0 : pointer.y;
    const kp = 1 - Math.exp(-h * 4.0);
    this.parallaxX += (px - this.parallaxX) * kp;
    this.parallaxY += (py - this.parallaxY) * kp;

    // “Thở” rất nhẹ khi đứng yên (tắt ở reduced-motion).
    const breathX = reducedMotion ? 0 : Math.sin((time * Math.PI * 2) / 7) * 0.0045;
    const breathY = reducedMotion ? 0 : Math.sin((time * Math.PI * 2) / 9 + 0.7) * 0.0025;

    const shiftX = this.parallaxX * 0.045;
    const shiftY = this.parallaxY * 0.03;
    const cx = this.curCx + breathX + shiftX * 0.35;
    const d = this.curDist;
    this.camera.position.set(this.curCx + shiftX, LOOK_Y + Math.sin(ELEVATION) * d + shiftY + breathY, TARGET_Z + Math.cos(ELEVATION) * d);
    this.camera.lookAt(cx + shiftX * 0.25, LOOK_Y - 0.004 + shiftY * 0.1, TARGET_Z);
    this.camera.updateMatrixWorld();
  }
}
