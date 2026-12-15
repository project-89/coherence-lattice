"""Independent numerical check for the browser's three-centre electronic solver.

Use only the pinned LP-096 integral API in a new external scratch directory.
The reference many-electron solver builds creation and annihilation operators
on all 64 occupation words, then restricts to two up and one down electrons.
The browser instead contracts nonorthogonal first-quantized products directly.

From the repository root, verify the separate exploratory Compass example with
    scratch=$(mktemp -d)
    nice -n 15 python3 -B site/scripts/genesis_molecule_reference.py ../coherence-worktrees/wt-foundation-rung25 "$scratch/reference" --compass --check
Omit --check to regenerate only the Compass record and its sidecar.
"""
from pathlib import Path
import argparse
import ctypes
import hashlib
import json
import math
import sys

# This loader pins the three Git blobs and sets single-thread BLAS limits.
from genesis_matter_replay import load, PIN, RUN, RECEIPT
import numpy as np


def operators():
    words = [w for w in range(64) if (w & 0b010101).bit_count() == 2
             and (w & 0b101010).bit_count() == 1]
    annihilate = np.zeros((6, 64, 64))
    for k in range(6):
        bit = 1 << k
        for w in range(64):
            if w & bit:
                annihilate[k, w ^ bit, w] = (-1) ** ((w & (bit - 1)).bit_count())
    a = annihilate.reshape(3, 2, 64, 64)
    cut = a[:, :, :, words]
    one = np.einsum('aswi,bswj->abij', cut, cut)
    # For ERI (ab|cd), the annihilations on a ket act in order b then d.
    twice = np.einsum('ctuv,asvj->asctuj', a, cut, optimize=True)
    two = .5 * np.einsum('asctui,bsdtuj->abcdij', twice, twice, optimize=True)
    return one, two


def double(x):
    return x.ctypes.data_as(ctypes.POINTER(ctypes.c_double))


def reference(lib, basis):
    one, two = operators()
    args = [basis['n_shells']]
    for name in ('sh_atom', 'sh_L', 'sh_ao0', 'sh_p0', 'sh_np'):
        args.append(basis[name].ctypes.data_as(ctypes.POINTER(ctypes.c_int)))
    args.extend([double(basis['prim_exp']), double(basis['prim_coef']), basis['n_ao']])
    charges = np.ones(3)

    def solve(x):
        xyz = np.zeros((3, 3))
        xyz[:, :2] = np.asarray(x).reshape(3, 2)
        S, T, V = np.empty((3, 3, 3))
        eri = np.empty((3, 3, 3, 3))
        lib.c_compute_1e(3, double(xyz), double(charges), *args, double(S), double(T), double(V))
        lib.c_build_eri_tensor(double(xyz), *args, double(eri))
        s, U = np.linalg.eigh(S)
        L = (U / np.sqrt(s)) @ U.T
        h = L.T @ (T+V) @ L
        g = np.einsum('ijkl,ia,jb,kc,ld->abcd', eri, L, L, L, L, optimize=True)
        H = np.einsum('ab,abij->ij', h, one) + np.einsum('abcd,abcdij->ij', g, two)
        levels, vectors = np.linalg.eigh(H)
        c = vectors[:, 0]
        P = L @ np.einsum('abij,i,j->ab', one, c, c) @ L.T
        if abs(np.trace(S @ P) - 3) > 1e-10:
            raise ValueError('Electron count')
        nuclear = sum(1/np.linalg.norm(xyz[i]-xyz[j]) for i in range(3) for j in range(i))
        return levels+nuclear, P

    return solve


def forces(solve, x, step):
    def component(d):
        energy = lambda a: solve(x + a * d)[0][0]
        return (energy(2) - 8*energy(1) + 8*energy(-1) - energy(-2)) / (12*step)
    return np.array([component(d) for d in np.eye(6)*step])


