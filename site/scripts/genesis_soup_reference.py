"""Recover LP-093 starting fields and diagnostics from pinned Foundation Git objects.

Run in the mother repository with Python, NumPy, SciPy, matplotlib and clang.
    scratch=$(mktemp -d)
    nice -n 15 python3 -B site/scripts/genesis_soup_reference.py ../coherence-worktrees/wt-foundation-rung25 "$scratch/replay" --check
Omit --check to write the two portal files and sidecars. Use a fresh scratch
directory each time. The Foundation driver, C99 source and raw fields stay there.

To verify only the additional step-size comparison, use a separate directory.
    nice -n 15 python3 -B site/scripts/genesis_soup_reference.py ../coherence-worktrees/wt-foundation-rung25 "$scratch/time" --refine --check
Here --refine reads the existing soup inputs. Omitting --check writes only
soup-time.json and its sidecar.
"""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

for var in ('OMP_NUM_THREADS', 'VECLIB_MAXIMUM_THREADS', 'OPENBLAS_NUM_THREADS',
            'BLIS_NUM_THREADS', 'MKL_NUM_THREADS'):
    os.environ[var] = '1'
import numpy as np

PIN = '8991bf39354599224e3a1d93f606bccffdbddafa'
RUN = '6b07433865fa24012b2fdbbd6d015a42250e7af4'
RECORD = 'experiments/lattice_physics/results/exp_lp093_results.json'
DRIVER = 'experiments/lattice_physics/exp_lp093_hot_soup_soliton_emergence.py'
LEAN = 'Foundation/Rung2_Matter_3D/LivingHotSoupDerrickVirialAndSolitonEmergence.lean'
DIGESTS = {
    RECORD: 'b59386ed13c6f49427e2ee8f05d8f0a7eb964b2ad2ef9511a789f664207db04e',
    DRIVER: '63f501d993864bafb2cabfd3fff01fd66fe3dfeef6b186c4301c52d16472be8c',
    LEAN: 'e541948769fed4eba4042ea43cd8df507d2a6326fe2271f55a953599b31c7866',
}
L, DT, ETA = 16, .015, .5
PURE = 'pure_0T_quench_0sw'
FIELDS = [
    'seed_idx', 'persistent_B1', 'persistent_isolated_B1', 'persistent_any_soliton',
    'n_matched_B1', 'n_matched_isolated_B1', 'n_matched_any_soliton', 'resolved_baryon_abs',
    'n_resolved_B1', 'n_resolved_B2', 'n_resolved_multiB', 'B_int_mid', 'B_int', 'alt_diag_agree',
    'B_keast11', 'B_abs_keast11', 'n_vortex_segs', 'u1_div_failures', 'global_K_death',
    'mean_K_post_ramp', 'mean_K_end', 'E_full', 'G_K', 't_relax_hold',
]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def load(repo, scratch):
    def get(rev, path):
        raw = subprocess.check_output(['git', '-C', repo, 'show', rev+':'+path])
        if sha(raw) != DIGESTS[path]:
            raise ValueError('Source digest mismatch for '+path)
        return raw

    for path in DIGESTS:
        source = get(PIN, path)
        if path != RECORD and source != get(RUN, path):
            raise ValueError('Run source differs from archive')
        local = scratch/path
        local.parent.mkdir(parents=True, exist_ok=True)
        local.write_bytes(source)
    record = json.loads((scratch/RECORD).read_bytes())
    env, summary = record['environment'], record['summary']
    if (record['experiment'] != 'EXP-LP-093' or env['git_head'] != RUN or env['git_worktree_dirty']
            or record['lean_module'] != LEAN or summary['script_relpath'] != DRIVER
            or summary['script_sha256'] != DIGESTS[DRIVER]
            or env['lean_mod93_sha256'] != DIGESTS[LEAN] or summary['lean_mod93_sha256'] != DIGESTS[LEAN]):
        raise ValueError('Unexpected LP-093 run attribution')
    os.environ['MPLCONFIGDIR'] = str(scratch/'mpl')
    tempfile.tempdir = str(scratch)
    spec = importlib.util.spec_from_file_location('lp093', scratch/DRIVER)
    lp = importlib.util.module_from_spec(spec)
    sys.dont_write_bytecode = True
    spec.loader.exec_module(lp)
    return lp, record


