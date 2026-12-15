"""Recover LP-096 geometries omitted from the archived scalar traces.

Read only the pinned git objects. The temporary module runs the original C99,
SCF, Hessian, IRC and link solvers. Add xyz to each point, elide the independent
h=.001 certificate and skip reactions and reference energies outside each case.
No new verdict is computed. See site/docs/GENESIS_MATTER.md.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time

for key in ('OMP_NUM_THREADS', 'VECLIB_MAXIMUM_THREADS', 'OPENBLAS_NUM_THREADS',
            'BLIS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[key] = '1'

PIN = '8991bf39354599224e3a1d93f606bccffdbddafa'
RUN = '1d9a7e934b4c998e0eb4cafa3f4f8e416b0c2757'
RECEIPT = '35645e05d0749a069f1d382b15b3fac94b2434c652c8a5844f77e8c215f1fb6d'
ROOT = 'experiments/lattice_physics/'
DRIVER = 'exp_lp096_living_covalent_bonding_and_cgc.py'
CASES = {
    'R1': ('hd', 'H2_plus_D'), 'R2': ('mal', 'Malonaldehyde'),
    'R3': ('sn2', 'SN2_Cl_CH3Cl'), 'R4': ('da', 'Diels_Alder'),
    'R5': ('am1', 'Amide_Peptide_Surrogate'), 'R6': ('chA', 'Asym_F_CH2FCl_Selectivity'),
}


def blob(repo, rev, name, digest):
    raw = subprocess.check_output(['git', '-C', repo, 'show', rev + ':' + ROOT + name])
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError(f'Digest mismatch for {name}')
    return raw


def load(repo):
    archive = json.loads(blob(repo, PIN, 'results/exp_lp096_results.json', RECEIPT))
    info = archive['provenance']
    if info['foundation_commit'] != RUN or info['git_worktree_dirty']:
        raise ValueError('Unexpected LP-096 driver provenance')
    source = blob(repo, RUN, DRIVER, info['driver_sha256']).decode()
    basis = blob(repo, RUN, 'data/bse_pople_basis_v1.json', info['bse_pople_basis_v1_sha256'])
    return archive, source, basis


def module_source(source):
    """Use the pinned driver as the only source of solver logic and initial conditions."""
    start = source.index('def run_t2_reaction_ladder(')
    base = source[:start]
    # Three additive outputs. Last one is useful for the rigid rotation.
    base = base.replace('"s_mw": float(s_val),', '"xyz": xyz_pt.tolist(), "s_mw": float(s_val),')
    base = base.replace('"s_mw": 0.0, "E": float(r_ts', '"xyz": xyz_ts.tolist(), "s_mw": 0.0, "E": float(r_ts')
    # Only h2["modes_mw"][:, 0] is used to advance the coordinates.
    base = base[:base.index('    h1 = compute_hessian_internal(', base.index('def _certify_dual_h_ts'))]
    base += '    return {"v_imag_mw": h2["modes_mw"][:, 0]}\n\n'
    fragments = {
        'R1': [('Z_hd = ', '_, r_h2_eq, ')],
        'R2': [('Z_mal = ', 'xyz_mal_min0 = ')],
        'R3': [('Z_sn2 = ', 'xyz_sn2_c0 = ')],
        'R4': [('Z_da = ', '# Separated s-cis')],
        'R5': [('Z_am = ', '# Separated HCOOH')],
        'R6': [('Z_ch = ', 'xyz_chB0 = '), ('tsA_1, ', 'tsB_1, '),
               ('if bas_ch_target != ', '        tsB, '), ('certA = ', 'certB = ')],
    }
    ladder = source[start:]
    header = ladder[:ladder.index('    # ---')]
    for key, (tag, _) in CASES.items():
        base += header.replace('run_t2_reaction_ladder', 'recover_' + key)
        for a, b in fragments[key]:
            i = ladder.index('    ' + a)
            j = ladder.index(b if b.startswith(' ') else '    ' + b, i)
            base += ladder[i:j]
        irc = ladder.index('    irc_' + tag + ' = run_mass_weighted_irc')
        base += ladder[irc:ladder.index('pool=pool)', irc) + len('pool=pool)')]
        base += '\n    return irc_' + tag + '\n\n'
    fm = ladder[ladder.index('    Z_fm = '):ladder.index('    out["R5_Amide_Peptide_Surrogate"] = ')]
    base += header.replace('run_t2_reaction_ladder', 'recover_twist')
    base += fm.replace('"omega_deg": deg,', '"xyz": xw.tolist(), "omega_deg": deg,')
    base += '    return torsion_scan\n'
    return base


def reference(archive, case):
    table = archive['T2_reactions']
    if case == 'twist':
        return table['R5_Amide_Peptide_Surrogate']['formamide_level4_torsion_631Gdp']['scan']
    row = table[case + '_' + CASES[case][1]]
    if case == 'R6':
        row = row['ChA_CCl_disp']
    return row['ts1_irc' if case == 'R5' else 'irc']


def compare(raw, saved):
    """Compare all fields saved in the original receipt, including endpoints and null controls."""
    errors = {}
    def visit(x, y, field):
        if isinstance(y, dict):
            for k, v in y.items():
                visit(x[k], v, k)
        elif isinstance(y, list):
            for a, b in zip(x, y, strict=True):
                visit(a, b, field)
        elif y is None or isinstance(y, (str, bool)):
            if x != y:
                raise ValueError(f'Mismatch in {field}')
        else:
            delta = abs(x - y)
            if not delta <= 1e-8:
                raise ValueError(f'Mismatch in {field} of {delta}')
            errors[field] = max(errors.get(field, 0), delta)
    visit(raw, saved, '')
    return errors


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('foundation', type=Path)
    cli.add_argument('cache', type=Path, help='A new or existing off-repository directory')
    cli.add_argument('cases', nargs='*')
    cli.add_argument('--workers', type=int, choices=(1, 2, 3), default=3)
    cfg = cli.parse_args()
    chosen = cfg.cases or ['twist', 'R1', 'R3', 'R2', 'R6', 'R5', 'R4']
    if not set(chosen).issubset({*CASES, 'twist'}):
        cli.error('Choose from twist or R1 through R6')
    cfg.cache.mkdir(exist_ok=True, parents=True)
    archive, source, basis = load(cfg.foundation)
    with tempfile.TemporaryDirectory(prefix='lp096-') as scratch:
        scratch = Path(scratch)
        (scratch / 'recover_lp096.py').write_text(module_source(source), encoding='utf8')
        bse = scratch / 'basis.json'
        bse.write_bytes(basis)
        sys.path.insert(0, str(scratch))
        import recover_lp096 as lp
        library, kernel = lp.compile_c99_kernel(scratch)
        if kernel != archive['provenance']['c99_kernel_sha256']:
            raise ValueError('Kernel mismatch')
        with ProcessPoolExecutor(max_workers=cfg.workers) as pool:
            for case in chosen:
                path = cfg.cache / (case + '.json')
                print(f'{case} checking saved coordinates' if path.exists() else f'{case} solving', flush=True)
                start = time.monotonic()
                if path.exists():
                    result = json.loads(path.read_text())
                else:
                    result = getattr(lp, 'recover_' + case)(library, bse, pool)
                    path.write_text(json.dumps(result, allow_nan=False) + '\n')
                errors = compare(result, reference(archive, case))
                print(f'{case} max difference {max(errors.values()):.3g}, {time.monotonic()-start:.1f} s', flush=True)


if __name__ == '__main__':
    main()
