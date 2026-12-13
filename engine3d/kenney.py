"""Load Kenney CC0 .glb props (assets/kenney/...) into engine Meshes, no extra libraries.

    from engine3d import kenney as K
    K.add(m, "food-kit/barrel", xf=M(T(x, y, z), RY(a)), height=1.1)        # scale to a height in metres
    K.add(m, "furniture-kit/bench", xf=..., scale=1.0, mat="wood", mute=0.8)

Kenney models colour their faces from a small palette image (Textures/colormap.png) via UVs, or from a
material's baseColorFactor. We sample that colour per vertex (our meshes carry colour, not UVs), mute it
toward the show's palette, and the world ink pass outlines them like the rest of the set.
"""
import json
import os
import struct

import numpy as np
from PIL import Image

from engine3d.gl3d import MAT

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "kenney")
_CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
_NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
_CACHE = {}


def _quat_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def _node_mat(nd):
    if "matrix" in nd:
        return np.array(nd["matrix"], "f8").reshape(4, 4).T
    m = np.eye(4)
    s = np.diag(nd.get("scale", [1, 1, 1]) + [1])
    r = np.eye(4); r[:3, :3] = _quat_mat(nd.get("rotation", [0, 0, 0, 1]))
    t = np.eye(4); t[:3, 3] = nd.get("translation", [0, 0, 0])
    return t @ r @ s @ m


def load(name):
    """name like 'food-kit/barrel' -> (positions (N,3), normals (N,3), colours (N,3) 0..1), triangle soup, metres."""
    if name in _CACHE:
        return _CACHE[name]
    path = os.path.join(ROOT, name + ".glb")
    b = open(path, "rb").read()
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    o = 20 + jl
    bin_ = b[o + 8:o + 8 + struct.unpack("<I", b[o:o + 4])[0]] if o < len(b) else b""

    def acc(i):
        a = j["accessors"][i]; bv = j["bufferViews"][a["bufferView"]]
        dt = np.dtype(_CT[a["componentType"]]); nc = _NC[a["type"]]
        start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = bv.get("byteStride", 0) or dt.itemsize * nc
        raw = np.frombuffer(bin_, np.uint8, count=stride * (a["count"] - 1) + dt.itemsize * nc, offset=start)
        rows = np.lib.stride_tricks.as_strided(raw, (a["count"], dt.itemsize * nc), (stride, 1))
        out = np.ascontiguousarray(rows).view(dt).reshape(a["count"], nc).astype("f8")
        if a.get("normalized"):
            out /= np.iinfo(dt).max
        return out

    imgs = {}

    def tex_img(ti):
        src = j["textures"][ti]["source"]
        if src not in imgs:
            uri = j["images"][src]["uri"]
            imgs[src] = np.asarray(Image.open(os.path.join(os.path.dirname(path), uri)).convert("RGB"), "f8") / 255.0
        return imgs[src]

    P, N, C = [], [], []

    def walk(ni, parent):
        nd = j["nodes"][ni]
        mt = parent @ _node_mat(nd)
        if "mesh" in nd:
            for pr in j["meshes"][nd["mesh"]]["primitives"]:
                at = pr["attributes"]
                p = acc(at["POSITION"]); n = acc(at["NORMAL"]) if "NORMAL" in at else np.zeros_like(p)
                idx = acc(pr["indices"]).astype(int).ravel() if "indices" in pr else np.arange(len(p))
                mat = j["materials"][pr["material"]] if "material" in pr else {}
                pbr = mat.get("pbrMetallicRoughness", {})
                col = np.tile(np.array(pbr.get("baseColorFactor", [1, 1, 1, 1])[:3], "f8"), (len(p), 1))
                if "baseColorTexture" in pbr and "TEXCOORD_0" in at:
                    im = tex_img(pbr["baseColorTexture"]["index"])
                    uv = acc(at["TEXCOORD_0"])
                    h, w = im.shape[:2]
                    xs = np.clip((uv[:, 0] % 1.0) * w, 0, w - 1).astype(int)
                    ys = np.clip((uv[:, 1] % 1.0) * h, 0, h - 1).astype(int)
                    col = col * im[ys, xs]
                p4 = np.c_[p, np.ones(len(p))] @ mt.T
                nm = np.linalg.inv(mt[:3, :3]).T
                nn = n @ nm.T; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
                P.append(p4[idx, :3]); N.append(nn[idx]); C.append(col[idx])
        for c in nd.get("children", []):
            walk(c, mt)

    for ni in j["scenes"][j.get("scene", 0)]["nodes"]:
        walk(ni, np.eye(4))
    res = (np.concatenate(P), np.concatenate(N), np.concatenate(C))
    _CACHE[name] = res
    return res


def bounds(name):
    p = load(name)[0]
    return p.min(0), p.max(0)


def add(m, name, xf=None, scale=None, height=None, mat="solid", mute=0.82, tint=None, ground=True):
    """add a Kenney model to mesh m. height= scales it to that many metres tall; ground=True sits its base on y=0."""
    p, n, c = load(name)
    lo, hi = p.min(0), p.max(0)
    s = scale if scale is not None else (height / max(1e-6, hi[1] - lo[1]) if height else 1.0)
    q = p.copy()
    if ground:
        q[:, 1] -= lo[1]
    q *= s
    col = c.copy()
    if mute is not None:                       # pull toward grey and lift a little: the show's muted palette
        g = col @ np.array([0.299, 0.587, 0.114])
        col = g[:, None] + (col - g[:, None]) * mute
        col = col * 0.92 + 0.04
    if tint is not None:
        col = col * (np.asarray(tint, "f8") / (255.0 if max(tint) > 1 else 1.0))
    nn = n
    if xf is not None:
        xf = np.asarray(xf, "f8")
        q = (np.c_[q, np.ones(len(q))] @ xf.T)[:, :3]
        nm = np.linalg.inv(xf[:3, :3]).T
        nn = n @ nm.T; nn = nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12)
    mm = np.full((len(q), 1), float(MAT[mat] if isinstance(mat, str) else mat))
    m.parts.append(np.c_[q, nn, np.clip(col, 0, 1), mm].astype("f4"))
    return m