def cohorts(lp, t2):
    # Build the issued summaries from the compact numerical columns themselves.
    groups, compact = {}, {}
    raw = t2['confirmatory_32seed_records']
    if len(raw) != 448:
        raise ValueError('Expected 448 confirmatory rows')
    for key, expected in t2['confirmatory_32seed_summary'].items():
        size, boundary, arm = key.split('_', 2)
        size, pbc = int(size[1:]), int(boundary == 'PBC')
        rows = [r for r in raw if (r['L'], r['pbc'], r['arm']) == (size, pbc, arm)]
        if [r['seed_idx'] for r in rows] != list(range(32)):
            raise ValueError('Unexpected seed order in '+key)
        compact[key] = [[r[field] for field in FIELDS] for r in rows]
        rebuilt = [dict(zip(FIELDS, values, strict=True), L=size) for values in compact[key]]
        groups[key] = lp._summarize_cohort(rebuilt)
        if groups[key] != expected:
            raise ValueError('Recomputed summary differs in '+key)
    sensitivity = {}
    for key, rows in t2['sensitivity_8seed_records'].items():
        expected = t2['sensitivity_8seed_summary'][key]
        sensitivity[key] = dict(lp._summarize_cohort(rows), qmode=expected['qmode'],
                                hot_exposure_eta_dt=expected['hot_exposure_eta_dt'])
        if sensitivity[key] != expected:
            raise ValueError('Recomputed sensitivity differs in '+key)
    return dict(confirmatory=groups, outcomeColumns=FIELDS, outcomes=compact, sensitivity=sensitivity)


class Trace:
    """Observe the native inputs and both relaxation calls without splitting them."""
    def __init__(self, engine):
        self.engine = engine
        self.frames = {}

    def __getattr__(self, key):
        return getattr(self.engine, key)

    def relax_lyapunov(self, size, pbc, arm, *fields, **kw):
        k = max(self.frames, default=0)
        if not self.frames:
            self.frames[0] = (0., tuple(a.copy() for a in fields))
        run = self.engine.relax_lyapunov(size, pbc, arm, *fields, **kw)
        t = self.frames[k][0]+run['t_elapsed']
        self.frames[k+kw['n_steps']] = (t, tuple(a.copy() for a in fields))
        return run


