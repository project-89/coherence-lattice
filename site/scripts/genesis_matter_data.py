"""Compose the offline Genesis instruments from LP-096 R1 and checked local replays."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import sys
import tempfile

from genesis_matter_replay import CASES, DRIVER, PIN, RECEIPT, ROOT, RUN, blob, compare, load, reference

OUT = Path(__file__).resolve().parents[1] / 'public' / 'data' / 'genesis'

# Cartesian order in CART_L of the pinned C99 source. Keep the dxy, dxz, dyz
# normalization separate from dxx, dyy and dzz.
CART = (((0, 0, 0),), ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
        ((2, 0, 0), (0, 2, 0), (0, 0, 2), (1, 1, 0), (1, 0, 1), (0, 1, 1)))


def provenance(raw):
    p = raw['provenance']
    return dict(experiment='EXP-LP-096 R1', evidence='PRELIMINARY / EXPLORATORY',
                attribution='Michael Sharpe, Project 89 and contributors. Coherence-First Foundation, 2026. '
                'Selected values and reconstructed fields. Gaussian bases from MolSSI Basis Set Exchange.',
                repo='project-89/Foundation', revision=PIN, runRevision=RUN,
                preRun=p['pre_run_bundle_sha256'],
                sha256={ROOT + 'results/exp_lp096_results.json': RECEIPT,
                        ROOT + DRIVER: p['driver_sha256'],
                        ROOT + 'data/bse_pople_basis_v1.json': p['bse_pople_basis_v1_sha256']},
                gates=raw['gates'])


def write(stem, value, check):
    path = OUT / ('matter-' + stem + '.json')
    data = (json.dumps(value, separators=(',', ':'), ensure_ascii=False, allow_nan=False) + '\n').encode()
    sidecar = path.with_name(path.name + '.sha256')
    checksum = hashlib.sha256(data).hexdigest()
    line = f'{checksum}  {path.name}\n'.encode()
    if check:
        if path.read_bytes() != data or sidecar.read_bytes() != line:
            raise ValueError(f'{path.name} differs from the pinned source')
    else:
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(data)
        sidecar.write_bytes(line)
    print(path.name, len(data), checksum, flush=True)


def scattering(raw, repo):
    """Keep the actual 24 form factors and line-integrate independent neutral atoms."""
    import numpy as np
    name = 'results/exp_lp096_r3d_10elem_form_factors.json'
    sha = raw['provenance']['r3d_ff_export_sha256']
    source = json.loads(blob(repo, PIN, name, sha))
    prov = provenance(raw)
    prov['sha256'][ROOT + name] = sha
    elements = {}
    for atom in source['elements'].values():
        adaptive = atom['living']
        r = np.array(adaptive['r_q_bohr'])
        rho = np.array(adaptive['rho_rad_per_bohr']) / (4 * np.pi * r**2)
        # Project through both halves of the isolated radial profile. Sampling
        # is denser near the centre. Keep b <= 9 bohr, sufficient for the
        # visible guide. Atomic cores are covered by the nucleus markers.
        b = 9 * np.linspace(0, 1, 129)**2
        z = np.geomspace(r[0], r[-1], 2048)
        radius = np.hypot(b[:, None], z[None, :])
        column = 2 * np.trapezoid(np.interp(radius, r, rho, right=0.), z, axis=1)
        elements[atom['symbol']] = dict(Z=atom['Z'], living=adaptive['f_k'], frozen=atom['frozen']['f_k'],
                                        column=[float(f'{v:.8g}') for v in column])
    return dict(provenance=prov, units='Neutral independent atoms. Momentum k in inverse angstrom. '
                'Real atomic amplitudes in electrons. Projected living column guide in e/a₀² at '
                'b = 9 (i/128)² a₀. Linear interpolation of 3D density along 2048 logarithmic samples '
                'through each half of the atom. No intermolecular charge redistribution.',
                k=source['k_grid'], elements=elements)


def null_peaks(images, scores):
    """Replay the two R1 score shuffles, retaining the location of each winning image."""
    import numpy as np
    n = len(images)
    signal = np.array([abs(row['W6']) if 'W6' in row else row['phi_rewiring_living'] for row in images])
    coord = np.array([row['s_mw'] for row in images])
    rng = np.random.default_rng(20261215)
    shuffled = [int(np.argmax(rng.permutation(signal))) for _ in range(200)]
    blocks = [int(np.argmax(np.roll(signal, j))) for j in range(1, n)]
    size = max(3, n // 5)
    for _ in range(40):
        pieces = [signal[i:i + size] for i in range(0, n, size)]
        rng.shuffle(pieces)
        blocks.append(int(np.argmax(np.concatenate(pieces))))
    result = {}
    for name, indices in [('shuffled', shuffled), ('smooth_block', blocks)]:
        if float(np.abs(coord[indices]).mean()) != scores[name + '_null_mean_abs_s']:
            raise ValueError('Null peak reconstruction differs from the archive')
        result[name] = np.bincount(indices, minlength=n).tolist()
    return result


def reactions(raw):
    series = raw['T2_reactions']
    paths = {}
    for code, (_, suffix) in CASES.items():
        row = dict(series[code + '_' + suffix])
        irc = reference(raw, code)
        if code == 'R6':
            row.update(row.pop('ChA_CCl_disp'))
        if code == 'R5':
            row['hessian_cert'] = row.pop('ts1_hessian_cert')
            del row['formamide_level4_torsion_631Gdp']
        row.pop('ts1_irc' if code == 'R5' else 'irc')
        keys = ('s_mw', 'E', 'scf_err', 'r_break', 'r_form', 'K_break_living', 'K_form_living',
                'phi_rewiring_living', 'phi_rewiring_frozen', 'W6', 'E_wrong_spin')
        images = []
        for pt in irc['images']:
            out = {k: pt[k] for k in keys if k in pt}
            for side in ('break', 'form'):
                out[side] = {k: pt[side][k] for k in ('c_AB', 'K_star', 'b1', 's1')}
            images.append(out)
        counts = null_peaks(images, irc['ts_localization'])
        paths[code] = {**row, **irc, 'images': images, 'null_peak_counts': counts}
    return dict(provenance=provenance(raw),
                units='Mass-weighted coordinate in √u a₀. E in hartree. Distances and endpoint xyz in a₀. '
                      'Angles in degrees. Fields ending in _ang use Å and _kcal use kcal/mol. '
                      'Null peak counts by image replay the default score with seed 20261215.',
                control=series['R2_NEG_FHF_minus_single_well'], paths=paths)


def checked(raw, cache, code):
    data = json.loads((cache / (code + '.json')).read_text())
    errors = compare(data, reference(raw, code))
    return data, max(errors.values())


def geometry(raw, cache):
    paths = {}
    for k in CASES:
        replay, error = checked(raw, cache, k)
        if error != 0:
            raise ValueError(f'{k} replay changed a receipt value')
        paths[k] = dict(xyz=[pt['xyz'] for pt in replay['images']], maxDifference=error)
    return dict(provenance=provenance(raw), units='Recovered xyz in a₀, original driver atom order. '
                'Every archived IRC scalar and both saved endpoints compared before export. '
                'Intermediate coordinates are supplied by a matched solver replay.', paths=paths)


def functions(lib, basis):
    for atom, order, start, count in zip(*(basis[k] for k in ('sh_atom', 'sh_L', 'sh_p0', 'sh_np'))):
        for lx, ly, lz in CART[order]:
            terms = []
            for i in range(start, start + count):
                alpha = float(basis['prim_exp'][i])
                coeff = float(basis['prim_coef'][i]) * lib.c_prim_norm(alpha, lx, ly, lz)
                terms.append([alpha, coeff])
            yield [int(atom), lx, ly, lz, terms]


def bonds(raw, lp, lib, bse):
    np = lp.np
    t = raw['T1A_diatomics']
    tables = {}
    for name, basis in t['gaussian_basis_ladder'].items():
        out = {}
        for charge, species in [(1, 'H2'), (2, 'He2')]:
            charges = np.array([float(charge)] * 2)
            bas = lp.build_basis(lib, bse, charges, name)
            vec = lp.get_atomic_1s_ref_vec(lib, bse, charge, name)
            # All three H and He bases have only s and p orbitals. Density is
            # axially symmetric. On the y=0 plane each p_y term vanishes.
            aos = list(functions(lib, bas))
            keep = [i for i, (_, _, ly, _, _) in enumerate(aos) if not ly]
            out[species + '_orbitals'] = [aos[i] for i in keep]
            # Reference density is the sum of two isolated 1s densities in
            # the single-centre basis. It has no molecular cross terms.
            atom = charge * np.outer(vec, vec)
            isolated = np.kron(np.eye(2), atom)
            out[species + '_isolated'] = [round(float(isolated[i, j]), 12) for i in keep for j in keep if j <= i]
            for tag in (['singlet', 'triplet'] if charge == 1 else ['helium']):
                out[tag] = []
            for row in basis[species]:
                xyz = np.array([[0., 0., 0.], [0., 0., row['R']]])
                if charge == 1:
                    r = lp.solve_2e_fci_gaussian(lib, xyz, charges, bas)
                    cases = [('singlet', 'E_FCI', r['P_fci']), ('triplet', 'E_Triplet', r['P_trip'])]
                else:
                    r = lp.solve_scf(lib, xyz, charges, bas, tol=1e-11)
                    cases = [('helium', 'E_RHF', r['Ptot'])]
                for tag, key, mat in cases:
                    suffix = '' if charge == 2 else '_' + tag
                    c = lp.eval_fixed_ref_diatomic_coherence(lib, r['S'], mat, vec, charge * 2.)
                    compare([r['E' if charge == 2 else key], c['c_AB'], float(np.trace(mat @ r['S']))],
                            [row[key], row['c_ref' + suffix], 2 * charge])
                    packed = [round(float(mat[i, j]), 12) for i in keep for j in keep if j <= i]
                    out[tag].append(dict(R=row['R'], E=row[key], delta=row[key] - 2*basis[f'E_{species[:-1]}_atom'],
                                         c=row['c_ref' + suffix], s=c['s'], ng=c['n_g'], nu=c['n_u'],
                                         star=row['K_star' + suffix],
                                         K40=row['K_living_T40' + suffix], P=packed))
        tables[name] = out
    return dict(provenance=provenance(raw),
                units='R in a₀, E and delta from two same-basis atoms in hartree. '
                'Replayed lower triangle P in retained orbital order rounded to 12 decimals. '
                'Each orbital stores atom, powers x y z, then [exponent, normalised coefficient] pairs. '
                'The molecular axis is z, evaluated on the y=0 half-plane by cylindrical symmetry. '
                'Isolated 1s densities use the same lower triangle order. Replayed s, ng, nu are '
                'the reference overlap and symmetric and antisymmetric populations.',
                pauli=t['all_R_pauli_covalency_check'], benchmark=t['pachucki_benchmark_R14011'],
                reciprocal=list(t['causal_three_arm_reciprocal_sweep'].values()), bases=tables)


def torsion(raw, lp, lib, bse, cache):
    np = lp.np
    record = raw['T2_reactions']['R5_Amide_Peptide_Surrogate']['formamide_level4_torsion_631Gdp']
    scan, error = checked(raw, cache, 'twist')
    if error != 0:
        raise ValueError('Rigid rotation replay changed a receipt value')
    charge = np.array([6., 8., 7., 1., 1., 1.])
    basis = lp.build_basis(lib, bse, charge, '6-31G(d,p)')
    # Evaluate total electron density in the plane halfway between C and N.
    half, n = 3., 81
    x, y = np.meshgrid(np.linspace(-half, half, n), np.linspace(half, -half, n))
    densities = []
    for img in scan:
        xyz = np.array(img['xyz'])
        result = lp.solve_scf(lib, xyz, charge, basis, tol=1e-11)
        pair = lp.pair_coherence_metrics(lib, result['D_low'], result['S'], basis, 0, 2)
        compare([pair['b1'], pair['b2'], pair['BW']], [img['b1_sig_CN'], img['b2_pi_CN'], img['BW_CN']])
        axis = xyz[2] - xyz[0]
        axis /= np.linalg.norm(axis)
        u = np.cross(axis, xyz[1]-xyz[0])
        u /= np.linalg.norm(u)
        v = np.cross(u, axis)
        points = (xyz[0] + xyz[2])/2 + x.reshape(-1, 1)*u + y.reshape(-1, 1)*v
        samples = []
        for atom, lx, ly, lz, terms in functions(lib, basis):
            rel = points - xyz[atom]
            r2 = np.sum(rel**2, axis=1)
            chi = sum(coeff * np.exp(-alpha*r2) for alpha, coeff in terms)
            samples.append(chi * rel[:, 0]**lx * rel[:, 1]**ly * rel[:, 2]**lz)
        a = np.array(samples)
        rho = np.sum(a * (result['Ptot'] @ a), axis=0)
        if np.min(rho) < 0 or np.max(rho) > 1:
            raise ValueError('Outside the density encoder range')
        img['midpoint'] = float(rho[(n*n)//2])
        densities.append(rho)
    # Differences between quantized total densities can swamp the signal.
    # Subtract the uncompressed planar slice first, then use one common scale.
    changes = np.array(densities) - densities[0]
    extent = float(np.max(np.abs(changes)))
    # One 16-bit plane and six 16-bit changes occupy the same space as
    # separate 8-bit total and signed fields, with much smaller rounding errors.
    planar = np.rint(np.sqrt(densities[0])*65535).astype('<u2')
    for img, delta in zip(scan[1:], changes[1:]):
        img['change'] = 'b64:' + base64.b64encode((32767 + np.rint(32767*delta/extent)).astype('<u2')).decode()
    return dict(provenance=provenance(raw), units='Replayed rigid xyz in a₀, distance _ang in Å. '
                'Energy change in kcal/mol. Electron density in e/a₀³. Section normal points from C to N, '
                'up towards projected oxygen. Centre at C–N midpoint. Each b64: prefix labels a Base64 '
                'payload. Remove the prefix before decoding row-major, little-endian '
                'unsigned 16-bit samples. Planar density is (word/65535)². Add differences from 0° '
                'decoded as (word−32767) × changeExtent / 32767. Omitted change at 0° is zero.',
                grid=n, halfWidth=half, referenceSection='b64:' + base64.b64encode(planar).decode(),
                changeExtent=extent, maxDifference=error, **{**record, 'scan': scan})


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('foundation', type=Path)
    cli.add_argument('cache', type=Path)
    cli.add_argument('--part', choices=['reactions', 'geometry', 'bonds', 'torsion', 'scattering'])
    cli.add_argument('--check', action='store_true')
    cfg = cli.parse_args()
    raw, source, basis = load(cfg.foundation)
    if cfg.part in (None, 'reactions'):
        write('reactions', reactions(raw), cfg.check)
    if cfg.part in (None, 'geometry'):
        write('geometry', geometry(raw, cfg.cache), cfg.check)
    if cfg.part in (None, 'scattering'):
        write('scattering', scattering(raw, cfg.foundation), cfg.check)
    if cfg.part in (None, 'bonds', 'torsion'):
        with tempfile.TemporaryDirectory(prefix='lp096-') as tmp:
            scratch = Path(tmp)
            (scratch / 'source_lp096.py').write_text(source, encoding='utf8')
            bse = scratch / 'basis.json'
            bse.write_bytes(basis)
            sys.path.insert(0, str(scratch))
            import source_lp096 as lp
            library, kernel = lp.compile_c99_kernel(scratch)
            if kernel != raw['provenance']['c99_kernel_sha256']:
                raise ValueError('Kernel mismatch')
            args = raw, lp, lp.get_c99_lib(library), lp.load_bse_bases(bse)
            if cfg.part in (None, 'bonds'):
                write('bonds', bonds(*args), cfg.check)
            if cfg.part in (None, 'torsion'):
                write('torsion', torsion(*args, cfg.cache), cfg.check)


if __name__ == '__main__':
    main()
