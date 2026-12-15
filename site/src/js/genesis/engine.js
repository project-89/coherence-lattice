/**
 * A trial is a seed and a chronological list of interventions. The simulation
 * has no wall clock, DOM, camera or GPU. Observing a trial must not advance it.
 *
 * Tick zero is the prepared state. At t > 0 the integrator steps once, then
 * interventions stamped t apply in file order. Samples see the post-event state.
 * Stored checkpoints only accelerate a seek. Deleting every checkpoint leaves
 * the experiment unchanged. This module also runs unchanged in a worker / Node.
 */
export const FORMAT = 'genesis.trial/1';
export const TRIAL_BUNDLE = 'genesis.notebook/1';
export const REVISION = '1.0';
export const DEFAULT_SEED = 89;
export const clone = x => structuredClone(x);
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const defaults = instrument =>
  Object.fromEntries((instrument.controls || []).map(c => [c.id, c.value]));

function requireThat(pass, message) {
  if (!pass) throw new Error(message);
}
function integer(n, title, max = Number.MAX_SAFE_INTEGER) {
  requireThat(Number.isSafeInteger(n) && n >= 0 && n <= max, `Invalid ${title}.`);
  return n;
}

export function control(instrument, key) {
  const c = instrument.controls?.find(c => c.id === key);
  requireThat(c, `Unknown control “${key}”.`);
  return c;
}
export function valueOf(c, v) {
  const valid = c.options ? c.options.some(([k]) => k === v)
    : typeof c.value === 'boolean' ? typeof v === 'boolean'
    : Number.isFinite(v) && v >= c.min && v <= c.max;
  requireThat(valid, `“${c.label}” is out of range.`);
  if(Number.isInteger(c.min)&&Number.isInteger(c.step))
    requireThat(Number.isInteger(v), '“'+c.label+'” needs a whole number.');
  return v;
}
export function parameters(instrument, input = {}) {
  const params = defaults(instrument);
  for (const [key, v] of Object.entries(input)) params[key] = valueOf(control(instrument, key), v);
  return params;
}

function intervention(instrument, input, tick) {
  const {id} = input;
  if (id === 'param') {
    const c = control(instrument, input.key);
    requireThat(!c.restart, `“${c.label}” requires a new initial state.`);
    return {tick, id, key:c.id, value:valueOf(c, input.value)};
  }
  if (id === 'point' && instrument.point) {
    const {x, y, view = instrument.views?.[0]?.[0] || 'main'} = input;
    requireThat([x,y].every(v => Number.isFinite(v) && v >= 0 && v <= 1),
      'A point must be inside the field.');
    requireThat(instrument.views ? instrument.views.some(([k]) => k === view) : view === 'main',
      'Unknown view for point intervention.');
    return {tick, id, x, y, view};
  }
  requireThat(instrument.actions?.some(a => a.id === id), `Unknown intervention “${id}”.`);
  return {tick, id};
}

// Contacts are deliberately small projections. A model that wants richer
// state must define its own named transfer rule rather than accept any object.
export function contact(instrument, carry) {
  if (!carry) return null;
  requireThat(instrument.accepts?.includes(carry.family), 'This instrument cannot use that transfer.');
  const validSeries = (xs, lo, hi) => Array.isArray(xs) && xs.length === 32 &&
    xs.every(v => Number.isFinite(v) && v >= lo && v <= hi);
  requireThat(validSeries(carry.profile,-1,1) && Number.isFinite(carry.order) &&
    carry.order >= 0 && carry.order <= 1, 'Invalid phase sample.');
  const kept = {family:carry.family, profile:[...carry.profile], order:carry.order};
  if (carry.family === 'garden') {
    if ('version' in carry) {
      requireThat(carry.version === 1, 'Unknown garden version.');
      kept.version = 1;
    }
    if ('lessons' in carry) kept.lessons = integer(carry.lessons,'lesson count');
    if ('flow' in carry) {
      requireThat(Number.isFinite(carry.flow) && Math.abs(carry.flow) <= 1, 'Invalid garden flow.');
      kept.flow = carry.flow;
    }
    for (const key of ['left','right','ring']) {
      requireThat(validSeries(carry[key],0,4), 'Invalid garden links.');
      kept[key] = [...carry[key]];
    }
  }
  return kept;
}

export function tapeFor(instrument, spec = {}) {
  const {scene = instrument.id, seed = DEFAULT_SEED, initial = {}, events = [],
    cursor = 0, carry = null} = spec;
  requireThat(!spec.format || spec.format === FORMAT, 'Unrecognised trial format.');
  requireThat(!spec.revision || spec.revision === REVISION, 'This trial needs a different model revision.');
  requireThat(scene === instrument.id, 'This trial belongs to another instrument.');
  const stop = instrument.end ?? Number.MAX_SAFE_INTEGER;
  integer(cursor, 'playhead', stop);
  requireThat(Array.isArray(events), 'Expected an event list.');
  let last = 0;
  const commands = events.map(e => {
    const t = integer(e.tick, 'event time', stop);
    requireThat(t >= last, 'Keep events in chronological order.');
    last = t;
    return intervention(instrument, e, t);
  });
  const horizon = spec.horizon ?? Math.max(cursor, last);
  integer(horizon, 'record length', stop);
  requireThat(horizon >= cursor && horizon >= last, 'Trial ends before its last event or playhead.');
  return {format:FORMAT, revision:REVISION, scene, seed:integer(seed,'seed',0xffffffff),
    initial:parameters(instrument, initial), carry:contact(instrument, carry),
    events:commands, cursor, horizon};
}