def geometries():
    yield [0, 0, 1.4, 0, 7.3, 0]
    yield [-1.7, 0, 0, 0, 1.7, 0]
    yield [-1.2, 0, 0, .2, 1.7, -.3]
    yield [0, 0, 2, 0, 1, math.sqrt(3)]  # tied roots, no unique gradient
    for i in range(24):
        r = 1.03 + ((i * 11) % 19)*.061
        R = 1.22 + ((i * 13) % 17)*.27
        phi = math.radians(48 + (i * 23) % 131)
        yield [r, 0, 0, 0, R*math.cos(phi), R*math.sin(phi)]


COMPASS_OFFSET = .988


def flight_check(solve, lp, lib, bse, scratch, *, compass_dt=None):
    """Complete launches with finite-difference forces and a fresh H₂ reference."""
    charges = np.ones(2)
    basis = lp.build_basis(lib, bse, charges, 'STO-3G')
    def pair(distance):
        coords = np.array([[0., 0., 0.], [distance, 0., 0.]])
        return lp.solve_2e_fci_gaussian(lib, coords, charges, basis, need_grad=True)

    lo, hi = 1.25, 1.6
    for _ in range(48):
        r = (lo+hi)/2
        if pair(r)['grad_fci'][1, 0] > 0:
            hi = r
        else:
            lo = r
    bond = (lo+hi)/2
    single = lp.build_basis(lib, bse, np.ones(1), 'STO-3G')
    atom = lp.solve_scf(lib, np.zeros((1, 3)), np.ones(1), single, mult=2, uhf=True)['E']
    zero = pair(bond)['E_FCI'] + atom
    alpha = (2*math.pi*lp.HESS_AU_TO_CM1*299792458e-13)**2
    h, d = lp.ATOMIC_MASSES[1], lp.DEUTERIUM_MASS
    m = np.array([h, h, d])
    step, radius = .0004, 6.6
    dt, offsets = (.03, (.8, 1.)) if compass_dt is None else (compass_dt, (COMPASS_OFFSET,))
    samples = []
    for offset in offsets:
        x = np.array([[-bond/2, 0.], [bond/2, 0.], [math.sqrt(radius**2-offset**2), offset]])
        speed = math.sqrt(2*alpha*30/lp.HA_TO_KCAL*(.5/h+1/d))
        v = np.array([[0., 0.], [0., 0.], [-speed, 0.]])
        x -= np.average(x, axis=0, weights=m)
        v -= np.average(v, axis=0, weights=m)
        trial = dict(offset=offset, samples=[])
        a = np.zeros_like(x)
        with (scratch/f'offset-{offset}.jsonl').open('w') as raw:
            for k in range(1+round(72/dt)):
                if k:
                    x += dt*(v + dt*a/2)
                levels, _ = solve(x)
                if levels[1]-levels[0] < .01:
                    raise ValueError('Reference flight met the electronic gap guard')
                next_a = alpha*forces(solve, x.ravel(), step).reshape(3, 2)/m[:, None]
                if k:
                    v += dt*(a+next_a)/2
                a = next_a
                V = (levels[0]-zero)*lp.HA_TO_KCAL
                T = np.dot(m, np.sum(v*v, axis=1))*.5*lp.HA_TO_KCAL/alpha
                sample = dict(k=k, x=x.ravel().tolist(), v=v.ravel().tolist(), V=V, T=T)
                print(json.dumps(sample, allow_nan=False), file=raw)
                # Search all three fragmentations directly. A pair must be
                # isolated from the other charge, receding and bound.
                for free in range(3):
                    i, j = [u for u in range(3) if u != free]
                    if min(np.linalg.norm(x[t]-x[free]) for t in [i, j]) < 5:
                        continue
                    r = x[free]-np.average(x[[i, j]], axis=0, weights=m[[i, j]])
                    u = v[free]-np.average(v[[i, j]], axis=0, weights=m[[i, j]])
                    if np.linalg.norm(r) < radius or np.dot(r, u) <= 0:
                        continue
                    internal = .5*np.dot(v[i]-v[j], v[i]-v[j])/(1/m[i]+1/m[j])/alpha
                    if pair(np.linalg.norm(x[i]-x[j]))['E_FCI'] + internal < 2*atom:
                        trial['pair'] = 'ABC'[i]+'ABC'[j]
                        if compass_dt is not None:
                            trial.update(dt_fs=dt, steps=k, time_fs=k*dt,
                                         angle=math.degrees(math.atan2(u[1], -u[0])))
                        break
                if not k % 100 or 'pair' in trial:
                    trial['samples'].append(sample)
                if 'pair' in trial:
                    break
        if 'pair' not in trial:
            raise ValueError('No detected exit in reference trajectory')
        samples.append(trial)
    return {
        'evidence': 'PRELIMINARY / EXPLORATORY',
        'method': 'Independent C99 plus NumPy calculation at every geometry. Velocity Verlet with five-point energy differences for nuclear forces. D + H₂, 30 kcal/mol, horizontal target at equilibrium. Sample every 100 steps and at detection.',
        'bond': bond, 'zero': zero, 'dt_fs': dt, 'differenceStep_bohr': step, 'radius': radius,
        'units': 'x and offset in a₀, velocities in a₀/fs, zero in Eh, V and T in kcal/mol.',
        'shots': samples,
    }