def checkpoint(lp, eng, e4, t, fields):
    u, q, K, _ = fields
    energy = eng.energy_and_grad(L, 1, lp.ARM_LIVING_SKYRME, *fields, e4=e4)
    vortex = eng.u1_vortex_audit(L, 1, u)
    degree = eng.s3_topology_audit(L, 1, q)
    other = eng.s3_topology_audit(L, 1, q, alt_diag=1)
    charge = degree['cube_charge'].ravel()
    peak = int(np.argmax(abs(charge)))
    return dict(t=t, **energy, mean_K=float(K.mean()), n_vortex_segs=vortex['n_vortex_segs'],
                u1_div_failures=vortex['n_div_failures'], B_int=degree['B_int'], alt_B_int=other['B_int'],
                B_bh_3points=degree['B_bh_3points'], alt_B_bh_3points=other['B_bh_3points'],
                B_keast11=degree['B_keast11'], B_abs_keast11=degree['B_abs_keast11'],
                min_delta_T=degree['min_delta_T'], peak_index=peak, peak_value=float(charge[peak]),
                peak_sign=int(np.sign(charge[peak])), peak_xyz=[peak//(L*L), peak//L % L, peak % L])


def static_projection(lp, eng, e4, fields):
    """Extra LP-092 static mask measurement on a held field, separate from T2."""
    u, q, K1, K2 = fields
    size = round(len(u)**(1/3))
    m = size//2
    mask = np.zeros((m, m, m), dtype=bool)
    blocks = []
    for spin in (u, q):
        v = spin.reshape(m, 2, m, 2, m, 2, -1).transpose(0, 2, 4, 1, 3, 5, 6)
        mean = v.reshape(m, m, m, 8, -1).mean(axis=3)
        norm = np.linalg.norm(mean, axis=-1)
        mask |= (1-norm) > .05
        for axis in (3, 4, 5):
            faces = v.mean(axis=tuple(j for j in (3, 4, 5) if j != axis))
            mask |= (np.linalg.norm(faces-mean[..., None, :], axis=-1) > .05).any(axis=3)
        blocks.append((v, mean))
    fine = mask.copy()
    for axis in range(3):
        fine |= np.roll(mask, 1, axis) | np.roll(mask, -1, axis)
    projected = []
    for v, mean in blocks:
        out = v.copy()
        # The reference normalizes each projected vector independently.
        # NumPy can round a batched sum of squares differently by one ulp.
        unit = mean[~fine]
        for row in unit:
            row /= np.linalg.norm(row)
        out[~fine] = unit[:, None, None, None, :]
        projected.append(np.ascontiguousarray(out.transpose(0, 3, 1, 4, 2, 5, 6).reshape(-1, v.shape[-1])))

    def measure(a, b):
        t = eng.s3_topology_audit(size, 1, b)
        vtx = eng.u1_vortex_audit(size, 1, a, return_segments=True)
        E = eng.energy_and_grad(size, 1, lp.ARM_LIVING_SKYRME, a, b, K1, K2, e4=e4)['E_full']
        return t, vtx, E

    before, vort, E = measure(u, q)
    after, vt, Ep = measure(*projected)
    cells = np.argwhere(abs(before['cube_charge']) >= .00025)
    segments = vort['seg_coords'][:, :3]

    def recall(indices):
        return float(fine[tuple((indices//2).T)].mean()) if len(indices) else None

    return dict(L=size, b=2, eps_adapt=.05, halo_6nb_applied=True, core_cells=len(cells),
                skyrmion_core_recall=recall(cells), vortex_segment_recall=recall(segments),
                coarse_bulk_fraction=1.-float(fine.mean()), B_int_fine=before['B_int'],
                B_int_adaptive=after['B_int'], vortex_segs_fine=vort['n_vortex_segs'],
                vortex_segs_adaptive=vt['n_vortex_segs'], E_fine=E, E_adaptive=Ep,
                E_rel_err=abs(Ep-E)/max(abs(E), 1e-9))


def fixture(lp, eng, e4, t2, index, scratch):
    ramp = index >= 8
    seed = (0, 5, 8)[index-8] if ramp else index
    base = 90000 if ramp else 70000
    cohort = t2['confirmatory_32seed_records'] if ramp else t2['sensitivity_8seed_records'][PURE]
    arm = lp.ARM_LIVING_SKYRME
    archived = next(r for r in cohort if (r['seed_idx'], r['L'], r['pbc'], r['arm'])
                    == (seed, L, 1, lp.ARM_NAMES[arm]))
    trace = Trace(eng)
    replay = lp._run_one_hot_soup_seed(trace, L, 1, arm, e4, ETA, seed, 2.5, 24 if ramp else 0,
                                       .03 if ramp else 0., 440, 140, base, 1)
    del replay['_seg_coords']  # The only field excluded from the original JSON archive.
    (scratch/f'row-{index}.json').write_text(json.dumps(replay, allow_nan=False)+'\n')
    if replay != archived:
        diff = [k for k in archived if replay.get(k) != archived[k]]
        raise ValueError(f'Native replay differs in fixture {index} fields {diff}')

    # Only the 440/140 split in the original driver resets the backtracking
    # clock. Each earlier diagnostic replays the entire prefix on a copy.
    start = trace.frames[0][1]
    for k in (1, 30, 100):
        fields = tuple(a.copy() for a in start)
        part = eng.relax_lyapunov(L, 1, arm, *fields, e4=e4, eta=ETA, dt_init=DT, n_steps=k)
        trace.frames[k] = (part['t_elapsed'], fields)
    checkpoints = {}
    for k, (t, fields) in sorted(trace.frames.items()):
        checkpoints[str(k)] = checkpoint(lp, eng, e4, t, fields)
        np.savez(scratch/f'fixture-{index}-{k}.npz', u=fields[0], q=fields[1], K1=fields[2], K2=fields[3])
    end = checkpoints['580']
    if (end['t'], end['E_full'], end['mean_K'], end['B_int'], end['B_keast11'], end['n_vortex_segs']) != (
            archived['t_relax_hold'], archived['E_full'], archived['mean_K_end'], archived['B_int'],
            archived['B_keast11'], archived['n_vortex_segs']):
        raise ValueError('Checkpoint disagrees with the full native replay')
    projection = static_projection(lp, eng, e4, trace.frames[580][1])
    print('fixture', index, 'seed', seed, 't', end['t'], 'B', end['B_int'],
          'matched', archived['persistent_B1'], 'coarse', projection['coarse_bulk_fraction'], flush=True)
    packed = b''.join(a.astype('<f8', copy=False).tobytes() for a in start[:3])
    if len(packed) != 8*9*L**3:
        raise ValueError('Unexpected field dimensions')
    item = dict(index=index, seed_idx=seed, ramp=ramp, base_seed=base, archived=archived,
                checkpoints=checkpoints, projection=projection)
    return item, packed


def export(lp, record, scratch):
    parts = record['parts']
    t1, t2 = parts['test1_derrick_and_refinement'], parts['test2_hot_soup_quenches']
    t4 = parts['test4_adaptive_compatibility']
    results = cohorts(lp, t2)
    lib, compiler, flags = lp._compile_c99_library()
    eng = lp.LatticeEngine(lib)
    e4 = t1['e4_primary_locked']
    if e4 != 12*(lp.W2_TRACE*eng.K_vac):
        raise ValueError('Unexpected calibrated quartic coefficient')
    source = dict(experiment=record['experiment'], evidence='PRELIMINARY / EXPLORATORY',
                  attribution='Michael Sharpe, Project 89 and contributors. Coherence-First Foundation.',
                  repo='project-89/Foundation', revision=PIN, runRevision=RUN, sha256=DIGESTS,
                  record=RECORD, driver=DRIVER, lean=LEAN, c99SHA256=sha(lp.C99_SOURCE.encode()),
                  compiler=compiler, flags=flags, python=sys.version.split()[0], numpy=np.__version__,
                  generator='site/scripts/genesis_soup_reference.py')
    fixtures, payload = [], bytearray()
    for index in range(11):
        item, raw = fixture(lp, eng, e4, t2, index, scratch)
        fixtures.append(item)
        payload.extend(raw)

    # Calibrate the separate static projection measurement against both
    # seeded T4 cases. The eleven held soup states are different experiments.
    for size, label in [(24, 'tight_box_L24_b2_diagnostic'), (32, 'primary_L32_b2')]:
        trace = Trace(eng)
        native = lp._eval_lp092_exact_mask_projection(trace, e4, size)
        extra = static_projection(lp, eng, e4, trace.frames[120][1])
        if native != t4[label] or any(extra[k] != native[k] for k in extra.keys() & native.keys()):
            raise ValueError(f'Projection differs at L={size}')
        print('T4 seeded static projection verified at L', size, flush=True)

    descriptor = dict(file='soup.bin', sha256=sha(payload), dtype='little-endian float64',
                      doublesPerFixture=9*L**3, bytesPerFixture=8*9*L**3, order=['u', 'q', 'K1'],
                      components=[2, 4, 3], siteIndex='(x*L+y)*L+z', linkAxes=['x', 'y', 'z'])
    notes = dict(
        archive='All 448 T2 confirmatory rows are grouped by size, boundary and arm. Recomputed summaries use the original Python estimator and Clopper–Pearson intervals. Frozen arms are baseline controls.',
        selection='Fixtures 0–7 are all eight pure_0T_quench_0sw sensitivity starts. Fixtures 8–10 are selected confirmatory Living_Skyrme seeds 0, 5 and 8 after the native 24-sweep ramp. They are examples only.',
        replay='Each archived row was reproduced exactly by the original C99 and Python driver. Checkpoints are additional native measurements and carry no browser result. Relaxation time excludes the ramp. The native hold restarts its clock at step 440 and adds its duration to the first leg.',
        charge='B_int requires agreement at three basepoints. alt_B_int uses a different body diagonal. The signed peak is the first largest absolute Keast-11 cube charge. peak_xyz gives its lower corner. Near-singular cubes in a rough field can make this quadrature unreliable. The peak and integer degree alone cannot establish persistence.',
        projection='T4 contains the archived seeded-surrogate test. Each fixture projection is an extra static measurement at step 580 with the same 2×2×2 mask and six-neighbour halo. Empty supports have null recall. No adaptive time evolution or speedup is inferred.',
    )
    data = dict(provenance=source, notes=notes, L=L, pbc=1, arm='Living_Skyrme', qmode=1,
                r=lp.R_LAT, w1=lp.W1_TRACE, w2=lp.W2_TRACE, e4=e4, Kvac=eng.K_vac, Bbag=eng.B_bag,
                s_melt=eng.s_melt, eta=ETA, dt=DT, relax=440, hold=140,
                protocol=t2['protocol'], checks=record['checks'], **results,
                T4=t4, binary=descriptor, fixtures=fixtures)
    return {'soup.json': (json.dumps(data, separators=(',', ':'), ensure_ascii=False,
                                     allow_nan=False)+'\n').encode(), 'soup.bin': bytes(payload)}


class RefinedTrace(Trace):
    """Change the starting step on each leg, preserving native backtracking."""
    def __init__(self, engine, dt):
        super().__init__(engine)
        self.dt = dt

    def relax_lyapunov(self, *args, **kwargs):
        kwargs['dt_init'] = self.dt
        return super().relax_lyapunov(*args, **kwargs)


def replay_step(lp, eng, e4, item, packed, divisor, scratch):
    from unittest.mock import patch

    index = item['index']
    dt = DT/divisor
    relax, hold = 440*divisor, 140*divisor
    trace = RefinedTrace(eng, dt)
    # Each run starts at the same exact post-ramp (or zero-sweep) state.
    # Living_Skyrme uses only K1. The driver's unused K2 stays at vacuum.
    u, q, K1 = np.split(packed.astype(np.float64, copy=True), [2*L**3, 6*L**3])
    fields = u.reshape(-1, 2), q.reshape(-1, 4), K1.reshape(-1, 3), np.full((L**3, 3), eng.K_vac)
    # Substitute only the field constructor and skip any additional ramp.
    # The original driver runs both legs and all its spatial persistence tests.
    with patch.object(lp, 'make_haar_soup', return_value=fields):
        native = lp._run_one_hot_soup_seed(trace, L, 1, lp.ARM_LIVING_SKYRME, e4, ETA,
                                           item['seed_idx'], 2.5, 0, 0., relax, hold, item['base_seed'], 1)
    prefix = f"fixture-{index}-div-{divisor}"
    row = {k: v for k, v in native.items() if k != '_seg_coords'}
    (scratch/(prefix+'.json')).write_text(json.dumps(row, allow_nan=False)+'\n')
    run = dict(divisor=divisor, dt=dt, n_relax=relax, n_hold=hold)
    for key, k in [('mid', relax), ('end', relax+hold)]:
        t, values = trace.frames[k]
        run[key] = checkpoint(lp, eng, e4, t, values)
        np.savez(scratch/f'{prefix}-{key}.npz', u=values[0], q=values[1], K1=values[2], K2=values[3])
    if divisor == 1 and (row != item['archived'] or run['mid'] != item['checkpoints']['440']
                         or run['end'] != item['checkpoints']['580']):
        raise ValueError(f'Original replay differs for fixture {index}')
    for key in ('persistent_B1', 'persistent_isolated_B1', 'persistent_any_soliton',
                'n_matched_B1', 'n_matched_isolated_B1', 'n_matched_any_soliton'):
        run[key] = row[key]
    print('fixture', index, 'divisor', divisor, 't', run['mid']['t'], run['end']['t'],
          'B', run['mid']['B_int'], run['end']['B_int'], 'persistent', run['persistent_B1'], flush=True)
    return run


def refine(lp, record, scratch, target):
    inputs = {}
    for name in ('soup.json', 'soup.bin'):
        raw = (target/name).read_bytes()
        if (target/(name+'.sha256')).read_text() != sha(raw)+'  '+name+'\n':
            raise ValueError('Digest mismatch for '+name)
        inputs[name] = raw
    source = json.loads(inputs['soup.json'])
    digests = {name: sha(body) for name, body in inputs.items()}
    if source['binary']['sha256'] != digests['soup.bin'] or source['provenance']['sha256'] != DIGESTS:
        raise ValueError('Unexpected input attribution')
    binary = np.frombuffer(inputs['soup.bin'], dtype='<f8').reshape(11, 9*L**3)
    lib, compiler, flags = lp._compile_c99_library()
    eng = lp.LatticeEngine(lib)
    e4 = record['parts']['test1_derrick_and_refinement']['e4_primary_locked']
    if (source['L'], source['e4'], source['Kvac']) != (L, e4, eng.K_vac):
        raise ValueError('Inconsistent lattice parameters')
    provenance = dict(source['provenance'], inputs=digests, compiler=compiler, flags=flags,
                      python=sys.version.split()[0], numpy=np.__version__)
    fixtures = [dict(index=f['index'], seed_idx=f['seed_idx'], ramp=f['ramp'], runs=[])
                for f in source['fixtures']]
    for divisor in (1, 2, 4, 8, 16):
        for f, original, packed in zip(fixtures, source['fixtures'], binary, strict=True):
            if divisor <= 4 or f['index'] in (2, 3):
                f['runs'].append(replay_step(lp, eng, e4, original, packed, divisor, scratch))
    notes = dict(
        scope='Exploratory step-size check selected after inspecting browser trajectories. All eleven teaching fixtures use divisors 1, 2 and 4. Only pure fixtures 2 and 3 also use 8 and 16. No cohort rates or continuum claim.',
        method='The pinned C99 solver starts from the verified binary fields. No ramp is repeated. The original Python driver applies its spatial persistence criteria independently at each resolution.',
        time='Each leg starts with dt divided by the divisor and multiplies the requested step count by that divisor. Native backtracking can shorten a leg. Compare the actual cumulative model times t in mid and end. Nominal durations of 6.6 and 2.1 do not imply equal elapsed times.',
    )
    data = dict(provenance=provenance, notes=notes, L=L, pbc=1, arm='Living_Skyrme', qmode=1,
                eta=ETA, e4=e4, dt=DT, relax=440, hold=140, fixtures=fixtures)
    return {'soup-time.json': (json.dumps(data, separators=(',', ':'), ensure_ascii=False,
                                         allow_nan=False)+'\n').encode()}


def main():
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('foundation', type=Path)
    cli.add_argument('scratch', type=Path)
    cli.add_argument('--check', action='store_true', help='Rebuild outside the portal and compare all bytes')
    cli.add_argument('--refine', action='store_true', help='Only compare time steps from the verified soup.bin')
    cfg = cli.parse_args()
    site = Path(__file__).resolve().parents[1]
    repo, scratch = cfg.foundation.resolve(), cfg.scratch.resolve()
    if scratch.is_relative_to(site.parent) or scratch.is_relative_to(repo):
        cli.error('Use a new scratch directory outside both repositories')
    scratch.mkdir(parents=True, exist_ok=False)
    lp, record = load(repo, scratch)
    output = refine(lp, record, scratch, site/'public/data/genesis') if cfg.refine else export(lp, record, scratch)
    for name, raw in output.items():
        sidecar = (sha(raw)+'  '+name+'\n').encode()
        for file, body in [(name, raw), (name+'.sha256', sidecar)]:
            (scratch/file).write_bytes(body)
            target = site/'public/data/genesis'/file
            if cfg.check:
                if target.read_bytes() != body:
                    raise ValueError('Byte mismatch in '+file)
            else:
                target.write_bytes(body)
        print(sidecar.decode().strip())


if __name__ == '__main__':
    main()
