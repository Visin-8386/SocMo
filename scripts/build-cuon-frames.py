#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Sinh bo asset cho trang demo /demo-cuon tu mot doan video nguon (mac dinh:
Restaurant Massimo FPV Flythrough 4K, cat tu giay 8 den giay 17).

Dau ra (mac dinh public/media/cuon):
  poster.webp                 - khung 0 (1600x900, q=78) cho LCP / che cho
  hd/f-000.webp ... f-430.webp   - 1280x720 WebP (man Retina / rong)
  md/f-000.webp ... f-430.webp   - 1024x576 WebP (laptop man hinh thuong DPR 1)
  sm/f-000.webp ... f-430.webp   - 640x360 WebP (dien thoai / mang cham)
  still/f-000.webp ... f-005.webp - 6 anh tinh cho che do doc (1280x720)
  manifest.json               - thong so ky thuat + kich thuoc + sha256

Nguon 4K 24 fps: cat [start, end) giay -> 216 khung that. De cuon muot hon, giua
moi cap khung that duoc noi suy 1 khung trung gian bang optical flow (Farneback
hai chieu + warp doi xung + tron 50/50) => 431 khung, nhip 48 khung/giay.
Khung that nam o chi so chan (0, 2, 4, ...); khung noi suy nam o chi so le.

Anh duoc thu nho bang INTER_AREA + unsharp nhe (khong phong to, khong them chi tiet gia).

Chay lai phai ra cung byte (tat dinh). Yeu cau: Python 3.10+, opencv-python.

  python scripts/build-cuon-frames.py
  python scripts/build-cuon-frames.py --src <video> --start 8 --end 17 --out public/media/cuon
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import sys

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

DEFAULT_SRC = os.path.join(
    ROOT, "YTSave.to_YouTube_Media_DPDZ3npicDw_Restaurant-Massimo-FPV-Restaurant-Flythrough_001_2160p.mp4"
)
DEFAULT_START = 8.0
DEFAULT_END = 17.0

# Noi suy giua moi cap khung that: 1 = giu nguyen, 2 = them 1 khung trung gian (48 fps).
INTERPOLATION = 2
FLOW_WIDTH, FLOW_HEIGHT = 960, 540

# (ten tier, rong, cao, chat luong webp, ngan sach byte, do net unsharp, sigma blur)
# Giam kich thuoc/chat luong so voi ban dau de cuon muot tren mang that (GitHub Pages):
# runtime chi tai 216 khung that (chi so chan) — hd ~6,9 MB, md ~5,2 MB, sm ~2,6 MB.
TIERS = [
    ("hd", 1280, 720, 55, 15_000_000, 0.30, 1.0),
    ("md", 1024, 576, 55, 12_000_000, 0.25, 1.0),
    ("sm", 640, 360, 55, 8_000_000, 0.0, 0.0),
]

# Khung dai dien cho 6 canh (che do doc) - tinh theo khung NGUON trong doan da cat;
# chi so khung trong timeline = STILL_SOURCE_FRAMES[i] * INTERPOLATION.
STILL_SOURCE_FRAMES = [12, 80, 128, 144, 176, 200]
STILL_QUALITY = 78
STILL_WIDTH, STILL_HEIGHT = 1280, 720
STILL_SHARP, STILL_SIGMA = 0.42, 1.1
STILL_BUDGET = 420_000

POSTER_QUALITY = 78
POSTER_WIDTH, POSTER_HEIGHT = 1600, 900
POSTER_SHARP, POSTER_SIGMA = 0.42, 1.1

# Nguong do lech chuan toi thieu de coi la khung "khong rong/khong den"
MIN_STDDEV = 8.0


def open_reader(src: str, start: float, end: float | None):
    cap = cv2.VideoCapture(src)
    if not cap.isOpened():
        raise SystemExit(f"Khong mo duoc video nguon: {src}")
    fps = float(cap.get(cv2.CAP_PROP_FPS) or 0.0)
    if fps <= 0:
        raise SystemExit("Video nguon khong co FPS hop le.")
    first = max(0, int(round(start * fps)))
    last = int(round(end * fps)) if end is not None else None
    if first > 0:
        cap.set(cv2.CAP_PROP_POS_FRAMES, first)
    return cap, fps, first, last