def compass_check(solve, lp, lib, bse, scratch, provenance):
    shots, finer = [], []
    for dt in (.03, .015, .0075, .00375):
        directory = scratch/f'dt-{dt}'
        directory.mkdir()
        run = flight_check(solve, lp, lib, bse, directory, compass_dt=dt)
        shot = run['shots'][0]
        if dt < .015:
            shot['samples'] = shot['samples'][-1:]
            finer.append(shot)
        else:
            shots.append(shot)
        print(dt, shot['steps'], shot['time_fs'], shot['pair'], shot['angle'], flush=True)
    return {
        'evidence': 'PRELIMINARY / EXPLORATORY',
        'selection': 'The 0.988 bohr offset was selected after probing a channel boundary in the JavaScript solver.',
        'scope': 'Independent same-basis reference for one teaching example. Selection precludes a blind comparison. Classical nuclei on one STO-3G electronic surface. No experimental rates or adaptive-solver performance estimates.',
        'provenance': provenance,
        'method': 'Pinned LP-096 C99 Gaussian integrals and independent NumPy occupation-space diagonalization at each geometry. Velocity Verlet with five-point energy differences. The separated pair must recede from the free atom and remain bound in an isolated two-body check. Save every 100 steps and detection in shots, only detection in finer.',
        'launch': dict(incident=30, impact=COMPASS_OFFSET, isotope='D', orientation=0, vibration=0, phase=0),
        'bond': run['bond'], 'zero': run['zero'], 'differenceStep_bohr': run['differenceStep_bohr'],
        'radius': run['radius'],
        'units': 'Lengths in bohr. Time in fs. Frames x and v ordered Ax, Ay, Bx, By, Cx, Cy with velocities in bohr/fs. V and T, incident energy and vibration in kcal/mol. Zero in hartree. Angles in degrees. Exit angle uses the velocity of the free atom relative to the pair centre of mass, measured from negative x towards positive y.',
        'shots': shots, 'finer': finer,
    }


