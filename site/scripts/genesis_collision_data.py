"""Sample the LP-096 R1 Hamiltonian for the Genesis collinear collision instrument.

Read only pinned Git blobs. A new external scratch directory keeps the compiled
driver, the unrounded solved points and two direct Born–Oppenheimer trajectories.
This is an educational extension, not a rerun of the confirmatory gates.
"""
import argparse
import base64
import hashlib
import json
import math
from pathlib import Path
import sys

# Sets the BLAS thread limits before importing NumPy or the pinned driver.
from genesis_matter_replay import load, reference
from genesis_matter_data import functions, provenance, OUT


# Same knots on the two axes. The force field is only defined where at least
# one adjacent pair is short. Long, doubly stretched UHF geometries are omitted.
KNOTS = [x/100 for x in [*range(90, 222, 3), *range(222, 366, 6),
                         *range(366, 510, 12), *range(510, 703, 16)]]
SHORT = KNOTS.index(2.22)
JACOBI = 6.6
PACK = 20000
BASIS = '6-31G(d,p)'


def assemble(archive, lp, lib, bse, trace):
    np = lp.np
    kcal = lp.HA_TO_KCAL
    # Match the LP-096 reference (optimized H₂ + isolated D) explicitly.
    pair, h2, _ = lp.optimize_min(lib, bse, np.array([[0., 0., -.7], [0., 0., .7]]),
                                  np.ones(2), BASIS)
    atom = lp.solve_scf(lib, np.zeros((1, 3)), np.ones(1),
                        lp.build_basis(lib, bse, np.ones(1), BASIS), mult=2, uhf=True)
    zero = float(h2['E'] + atom['E'])
    re = float(np.linalg.norm(pair[1] - pair[0]))
    r1 = archive['T2_reactions']['R1_H2_plus_D']
    if abs((r1['irc']['E_ts'] - zero) * kcal - r1['barrier_kcal']) > 1e-8:
        raise ValueError('Separated H₂ + D reference differs from R1')
    z = np.ones(3)
    basis = lp.build_basis(lib, bse, z, BASIS)
    orbitals = list(functions(lib, basis))
    keep = [i for i, (_, lx, ly, _, _) in enumerate(orbitals) if not lx and not ly]
    terms = [orbitals[i][-1] for i in keep[:3]]
    omitted = sorted(set(range(len(orbitals))) - set(keep))
    stats = dict(points=0, maxSCF=0., maxTransverseP=0., maxCountError=0.,
                 maxSpinSquared=0., maxNetGradient=0.)
    positions = np.zeros((3, 3))

    def solve(a, b, section):
        positions[:, 2] = [-a, 0., b]
        r = lp.solve_scf(lib, positions, z, basis, mult=2, uhf=True,
                         tol=1e-10, need_grad=True)
        c = [lp.pair_coherence_metrics(lib, r['D_low'], r['S'], basis, i, i+1)['c_AB']
             for i in (0, 1)]
        block = r['Ptot'][np.ix_(keep, keep)]
        grad = r['grad'][:, 2]
        row = [(r['E']-zero)*kcal, -grad[0]*kcal, grad[2]*kcal, *c, r['S2']]
        lower = block[np.tril_indices(9)]
        trace.write(json.dumps([section, a, b, r['err'], *row, *lower], allow_nan=False) + '\n')
        stats['points'] += 1
        stats['maxSCF'] = max(stats['maxSCF'], r['err'])
        stats['maxTransverseP'] = max(stats['maxTransverseP'], float(np.abs(r['Ptot'][omitted]).max()))
        stats['maxCountError'] = max(stats['maxCountError'], abs(float(np.trace(r['Ptot'] @ r['S'])) - 3))
        stats['maxSpinSquared'] = max(stats['maxSpinSquared'], float(r['S2']))
        stats['maxNetGradient'] = max(stats['maxNetGradient'], abs(float(sum(grad))))
        if r['err'] > 1e-10 or stats['maxTransverseP'] > 1e-8 or stats['maxCountError'] > 1e-8:
            raise ValueError(f'Bad electronic solution at {a}, {b}')
        return row, lower

    def compact(row):
        return [round(float(v), 9 if i < 3 else 7) for i, v in enumerate(row)]

    grid, matrices = [], []
    for i, a in enumerate(KNOTS[:SHORT+1]):
        if i % 10 == 0:
            print(f'Short coordinate {i+1}/{SHORT+1}', flush=True)
        for j in range(i, len(KNOTS)):
            row, density = solve(a, KNOTS[j], 'surface')
            grid.append(compact(row))
            if i % 2 == 0 and j % 2 == 0:
                matrices.append(density)
    packed = np.rint(PACK * np.asarray(matrices))
    if np.abs(packed).max() > 32767:
        raise ValueError('Density matrix out of bounds')
    # Independent off-grid calculations. Include every R1 IRC point as well as
    # a stratified sample of interior cells on and off the symmetry diagonal.
    verification, columns = [], []
    # Independent numerical line integrals of the unrounded UHF density.
    # No coarse grid interpolation, int16 packing or analytical projection.
    nodes, weights = np.polynomial.legendre.leggauss(400)
    def column(block, a, b, z, radius):
        functions = []
        for i in keep:
            index, _, _, lz, terms = orbitals[i]
            dz = z - (-a, 0., b)[index]
            d2 = (nodes * 10)**2 + radius**2 + dz**2
            functions.append(dz**lz * sum(c*np.exp(-alpha*d2) for alpha, c in terms))
        phi = np.array(functions)
        return round(float((phi * (block @ phi)).sum(axis=0) @ (10*weights)), 9)

    for pt in reference(archive, 'R1')['images']:
        a, b = pt['r_break'], pt['r_form']
        row, lower = solve(a, b, 'path')
        block = np.zeros((9, 9))
        block[np.tril_indices(9)] = lower
        block = block + np.tril(block, -1).T
        columns.append([column(block, a, b, z, r) for z, r in ((0., 0.), (-a/2, 0.), (b/2, .4))])
        if max(abs(row[0] - (pt['E'] - zero)*kcal), abs(row[3] - pt['break']['c_AB']),
               abs(row[4] - pt['form']['c_AB'])) > 1e-7:
            raise ValueError('R1 path disagrees with fresh electronic solutions')
        verification.append([a, b, *compact(row)])
    for k in range(128):
        i = k*17 % SHORT
        j = k*29 % (len(KNOTS)-1)
        a = KNOTS[i] + (.25 if k % 2 else .75) * (KNOTS[i+1]-KNOTS[i])
        b = KNOTS[j] + .5 * (KNOTS[j+1]-KNOTS[j])
        row, _ = solve(a, b, 'offgrid')
        verification.append([round(a, 7), round(b, 7), *compact(row)])

    # The driver's sqrt(Eh/(u a₀²)) to cm⁻¹ factor gives the corresponding
    # angular frequency per fs. c = 299792458 m/s, 1 cm/fs = 1e13 m/s.
    factor = (lp.HESS_AU_TO_CM1 * math.tau * 299792458e-13)**2 / kcal
    h, d = lp.ATOMIC_MASSES[1], lp.DEUTERIUM_MASS

    def direct(incident):
        """Velocity Verlet on direct C99 UHF gradients, never the surrogate."""
        print(f'Direct trajectory at {incident} kcal/mol', flush=True)
        dt = .04
        m = np.array([h, h, d])
        mass = m.sum()
        closing = math.sqrt(2 * incident * factor / (2*h*d/mass))
        v = np.array([d, d, -2*h]) * (closing / mass)
        x = np.array([-.5*re, .5*re, JACOBI]) - d*JACOBI/mass
        samples = []
        for step in range(2501):
            a, b = np.diff(x)
            row, _ = solve(a, b, 'trajectory-' + str(incident))
            acc = np.array([row[1], row[2]-row[1], -row[2]]) * factor / m
            if step:
                v += .5 * dt * acc
            total = row[0] + .5 * (m*v*v).sum() / factor
            exit_arm = ('exchange' if a + d*b/(h+d) >= JACOBI else
                        'return' if step and b + .5*a >= JACOBI else None)
            if step % 20 == 0 or exit_arm:
                samples.append([step, round(a, 10), round(b, 10), round(total, 10)])
            if exit_arm:
                return dict(incident=incident, step_fs=dt, exit=exit_arm, samples=samples)
            v += .5 * dt * acc
            x += dt * v
        raise ValueError('Unresolved direct trajectory')

    direct_checks = [direct(e) for e in (12, 23)]
    prov = provenance(archive)
    prov.update(extension='New single-threaded R1 UHF grid and validation trajectories. '
                'Upstream gates apply only to the archived study.',
                c99=archive['provenance']['c99_kernel_sha256'])
    return dict(provenance=prov, basis=BASIS, spin='unrestricted doublet',
                units='Distances a₀, time fs, mass u, V in kcal/mol relative to same-basis H₂ + H. '
                      'Rows [V, ∂V/∂r12, ∂V/∂r23, c12, c23, ⟨S²⟩] in order i ≤ shortIndex, j ≥ i. '
                      'Validation rows prepend r12 and r23. Direct samples [step, r12, r23, V+T].',
                reference_Eh=zero, equilibrium=re, saddle_kcal=r1['barrier_kcal'],
                saddle=[r1['R12_TS_bohr'], r1['R23_TS_bohr']], QMC_kcal=r1['lit_QMC_barrier_kcal'],
                masses=dict(H=h, D=d), kineticFactor=factor, launch=JACOBI,
                knots=KNOTS, shortIndex=SHORT, grid=grid,
                density=dict(description='Every second knot. AO order 1s, 2s, pz per atom along z. '
                             'Base64 signed little-endian int16 lower triangle P multiplied by scale.',
                             terms=terms, scale=PACK, count=len(matrices),
                             values=base64.b64encode(packed.astype('<i2').tobytes()).decode()),
                checks=dict(stats=stats, offgrid=verification, direct=direct_checks,
                            columnUnits='First rows of offgrid are R1 images. Each column row contains '
                            'projected densities at (z,r) of (0,0), (-r12/2,0), (r23/2,0.4) relative '
                            'to the middle nucleus. Direct Gauss-Legendre integration in e/a₀².',
                            columns=columns))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('foundation', type=Path)
    cli.add_argument('scratch', type=Path, help='New external directory for raw calculation receipts')
    cli.add_argument('--check', action='store_true')
    cfg = cli.parse_args()
    scratch = cfg.scratch.resolve()
    if scratch.is_relative_to(Path(__file__).resolve().parents[2]) or scratch.is_relative_to(cfg.foundation.resolve()):
        cli.error('Use an external scratch directory')
    scratch.mkdir(parents=True, exist_ok=False)
    archive, source, basis = load(cfg.foundation)
    (scratch/'lp096_collision.py').write_text(source)
    bse_path = scratch/'basis.json'
    bse_path.write_bytes(basis)
    sys.path.insert(0, str(scratch))
    import lp096_collision as lp
    library, kernel = lp.compile_c99_kernel(scratch)
    if kernel != archive['provenance']['c99_kernel_sha256']:
        raise ValueError('C99 source digest mismatch')
    with (scratch/'solutions.jsonl').open('w') as raw:
        data = assemble(archive, lp, lp.get_c99_lib(library), lp.load_bse_bases(bse_path), raw)
    path = OUT/'collision.json'
    sidecar = OUT/'collision.json.sha256'
    payload = (json.dumps(data, separators=(',', ':'), ensure_ascii=False, allow_nan=False) + '\n').encode()
    checksum = hashlib.sha256(payload).hexdigest()
    receipt = f'{checksum}  {path.name}\n'.encode()
    (scratch/path.name).write_bytes(payload)
    if cfg.check:
        if path.read_bytes() != payload or sidecar.read_bytes() != receipt:
            raise ValueError('Collision data changed')
    else:
        path.write_bytes(payload)
        sidecar.write_bytes(receipt)
    print(path.name, len(payload), checksum, data['checks']['stats'])


if __name__ == '__main__':
    main()