def interpolate_mid(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """Khung trung gian giua a va b: optical flow Farneback hai chieu + warp doi xung."""
    h, w = a.shape[:2]
    ga = cv2.cvtColor(cv2.resize(a, (FLOW_WIDTH, FLOW_HEIGHT), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    gb = cv2.cvtColor(cv2.resize(b, (FLOW_WIDTH, FLOW_HEIGHT), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    fab = cv2.calcOpticalFlowFarneback(ga, gb, None, 0.5, 4, 31, 5, 7, 1.5, 0)
    fba = cv2.calcOpticalFlowFarneback(gb, ga, None, 0.5, 4, 31, 5, 7, 1.5, 0)
    sx = w / FLOW_WIDTH
    sy = h / FLOW_HEIGHT
    fab = cv2.resize(fab, (w, h), interpolation=cv2.INTER_LINEAR) * np.array([sx, sy], dtype=np.float32)
    fba = cv2.resize(fba, (w, h), interpolation=cv2.INTER_LINEAR) * np.array([sx, sy], dtype=np.float32)
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    aw = cv2.remap(a, gx + 0.5 * fab[..., 0], gy + 0.5 * fab[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    bw = cv2.remap(b, gx + 0.5 * fba[..., 0], gy + 0.5 * fba[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(aw, 0.5, bw, 0.5, 0)


def prepare_frame(frame: np.ndarray, tw: int, th: int, sharp: float, sigma: float) -> np.ndarray:
    """Phong to/ha xuong bang Lanczos4/INTER_AREA; neu sharp > 0 thi lam net nhe (unsharp mask)."""
    h, w = frame.shape[:2]
    if (tw, th) != (w, h):
        interp = cv2.INTER_LANCZOS4 if (tw > w or th > h) else cv2.INTER_AREA
        frame = cv2.resize(frame, (tw, th), interpolation=interp)
    if sharp > 0:
        blur = cv2.GaussianBlur(frame, (0, 0), sigma)
        frame = cv2.addWeighted(frame, 1.0 + sharp, blur, -sharp, 0)
    return frame


def encode_webp(image: np.ndarray, quality: int) -> bytes:
    ok, buf = cv2.imencode(".webp", image, [cv2.IMWRITE_WEBP_QUALITY, int(quality)])
    if not ok:
        raise SystemExit("cv2.imencode('.webp') that bai - ban OpenCV thieu ho tro WebP?")
    data = buf.tobytes()
    if len(data) < 12 or data[0:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise SystemExit("Du lieu tra ve khong phai WebP hop le.")
    return data


def write_bytes(path: str, data: bytes) -> str:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as fh:
        fh.write(data)
    return hashlib.sha256(data).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description="Build asset cho trang /demo-cuon")
    parser.add_argument("--src", default=DEFAULT_SRC)
    parser.add_argument("--start", type=float, default=DEFAULT_START, help="Giay bat dau (mac dinh 8)")
    parser.add_argument("--end", type=float, default=DEFAULT_END, help="Giay ket thuc, khong gom (mac dinh 17)")
    parser.add_argument("--out", default=os.path.join(ROOT, "public", "media", "cuon"))
    args = parser.parse_args()

    cap, fps, first, last = open_reader(args.src, args.start, args.end)

    out_dir = os.path.abspath(args.out)
    if os.path.isdir(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(out_dir, exist_ok=True)

    sha: dict[str, str] = {}
    problems: list[str] = []
    tier_stats = {
        name: {"total": 0, "min": 10**9, "max": 0, "frames": 0} for name, *_ in TIERS
    }
    stills: list[dict] = []
    poster_bytes = 0
    width = height = 0
    src_count = 0
    last_source_idx = -1

    def emit(fr: np.ndarray, out_idx: int) -> None:
        for name, tw, th, quality, _budget, sharp, sigma in TIERS:
            img = prepare_frame(fr, tw, th, sharp, sigma)
            data = encode_webp(img, quality)
            rel = f"{name}/f-{out_idx:03d}.webp"
            sha[rel] = write_bytes(os.path.join(out_dir, name, f"f-{out_idx:03d}.webp"), data)
            st = tier_stats[name]
            st["total"] += len(data)
            st["frames"] += 1
            st["min"] = min(st["min"], len(data))
            st["max"] = max(st["max"], len(data))

    print(f"Nguon: {args.src}")
    prev: np.ndarray | None = None
    still_lookup = {idx: k for k, idx in enumerate(STILL_SOURCE_FRAMES)}
    out_count = 0

    while last is None or (first + src_count) < last:
        ok, frame = cap.read()
        if not ok:
            break
        idx = src_count
        if width == 0:
            height, width = frame.shape[:2]
            print(f"  goc {width}x{height} @ {fps:.4f} fps; cat [{args.start:.3f}s, {args.end:.3f}s) = khung {first}..")
        if frame.shape[0] != height or frame.shape[1] != width:
            raise SystemExit(f"Khung nguon {idx} sai kich thuoc: {frame.shape}")
        if float(frame.std()) < MIN_STDDEV:
            raise SystemExit(f"Khung nguon {idx} bat thuong (std={float(frame.std()):.2f})")

        if idx == 0:
            poster_img = prepare_frame(frame, POSTER_WIDTH, POSTER_HEIGHT, POSTER_SHARP, POSTER_SIGMA)
            poster = encode_webp(poster_img, POSTER_QUALITY)
            sha["poster.webp"] = write_bytes(os.path.join(out_dir, "poster.webp"), poster)
            poster_bytes = len(poster)
            print(f"poster.webp: {len(poster) / 1024:.1f} KB ({POSTER_WIDTH}x{POSTER_HEIGHT} q={POSTER_QUALITY})")
            emit(frame, 0)
            out_count = 1
        else:
            assert prev is not None
            mid = interpolate_mid(prev, frame)
            emit(mid, out_count)
            out_count += 1
            emit(frame, out_count)
            out_count += 1

        if idx in still_lookup:
            k = still_lookup[idx]
            still_img = prepare_frame(frame, STILL_WIDTH, STILL_HEIGHT, STILL_SHARP, STILL_SIGMA)
            data = encode_webp(still_img, STILL_QUALITY)
            rel = f"still/f-{k:03d}.webp"
            sha[rel] = write_bytes(os.path.join(out_dir, rel), data)
            stills.append({
                "beat": f"{k + 1:02d}",
                "frame": idx * INTERPOLATION,
                "sourceFrame": idx,
                "file": rel,
                "bytes": len(data),
            })

        prev = frame
        last_source_idx = idx
        src_count += 1
        if src_count % 24 == 0:
            print(f"  ... {src_count} khung nguon -> {out_count} khung ra", flush=True)

    cap.release()
    if src_count == 0:
        raise SystemExit("Video nguon khong co khung hinh nao trong doan da chon.")

    n_src = src_count
    n_out = out_count
    duration = n_src / fps
    print(f"  {n_src} khung nguon ({duration:.3f} s) -> {n_out} khung ra @ {fps * INTERPOLATION:.2f} fps (noi suy ×{INTERPOLATION})")

    tier_meta = {}
    for name, tw, th, quality, budget, _sharp, _sigma in TIERS:
        st = tier_stats[name]
        if st["frames"] != n_out:
            raise SystemExit(f"Tier {name}: chi ghi {st['frames']} khung, mong doi {n_out}")
        total = st["total"]
        tier_meta[name] = {
            "dir": name,
            "width": tw,
            "height": th,
            "pattern": "f-{i}.webp",
            "pad": 3,
            "frames": n_out,
            "quality": quality,
            "bytes": total,
            "avgBytes": round(total / n_out, 1),
            "minBytes": st["min"],
            "maxBytes": st["max"],
            "budgetBytes": budget,
        }
        status = "OK" if total <= budget else "VUOT NGAN SACH"
        print(f"{name}: {n_out} khung {tw}x{th} q={quality} - {total / 1048576:.2f} MB "
              f"(TB {total / n_out / 1024:.1f} KB, min {st['min'] / 1024:.1f}, max {st['max'] / 1024:.1f}) [{status}]")
        if total > budget:
            problems.append(f"Tier {name} vuot ngan sach: {total} > {budget}")

    stills.sort(key=lambda s: s["file"])
    still_total = sum(s["bytes"] for s in stills)
    print(f"still: {len(stills)} anh {STILL_WIDTH}x{STILL_HEIGHT} q={STILL_QUALITY}, tong {still_total / 1024:.1f} KB")
    if still_total > STILL_BUDGET:
        problems.append(f"Anh still vuot ngan sach: {still_total} > {STILL_BUDGET}")
    if len(stills) != len(STILL_SOURCE_FRAMES):
        problems.append(f"So anh still {len(stills)} != {len(STILL_SOURCE_FRAMES)}")

    manifest = {
        "version": 3,
        "source": {
            "file": os.path.basename(args.src),
            "width": width,
            "height": height,
            "fps": round(fps * INTERPOLATION, 4),
            "sourceFps": fps,
            "frameCount": n_out,
            "sourceFrameCount": n_src,
            "duration": round(duration, 4),
            "clipStart": args.start,
            "clipEnd": args.end,
            "sourceFrameStart": first,
            "sourceFrameEnd": first + n_src - 1,
            "interpolation": INTERPOLATION,
            "interpolatedFrames": n_out - n_src,
        },
        "poster": {"file": "poster.webp", "width": POSTER_WIDTH, "height": POSTER_HEIGHT, "bytes": poster_bytes},
        "tiers": tier_meta,
        "stills": stills,
        "stillQuality": STILL_QUALITY,
        "stillWidth": STILL_WIDTH,
        "stillHeight": STILL_HEIGHT,
        "stillFrames": [f * INTERPOLATION for f in STILL_SOURCE_FRAMES],
        "sha256": sha,
    }
    manifest_path = os.path.join(out_dir, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)
        fh.write("\n")

    deploy_bytes = sum(t["bytes"] for t in tier_meta.values()) + poster_bytes + still_total
    print(f"Tong dung luong tinh (3 tier + poster + still): {deploy_bytes / 1048576:.2f} MB")
    print(f"Manifest: {manifest_path}")

    if problems:
        for p in problems:
            print("LOI:", p, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