function sizeOf(x) {
  if (!x || typeof x !== 'object') return 8;
  if (ArrayBuffer.isView(x)) return x.byteLength;
  let n = 32;
  for (const v of Object.values(x)) n += 8 + sizeOf(v);
  return n;
}

export class Trial {
  constructor(instrument, spec = {}, {bytes = 16 * 1024 ** 2, defer = false} = {}) {
    this.instrument = instrument;
    this.tape = tapeFor(instrument, spec);
    this.cache = [];
    this.bytes = bytes;
    this.used = 0;
    const start = this.tape.cursor;
    this.reset();
    if (!defer) this.seek(start);
  }
  get tick() { return this.tape.cursor; }
  get end() { return this.instrument.end ?? Number.MAX_SAFE_INTEGER; }
  get past() { return this.tick < this.tape.horizon; }
  get finished() { return this.tick >= this.end; }

  reset() {
    this.tape.cursor = 0;
    this.index = 0;
    this.params = {...this.tape.initial};
    this.state = this.instrument.init(this.params, this.tape.seed, clone(this.tape.carry));
    this.consume();
  }
  consume() {
    const list = this.tape.events;
    while (list[this.index]?.tick === this.tick) {
      let e = list[this.index++];
      if (e.id === 'param') {
        e = {...e, previous:this.params[e.key]};
        this.params[e.key] = e.value;
      }
      this.instrument.event?.(this.state, this.params, e);
    }
  }
  checkpoint() {
    if (!this.bytes || this.cache.some(c => c.tick === this.tick)) return;
    const bytes = sizeOf(this.state);
    if (bytes > this.bytes) return;
    while (this.used + bytes > this.bytes) this.used -= this.cache.shift().bytes;
    this.cache.push({tick:this.tick, index:this.index, params:{...this.params},
      state:clone(this.state), bytes});
    this.used += bytes;
  }
  advance() {
    if (this.finished) return false;
    this.instrument.step(this.state, this.params);
    this.tape.cursor++;
    this.tape.horizon = Math.max(this.tape.horizon, this.tick);
    this.consume();
    if (this.bytes && this.tick % 120 === 0) this.checkpoint();
    return true;
  }
  position(target) {
    // Use the latest checkpoint no later than the target. Snapshots always
    // include the count of interventions at the checkpoint's own tick.
    integer(target, 'seek time', this.end);
    const point = this.cache.reduce((best,c) =>
      c.tick <= target && c.tick > (best?.tick ?? -1) ? c : best, null);
    if (point && (target < this.tick || point.tick > this.tick)) {
      this.state = clone(point.state);
      this.params = {...point.params};
      this.tape.cursor = point.tick;
      this.index = point.index;
    } else if (target < this.tick) this.reset();
  }
  seek(target) {
    this.position(target);
    while (this.tick < target) this.advance();
    return this;
  }
  async travel(target, {signal, progress, yieldAfter = 14} = {}) {
    this.position(target);
    while (this.tick < target) {
      if (signal?.aborted) return false;
      const stop = performance.now() + yieldAfter;
      do this.advance(); while (this.tick < target && performance.now() < stop);
      progress?.(this.tick, target);
      if (this.tick < target) await new Promise(resolve => setTimeout(resolve, 0));
    }
    return !signal?.aborted;
  }
  staged() {
    // Cache snapshots are immutable. Clone the working state; advancing a
    // preview may append or evict only in its private list of checkpoints.
    return Object.assign(Object.create(Trial.prototype),this,{
      tape:this.snapshot(),state:clone(this.state),params:{...this.params},cache:this.cache.slice()
    });
  }
  // A fork keeps the past through this instant. The parent tape is never
  // spliced. The child inherits the actual state, even for a large live field.
  fork(keepFuture=false) {
    const child = Object.create(Trial.prototype);
    child.instrument = this.instrument;
    child.tape = this.snapshot(!keepFuture);
    child.params = {...this.params};
    child.index = this.index;
    child.state = clone(this.state);
    child.cache = [];
    child.bytes = this.bytes;
    child.used = 0;
    child.checkpoint();
    return child;
  }
  snapshot(cut = false) {
    const out = clone(this.tape);
    if (cut) {
      out.events.length = this.index;
      out.horizon = this.tick;
    }
    return out;
  }
  apply(input, retainSchedule=false) {
    requireThat(retainSchedule||!this.past, 'Fork before changing a recorded future.');
    const e = intervention(this.instrument, input, this.tick);
    this.tape.events.splice(this.index,0,e);
    this.consume();
    this.cache = this.cache.filter(c => {
      if (c.tick < this.tick) return true;
      this.used -= c.bytes;
      return false;
    });
  }
  read() {
    const out = this.instrument.measure(this.state, this.params);
    for (const name of Object.keys(this.instrument.metrics)) {
      requireThat(out[name] === null || Number.isFinite(out[name]), `Invalid reading for “${name}”.`);
    }
    return out;
  }
  transfer() {
    return this.instrument.contact?.(this.state, this.params) || null;
  }
}

// Always include the first and last sample and intervention instants.
export function* series(instrument, spec, every = 1) {
  requireThat(Number.isSafeInteger(every) && every > 0, 'Use a positive sample interval.');
  const t = new Trial(instrument, spec, {defer:true, bytes:0});
  const last = spec.cursor ?? t.tape.horizon;
  for (;;) {
    if (t.tick === last || t.tick % every === 0 || t.tape.events[t.index-1]?.tick === t.tick)
      yield {tick:t.tick, ...t.read()};
    if (t.tick === last) break;
    t.advance();
  }
}

export function csv(columns, rows) {
  const cell = x => x == null ? '' : typeof x === 'number' ? String(x)
    : '"' + String(x).replaceAll('"','""') + '"';
  return [columns, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
