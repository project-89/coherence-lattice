import {Trial} from '../../js/genesis/engine.js';
import {commutator} from '../../js/genesis/awareness/commutator.js';

export const lastStep = commutator.end;

// Draw one actual observable, the unwrapped angular response at the first
// site. Keep the aggregate from all the clocks separate from that trace.
// The two pulses, four singles and no-pulse reference are matched in time.
export function orders(rule, lag) {
  const trial = new Trial(commutator, {initial:{rule,lag}}, {bytes:0});
  const rows = [];
  for (let t=0; t<=lastStep; t++) {
    if (t) trial.advance();
    const {site, arms, aExcess, bExcess} = trial.state;
    const [quiet,,,,,ab,ba] = arms.map(arm=>arm.chart[site]);
    const {contrast, naive} = trial.read();
    rows.push({
      raw: [ab - quiet, ba - quiet],
      // Only B→A has a direct second kick at the observed site.
      jump: t===lag && t>0 ? trial.params.amplitude : 0,
      corrected: [aExcess[site], bExcess[site]],
      contrast, naive,
    });
  }
  return rows;
}
