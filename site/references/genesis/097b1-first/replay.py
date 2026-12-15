"""Verify the first Module 97 extract, including the historical lithium miss.

From site/, run python3 -B references/genesis/097b1-first/replay.py ../foundation.
No worktree reads or writes in Foundation. The only source executed is the
pinned, SHA-checked solver. Trace line events observe accepted iterates without
changing its stopping criteria, grid, seed, initial data or updates.
"""
from __future__ import annotations
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

for name in ("VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS"):
    os.environ[name] = "1"

import numpy as np

REV = "0b79d9652ea2080dbc36680363cd43be8392f82c"
REPO = sys.argv[1] if len(sys.argv) > 1 else "../foundation"
OUT = Path(__file__).resolve().parent


def sha(blob):
    return hashlib.sha256(blob).hexdigest()


def source(path):
    return subprocess.check_output(["git", "-C", REPO, "show", REV + ":" + path])


def receipt(stem):
    path = "experiments/lattice_physics/results/exp_lp097" + stem + "_results.json"
    raw = source(path)
    parsed = json.loads(raw)
    env = parsed["environment"]
    assert not env["git_worktree_dirty"]
    code = source(env["script_relpath"])
    assert sha(code) == env["script_sha256"]
    meta = dict(path=path, sha256=sha(raw), run=env["git_head"],
                driver=env["script_relpath"], driver_sha256=sha(code),
                module_sha256=env["lean_mod97_sha256"])
    return meta, parsed["parts"], code


a_meta, a, _ = receipt("a")
b_meta, b, solver = receipt("b1")
assert sha(solver) == "e4da799ee42bf5d94e049864e382172def13e0aad8ecd0c907783813ed3f8110"
namespace = {"__name__": "_pinned_b1", "__file__": b_meta["driver"]}
exec(compile(solver, b_meta["driver"], "exec"), namespace)
settle = namespace["settle_3d_lattice_atom"]
b1 = b["b1c_3d_lattice_atoms_and_wilson_dirac"]
grid_rows = b1["lattice_coulomb_refinement_vs_lp095"]
smooth = b1["living_vs_frozen_3D_atoms_smooth_branch"]
swap = b1["bosonic_vs_fermionic_Li_3D_N32"]
frames = bytearray()
spectra = {}


def capture(sym, grid, *, living=False, shared=False):
    z = {"H": 1, "He": 2, "Li": 3}[sym]
    reference = next(r for r in grid_rows[sym]["rows"] if r["N_grid"] == grid)
    target = reference["E_tot"]
    if living:
        target = smooth[sym]["E_living_Ha"]
    elif shared:
        target = swap["E_Li_bosonic_1s3_Ha"]
    run_id = sym + str(grid) + ("live" if living else "shared" if shared else "")
    record = []
    dv = (14 / (grid+1))**3
    count = -1
    # Record only initialized and accepted iterates. Deliberately store coordinates
    # in the solver's Cartesian order, with z the fastest-changing index.
    names = {"prev_Xa, prev_Xb = None, None", "accepted = True"}
    lines = {i for i, line in enumerate(solver.decode().splitlines(), 1) if line.strip() in names}

    def observe(local, step):
        x, fx = local["Xa"], local["FXa"]
        f = dv * (x.T @ fx)
        _, v = np.linalg.eigh((f + f.T) * 0.5)
        alpha = x @ v
        image = dict(iteration=step, energy=local["E"], residual=local["res"],
                     kMin=local["diag"]["K_min"], orbitals=[])
        for j in range(alpha.shape[1]):
            wave = alpha[:, j]
            mass = dv * (wave @ wave)
            assert abs(mass - 1) < 1e-9
            # Choice of overall real phase is arbitrary. Fix the largest-magnitude
            # voxel positive at each observation. Only relative signs are used.
            peak = float(wave[np.argmax(np.abs(wave))])
            normalized = wave / peak
            codes = np.rint(np.sign(normalized) * np.sqrt(abs(normalized)) * 127).astype(np.int8)
            decoded = codes.astype(float) / 127
            decoded = decoded * abs(decoded) * abs(peak)
            loss = float(np.sqrt(dv * np.sum((decoded - np.sign(peak)*wave)**2)))
            radius = float(dv * ((wave**2) @ local["r_grid"].ravel()))
            image["orbitals"].append(dict(offset=len(frames), peak=abs(peak),
                                           radius=radius, l2_error=loss))
            frames.extend(codes.tobytes())
        record.append(image)

    def trace(frame, event, arg):
        nonlocal count
        if frame.f_code is not settle.__code__:
            return None
        if event == "line" and frame.f_lineno in lines:
            count += 1
            if count in (0, 1, 2, 3, 5, 7, 10, 14, 18, 22, 28, 36, 45, 56, 70, 88, 110, 140, 175):
                observe(frame.f_locals, count)
        elif event == "return" and count >= 0 and record[-1]["iteration"] != count:
            observe(frame.f_locals, count)
        return trace

    old = sys.gettrace()
    try:
        sys.settrace(trace)
        result = settle(Z=z, N_grid=grid, L_box=14.0, living=living, bosonic=shared,
                        max_iter=70 if living or shared else 450)
    finally:
        sys.settrace(old)
    delta = abs(result["E_tot"] - target)
    assert delta < 1e-9 and abs(record[-1]["energy"] - target) < 1e-9, (run_id, delta)
    for orb, reading in zip(result["alpha_orbitals"], record[-1]["orbitals"], strict=True):
        assert abs(orb["mean_r_bohr"] - reading["radius"]) < 1e-9
    spectra[run_id] = dict(atom=sym, grid=grid, living=living, shared=shared,
                           receipt_energy=target, absolute_difference=delta,
                           final=result, frames=record)
    print(run_id, len(record), "frames, endpoint", result["E_tot"], "Δ", delta, flush=True)


for atom in ("H", "He", "Li"):
    capture(atom, 24)
    if atom != "H":
        capture(atom, 24, living=True)
capture("Li", 32)
capture("Li", 32, shared=True)
meta = dict(schema="genesis.atomic/1", revision=REV,
            attribution="EXP-LP-097A and 097B1, Foundation, Project 89 and contributors.",
            receipts=[a_meta, b_meta],
            scope="PRELIMINARY / EXPLORATORY. Finite-grid variational models. The exchange rule, Hamiltonian, spin partition and nuclear charges are inputs.",
            encoding="Signed int8 in xyz order (z fastest), N cubed per orbital. Divide by 127 and multiply by its absolute value and orbital peak. Peak voxel sign fixed positive. Only alpha spin shown. Radii and energies use unquantized fields.",
            fields_sha256=sha(frames), fields_bytes=len(frames),
            spectra=spectra, refinement=grid_rows, smooth=smooth, exchange=swap,
            flux=b["b1b_living_dielectric_and_nogo_wall2"]["nogo_wall2_filament_refinement"],
            bag=namespace["B_BAG"], positive_transfer=a["a1_os_and_nogo_wall1"]["cases"],
            exact_diagonalization=a["a3_ed_vs_stiefel_and_pauli_shells"]["benchmarks"])
for name, blob in [("atomic.bin", frames), ("atomic.json",
        (json.dumps(meta, indent=2, allow_nan=False, ensure_ascii=False)+"\n").encode())]:
    print(name, len(blob), sha(blob))
    if (OUT/name).read_bytes() != blob:
        raise ValueError("The original field archive differs at " + name)
