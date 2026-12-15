// One-time import, never part of a site build. Pipe the original NASA
// text file into this script. The experience reads only the local JSON.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const source='https://lambda.gsfc.nasa.gov/data/cobe/firas/monopole_spec/firas_monopole_spec_v1.txt';
const bytes=readFileSync(0);
const rows=bytes.toString('utf8').split(/\r?\n/).map(s=>s.trim())
  .filter(s=>s&&!s.startsWith('#')).map(s=>s.split(/\s+/).map(Number));
assert.equal(rows.length,43);
assert.ok(rows.every(row=>row.length===5&&row.every(Number.isFinite)));
const record={
  credit:'NASA / GSFC / LAMBDA. COBE FIRAS CMB monopole spectrum v1. Fixsen et al. 1996, Table 4, and Fixsen & Mather 2002.',
  source, description:'https://lambda.gsfc.nasa.gov/product/cobe/firas_monopole_spect.html',
  sha256:createHash('sha256').update(bytes).digest('hex'),
  note:'First four columns of the published table. Column 2 is constructed from a 2.725 K blackbody plus the reported residual. Use columns 3 and 4 directly for deviations and uncertainties.',
  columns:['wavenumber_cm_inverse','monopole_MJy_per_sr','residual_kJy_per_sr','uncertainty_1sigma_kJy_per_sr'],
  channels:rows.map(row=>row.slice(0,4))
};
writeFileSync(new URL('../public/data/physics/cosmic-dawn.json',import.meta.url),JSON.stringify(record,null,2)+'\n');
