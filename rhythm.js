/* The rhythm model. It shows a direction, not a measurement: no units, no doses.
   What it must respect (US prescribing information, section 12.1):
   - builders AND clearers get busier in both rhythms; only the balance changes
   - a brief daily signal favours building
   - a constant signal can favour clearing */


const DAY = 2.4;              // seconds of screen time per day
const BEST = .42, WORST = .98, START = .68;

class Rhythm {
  constructor() { this.reset(); }
  reset() {
    this.t = 0; this.running = false; this.held = false; this.auto = null;
    this.level = 0; this.avg = 0; this.sinceTap = 99; this.taps = 0;
    this.B = .3; this.C = .36; this.thick = START; this.mode = 'idle'; this.pending = 'idle'; this.wait = 0;
    this.trace = []; this.dosedDay = -1; this.recent = [];
  }
  get day() { return Math.floor(this.t / DAY) + 1; }
  get hour() { return (this.t % DAY) / DAY; }

  press() { this.running = true; this.held = true; this.level = 1; this.sinceTap = 0; this.taps++; this.recent.push(this.t); this.recent = this.recent.filter(x => this.t - x < DAY * 2); }
  release() { this.held = false; }
  play(kind) { const same = this.auto === kind; this.reset(); this.auto = same ? null : kind; this.running = !same; }

  step(dt) {
    if (!this.running) return;
    this.t += dt; this.sinceTap += dt;
    while (this.recent.length && this.t - this.recent[0] > DAY * 2) this.recent.shift();
    if (this.auto === 'pulse' && this.day !== this.dosedDay) { this.dosedDay = this.day; this.level = 1; this.sinceTap = 0; }
    const on = this.held || this.auto === 'constant';
    if (on) { this.level = 1; this.sinceTap = 0; }
    else this.level *= Math.exp(-dt / (DAY * .055));     // gone within about three hours of the day
    this.avg += (this.level - this.avg) * (1 - Math.exp(-dt / (DAY * 1.1)));

    // brief = there is a signal, but it is quiet most of the time
    const brief = sm(.012, .04, this.avg) * (1 - sm(.2, .42, this.avg));
    const constant = sm(.2, .5, this.avg);
    const B = .3 + .7 * brief + .32 * constant, C = .36 + .16 * brief + .64 * constant;
    const ease = 1 - Math.exp(-dt / (DAY * .7));
    this.B += (B - this.B) * ease; this.C += (C - this.C) * ease;

    const rate = brief * .024 - constant * .032 - (1 - Math.max(brief, constant)) * .011;
    const floor = constant > .3 ? WORST : Math.max(.86, this.thick);
    this.thick = clamp(this.thick - rate * dt, BEST, floor);

    const next = constant > .5 ? (this.recent.length > 4 ? 'blur' : 'constant') : brief > .5 ? 'pulse' : this.sinceTap > DAY * 1.6 ? 'none' : this.mode;
    if (next !== this.pending) { this.pending = next; this.wait = 0; } else this.wait += dt;
    if (this.wait > .5) this.mode = this.pending;

    this.trace.push([this.t, this.level]);
    while (this.trace.length && this.trace[0][0] < this.t - DAY * 12) this.trace.shift();
  }
}

const MESSAGES = {
  idle: 'Your bone is waiting for a signal.',
  pulse: 'Short pulse: builders pull ahead.',
  constant: 'Constant signal: clearers pull ahead.',
  blur: 'Too many taps blur into a constant signal. Clearers pull ahead.',
  none: 'Without a signal, clearing stays ahead.'
};
