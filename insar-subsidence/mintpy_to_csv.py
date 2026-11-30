#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
แปลงไฟล์ geo_timeseries.h5 ของ MintPy เป็น CSV แบบกว้าง สำหรับเว็บแอป
"ติดตามการทรุดตัวของแผ่นดิน (InSAR)"

ผลลัพธ์:  point_id,lat,lon,coherence,YYYY-MM-DD,YYYY-MM-DD,...
  - ค่าในเซลล์ = การเคลื่อนตัวสะสมตามแนวการมอง (LOS) หน่วยมิลลิเมตร เทียบกับวันแรก
  - ทิศของค่าตาม MintPy: ค่าบวก = เคลื่อนเข้าหาดาวเทียม, ค่าลบ = เคลื่อนออก (มักหมายถึงทรุด)
    ในแอปให้เลือก "ค่าลบ = ทรุด"

ตัวอย่าง:
  python mintpy_to_csv.py geo/geo_timeseries_ERA5_ramp_demErr.h5 \
      --tcoh geo/geo_temporalCoherence.h5 --min-tcoh 0.7 --step 3 -o points_wide.csv

  python mintpy_to_csv.py geo_timeseries.h5 --bbox 14.90 14.98 100.22 100.32 --max-points 20000

ต้องใช้: Python 3.8+, numpy, h5py   (pip install numpy h5py)
"""
import argparse
import csv
import sys

try:
    import h5py
    import numpy as np
except ImportError:  # pragma: no cover
    sys.exit("ต้องติดตั้ง numpy และ h5py ก่อน:  pip install numpy h5py")


def _attr(attrs, key, default=None):
    v = attrs.get(key, default)
    if isinstance(v, bytes):
        v = v.decode()
    return v


def read_dates(f):
    if "date" not in f:
        sys.exit("ไม่พบ dataset 'date' ในไฟล์ — ไฟล์นี้อาจไม่ใช่ timeseries ของ MintPy")
    out = []
    for d in f["date"][:]:
        s = d.decode() if isinstance(d, bytes) else str(d)
        out.append(f"{s[0:4]}-{s[4:6]}-{s[6:8]}")
    return out


def geo_grid(attrs):
    """คืนค่า (lat0, dlat, lon0, dlon) ของจุดกึ่งกลางพิกเซล (pixel center)."""
    try:
        x0, y0 = float(_attr(attrs, "X_FIRST")), float(_attr(attrs, "Y_FIRST"))
        dx, dy = float(_attr(attrs, "X_STEP")), float(_attr(attrs, "Y_STEP"))
    except (TypeError, ValueError):
        sys.exit("ไม่พบ X_FIRST/Y_FIRST/X_STEP/Y_STEP — ต้องใช้ไฟล์ที่ geocode แล้ว (geo_timeseries*.h5) "
                 "ให้รัน geocode.py หรือขั้นตอน geocode ของ smallbaselineApp.py ก่อน")
    unit = (_attr(attrs, "X_UNIT", "degrees") or "degrees").lower()
    if not unit.startswith("deg"):
        sys.exit(f"พิกัดของไฟล์เป็นหน่วย {unit} (ไม่ใช่องศา) — กรุณา geocode เป็น WGS84 (EPSG:4326)")
    # MintPy: X_FIRST/Y_FIRST อ้างถึงมุมบนซ้ายของพิกเซลแรก จึงบวกครึ่งพิกเซลเพื่อได้จุดกึ่งกลาง
    return y0 + dy / 2.0, dy, x0 + dx / 2.0, dx


def bbox_slices(lat0, dlat, lon0, dlon, nrow, ncol, bbox):
    if not bbox:
        return slice(0, nrow), slice(0, ncol)
    s, n, w, e = bbox
    rows = sorted([int(np.floor((n - lat0) / dlat)), int(np.ceil((s - lat0) / dlat))])
    cols = sorted([int(np.floor((w - lon0) / dlon)), int(np.ceil((e - lon0) / dlon))])
    r0, r1 = max(0, rows[0]), min(nrow, rows[1] + 1)
    c0, c1 = max(0, cols[0]), min(ncol, cols[1] + 1)
    if r0 >= r1 or c0 >= c1:
        sys.exit("ขอบเขต --bbox ไม่ทับซ้อนกับพื้นที่ของไฟล์")
    return slice(r0, r1), slice(c0, c1)


def main(argv=None):
    ap = argparse.ArgumentParser(description="แปลง MintPy geo_timeseries.h5 เป็น CSV แบบกว้าง (หน่วย มม.)")
    ap.add_argument("timeseries", help="ไฟล์ geo_timeseries*.h5 ของ MintPy")
    ap.add_argument("-o", "--out", default="points_wide.csv", help="ไฟล์ CSV ผลลัพธ์ (ค่าเริ่มต้น points_wide.csv)")
    ap.add_argument("--tcoh", help="ไฟล์ temporal coherence ที่ geocode แล้ว เช่น geo_temporalCoherence.h5")
    ap.add_argument("--min-tcoh", type=float, default=None,
                    help="ตัดพิกเซลที่ temporal coherence ต่ำกว่าค่านี้ (เช่น 0.7) ต้องใช้คู่กับ --tcoh")
    ap.add_argument("--mask", help="ไฟล์ mask (เช่น geo_maskTempCoh.h5) เก็บเฉพาะพิกเซลที่ค่า mask ไม่ใช่ 0")
    ap.add_argument("--step", type=int, default=1, help="เลือกทุก ๆ N พิกเซล เพื่อลดจำนวนจุด (ค่าเริ่มต้น 1)")
    ap.add_argument("--bbox", type=float, nargs=4, metavar=("S", "N", "W", "E"),
                    help="ตัดพื้นที่: ละติจูดใต้ เหนือ ลองจิจูดตะวันตก ตะวันออก")
    ap.add_argument("--max-points", type=int, default=50000,
                    help="จำนวนจุดสูงสุด หากเกินจะเพิ่ม step อัตโนมัติ (ค่าเริ่มต้น 50000; 0 = ไม่จำกัด)")
    ap.add_argument("--decimals", type=int, default=2, help="จำนวนทศนิยมของค่า มม. (ค่าเริ่มต้น 2)")
    ap.add_argument("--dataset", default="timeseries", help="ชื่อ dataset (ค่าเริ่มต้น timeseries)")
    a = ap.parse_args(argv)

    if a.min_tcoh is not None and not a.tcoh:
        ap.error("--min-tcoh ต้องใช้คู่กับ --tcoh")
    if a.step < 1:
        ap.error("--step ต้องไม่น้อยกว่า 1")

    with h5py.File(a.timeseries, "r") as f:
        if a.dataset not in f:
            sys.exit(f"ไม่พบ dataset '{a.dataset}' ในไฟล์ (มี: {', '.join(f.keys())})")
        ds = f[a.dataset]
        if ds.ndim != 3:
            sys.exit(f"dataset '{a.dataset}' ต้องมี 3 มิติ (วันที่, แถว, คอลัมน์) แต่พบ {ds.shape}")
        attrs = dict(f.attrs)
        dates = read_dates(f)
        nd, nrow, ncol = ds.shape
        if len(dates) != nd:
            sys.exit("จำนวนวันที่ไม่ตรงกับจำนวนชั้นของ timeseries")
        lat0, dlat, lon0, dlon = geo_grid(attrs)
        rs, cs = bbox_slices(lat0, dlat, lon0, dlon, nrow, ncol, a.bbox)

        step = a.step
        n_area = (rs.stop - rs.start) * (cs.stop - cs.start)
        if a.max_points and n_area / step ** 2 > a.max_points:
            step = int(np.ceil(np.sqrt(n_area / a.max_points)))
            print(f"[i] พื้นที่มี {n_area:,} พิกเซล ปรับ step เป็น {step} เพื่อไม่ให้เกิน {a.max_points:,} จุด")
        rs = slice(rs.start, rs.stop, step)
        cs = slice(cs.start, cs.stop, step)

        ref_date = _attr(attrs, "REF_DATE")
        unit = (_attr(attrs, "UNIT", "m") or "m").lower()
        scale = {"m": 1000.0, "cm": 10.0, "mm": 1.0}.get(unit)
        if scale is None:
            sys.exit(f"ไม่รู้จักหน่วย UNIT={unit}")
        # read cube in chunks of dates to keep memory bounded
        rows_idx = np.arange(nrow)[rs]
        cols_idx = np.arange(ncol)[cs]
        cube = np.empty((nd, len(rows_idx), len(cols_idx)), dtype=np.float32)
        for k in range(nd):
            cube[k] = ds[k, rs, cs]

    cube *= scale  # -> mm
    # make cumulative relative to the first date (MintPy usually already is; harmless otherwise)
    cube -= cube[0:1]

    tcoh = None
    if a.tcoh:
        with h5py.File(a.tcoh, "r") as g:
            key = "temporalCoherence" if "temporalCoherence" in g else list(g.keys())[0]
            tc = g[key]
            if tc.shape != (nrow, ncol):
                sys.exit(f"ขนาดของ {a.tcoh} {tc.shape} ไม่ตรงกับ timeseries {(nrow, ncol)}")
            tcoh = tc[rs, cs].astype(np.float32)

    valid = np.all(np.isfinite(cube), axis=0) & np.any(cube != 0, axis=0)
    if a.mask:
        with h5py.File(a.mask, "r") as g:
            key = "mask" if "mask" in g else list(g.keys())[0]
            valid &= g[key][rs, cs].astype(bool)
    n_before = int(valid.sum())
    if tcoh is not None and a.min_tcoh is not None:
        valid &= np.isfinite(tcoh) & (tcoh >= a.min_tcoh)
    rr, cc = np.nonzero(valid)
    if rr.size == 0:
        sys.exit("ไม่มีพิกเซลที่ผ่านเงื่อนไข — ลองลด --min-tcoh หรือตรวจ --bbox")

    lats = lat0 + rows_idx[rr] * dlat
    lons = lon0 + cols_idx[cc] * dlon
    fmt = f"{{:.{a.decimals}f}}"
    with open(a.out, "w", newline="", encoding="utf-8") as fo:
        w = csv.writer(fo)
        header = ["point_id", "lat", "lon"] + (["coherence"] if tcoh is not None else []) + dates
        w.writerow(header)
        for i, (r, c) in enumerate(zip(rr, cc)):
            row = [f"P{i + 1:06d}", f"{lats[i]:.6f}", f"{lons[i]:.6f}"]
            if tcoh is not None:
                row.append(f"{tcoh[r, c]:.3f}")
            row += [fmt.format(v) if np.isfinite(v) else "" for v in cube[:, r, c]]
            w.writerow(row)

    print(f"[✓] เขียน {rr.size:,} จุด × {len(dates)} วันที่ ลงไฟล์ {a.out}")
    if a.min_tcoh is not None:
        print(f"    กรอง temporal coherence < {a.min_tcoh}: ตัดออก {n_before - rr.size:,} จุด")
    print(f"    ช่วงวันที่ {dates[0]} ถึง {dates[-1]}" + (f" • วันอ้างอิงของ MintPy: {ref_date}" if ref_date else ""))
    print("    ค่าเป็นแนวการมอง (LOS) หน่วย มม. ทิศแบบ MintPy (ค่าลบ = เคลื่อนออกจากดาวเทียม/ทรุด)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
