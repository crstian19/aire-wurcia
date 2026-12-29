# /// script
# requires-python = "==3.13.*"
# dependencies = ["numpy", "scipy"]
# ///
"""Turns the airways and vessels of a real lung into grains of dust: public/lungs.bin.

Usage: uv run scripts/lungs-dust.py partof_BP3D_4.0_obj_99.zip partof_element_parts.txt
Both files: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/
BodyParts3D, (c) The Database Center for Life Science, CC BY 4.0.

Output: int16 x, y, z per grain, 32767 = 150 mm, sorted roughly from the windpipe to the tips.
The fine twigs are grown by this script: the atlas stops at the segmental branches.
"""
import collections, re, sys, zipfile
import numpy as np
from scipy.spatial import cKDTree

GRAINS = 60_000
rng = np.random.default_rng(3)
z = zipfile.ZipFile(sys.argv[1])
files = {re.sub(r".*/|\.obj", "", n): n for n in z.namelist() if n.endswith(".obj")}
parts = collections.defaultdict(set)
for line in open(sys.argv[2]).read().splitlines()[1:]:
    _, name, piece = line.split("\t")[:3]
    parts[name].add(piece)
air = sorted((parts["tracheobronchial tree"] | parts["trachea"]) & files.keys())
vessels = sorted(((parts["right lung"] | parts["left lung"]) & files.keys()) - set(air) - {"FJ2973"})  # a trunk cut like a box


def triangles(piece):
    v, f = [], []
    for line in z.read(files[piece]).decode().splitlines():
        if line.startswith("v "):
            v.append([float(x) for x in line.split()[1:4]])
        elif line.startswith("f "):
            i = [int(x.split("/")[0]) - 1 for x in line.split()[1:]]
            f += [[i[0], i[j], i[j + 1]] for j in range(1, len(i) - 1)]
    t = np.array(v)[np.array(f)]
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    a = np.linalg.norm(n, axis=1)
    t, n, a = t[a > 0], n[a > 0], a[a > 0]
    n /= a[:, None]
    # Flat lids where the atlas cuts a tube: many triangles facing exactly the same way.
    lid = ((n @ n.T > 0.9995) * a).sum(1) / a.sum() > 0.035
    return (t, a) if lid.all() else (t[~lid], a[~lid])


def sample(pieces, count):
    t, a = (np.concatenate(x) for x in zip(*map(triangles, pieces)))
    t = t[rng.choice(len(t), count, p=a / a.sum())]
    r, s = np.sqrt(rng.random(count))[:, None], rng.random(count)[:, None]
    return (1 - r) * t[:, 0] + r * (1 - s) * t[:, 1] + r * s * t[:, 2]


tubes = np.concatenate([sample(air, 12_000), sample(vessels, 24_000)])
tubes = tubes[tubes[:, 2] > 1112]
branches = tubes[(tubes[:, 2] < 1345) & (np.abs(tubes[:, 0]) > 24)]
tree = cKDTree(branches)

# Twigs: random spots close to a real branch, each joined to the nearest twig already grown.
box = np.array([branches.min(0) - 13, branches.max(0) + 13])
spots = box[0] + rng.random((160_000, 3)) * (box[1] - box[0])
near, foot = tree.query(spots)
keep = (near > 1.5) & (near < 14) & (np.abs(spots[:, 0]) > 16)
spots, near, foot = spots[keep][:7000], near[keep][:7000], foot[keep][:7000]
order = np.argsort(near)
spots, near, foot = spots[order], near[order], foot[order]
roots = branches[foot].copy()
for start in range(500, len(spots), 500):
    d, j = cKDTree(spots[:start]).query(spots[start : start + 500])
    closer = d < near[start : start + 500]
    roots[start : start + 500][closer] = spots[j[closer]]
length = np.linalg.norm(spots - roots, axis=1)
count = GRAINS - len(tubes)
i = rng.choice(len(spots), count, p=length / length.sum())
t = rng.random(count)[:, None]
twigs = roots[i] + (spots[i] - roots[i]) * t + rng.normal(0, 0.3, (count, 3))

grains = np.concatenate([tubes, twigs]) - [0, -95, 1255]
carina = np.array([0, 0, 38])
depth = np.where(grains[:, 2] > 38, 0.25 * (140 - grains[:, 2]) / 102, 0.25 + np.linalg.norm(grains - carina, axis=1) / 190)
depth[len(tubes):] += 0.22
grains = grains[np.argsort(depth + rng.random(len(grains)) * 0.75)]
(np.clip(grains / 150, -1, 1) * 32767).astype("<i2").tofile("public/lungs.bin")
print(len(grains), grains.min(0).round(), grains.max(0).round())