def generate(lp, lib, bse, receipt, kernel, scratch, *, compass=False):
    basis = lp.build_basis(lib, bse, np.ones(3), 'STO-3G')
    terms = [[a, c*(2*a/math.pi)**.75]
             for a, c in zip(basis['prim_exp'][:3], basis['prim_coef'][:3])]
    p = receipt['provenance']
    parameters = {
        'provenance': {
            'evidence': 'PRELIMINARY / EXPLORATORY',
            'source': 'LP-096 R1 H STO-3G basis, atomic masses and unit conventions',
            'attribution': 'MolSSI Basis Set Exchange via Michael Sharpe and contributors, Project 89 Foundation.',
            'repo': 'project-89/Foundation', 'revision': PIN, 'runRevision': RUN,
            'receiptSHA256': RECEIPT, 'driverSHA256': p['driver_sha256'],
            'basisSHA256': p['bse_pople_basis_v1_sha256'],
            'generator': 'site/scripts/genesis_molecule_reference.py',
        },
        'basis': 'STO-3G', 'terms': terms,
        'masses': {'H': lp.ATOMIC_MASSES[1], 'D': lp.DEUTERIUM_MASS},
        'kcalPerHartree': lp.HA_TO_KCAL,
        'acceleration': (lp.HESS_AU_TO_CM1*math.tau*299792458e-13)**2,
        'units': 'Mass u. Terms are [exponent, coefficient including primitive normalization] for one contracted 1s function on each H or D. Atomic units. Acceleration converts hartree/(u a₀) to a₀/fs².',
    }
    solve = reference(lib, basis)
    if compass:
        provenance = dict(parameters['provenance'], c99SHA256=kernel,
                          python=sys.version.split()[0], numpy=np.__version__)
        return (compass_check(solve, lp, lib, bse, scratch, provenance),)
    rows = []
    for x in geometries():
        levels, P = solve(x)
        row = {'x': x, 'energies': levels.tolist()}
        if levels[1]-levels[0] > 1e-7:
            row.update(P=P.ravel().tolist(), force=forces(solve, np.array(x), .0004).tolist(),
                       refined=forces(solve, np.array(x), .0002).tolist())
        rows.append(row)
    data = {
        'evidence': 'PRELIMINARY / EXPLORATORY',
        'method': 'Pinned LP-096 C99 atomic orbital integrals. Independent NumPy many-electron Hamiltonian built with fermionic operators after symmetric orthogonalization. Nine total energies in hartree, row-major density and five-point negative gradients at 0.0004 and 0.0002 a₀. Tied roots omit density and gradient.',
        'coordinates': '[xA,yA,xB,yB,xC,yC] in a₀', 'c99SHA256': kernel,
        'python': sys.version.split()[0], 'numpy': np.__version__, 'rows': rows,
    }
    return parameters, data, flight_check(solve, lp, lib, bse, scratch)


def main():
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('foundation', type=Path)
    cli.add_argument('scratch', type=Path, help='A new external directory to keep raw calculations')
    cli.add_argument('--check', action='store_true', help='Compare generated bytes with the portal and leave it unchanged')
    cli.add_argument('--compass', action='store_true', help='Only the exploratory 0.988 bohr offset at four time steps')
    cfg = cli.parse_args()
    site = Path(__file__).resolve().parents[1]
    scratch = cfg.scratch.resolve()
    if scratch.is_relative_to(site.parent) or scratch.is_relative_to(cfg.foundation.resolve()):
        cli.error('Use an external scratch directory')
    scratch.mkdir(parents=True, exist_ok=False)
    receipt, source, bse = load(cfg.foundation)
    (scratch/'lp096_api.py').write_text(source)
    (scratch/'basis.json').write_bytes(bse)
    sys.path.insert(0, str(scratch))
    import lp096_api as lp
    library, digest = lp.compile_c99_kernel(scratch)
    if digest != receipt['provenance']['c99_kernel_sha256']:
        raise ValueError('Unexpected C99 source')
    data = generate(lp, lp.get_c99_lib(library), lp.load_bse_bases(scratch/'basis.json'),
                    receipt, digest, scratch, compass=cfg.compass)
    target = site/'public/data/genesis'
    names = ('compass-reference.json',) if cfg.compass else ('molecule.json', 'molecule-checks.json', 'molecule-flight.json')
    for name, item in zip(names, data, strict=True):
        raw = (json.dumps(item, separators=(',', ':'), allow_nan=False, ensure_ascii=False)+'\n').encode()
        checksum = (hashlib.sha256(raw).hexdigest()+'  '+name+'\n').encode()
        for key, value in [(name, raw), (name+'.sha256', checksum)]:
            (scratch/key).write_bytes(value)
            if cfg.check:
                if (target/key).read_bytes() != value:
                    raise ValueError('Byte mismatch in '+key)
            else:
                (target/key).write_bytes(value)
        print(checksum.decode().strip())


if __name__ == '__main__':
    main()
