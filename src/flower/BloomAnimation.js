/**
 * Controls the blooming timeline.
 * Progress 0 = closed bud, 1 = fully open.
 *
 * Timeline (normalized):
 *  0.00 - 0.10  : bud holds, tiny anticipation
 *  0.10 - 0.45  : stem grows upward
 *  0.35 - 0.75  : outer petals unfold
 *  0.50 - 0.95  : inner petals follow
 *  0.95 - 1.00  : settle
 */
export class BloomAnimation {
  constructor(tulip, options = {}) {
    this.tulip = tulip;
    this.reducedMotion = !!options.reducedMotion;
    this.delay = options.delay ?? 0;

    this.duration = this.reducedMotion ? 0.01 : (options.duration ?? 6.5); // seconds for full bloom
    this.time = -this.delay;
    this.progress = 0;
    this.playing = false;
    this.completed = false;
    this._completeCallbacks = [];
  }

  onComplete(cb) {
    this._completeCallbacks.push(cb);
  }

  play() {
    this.time = -this.delay;
    this.progress = 0;
    this.playing = true;
    this.completed = false;
    this._apply(0);
  }

  replay() {
    // Restart from a closed state with a small cinematic reset feel
    this.time = -this.delay;
    this.progress = 0;
    this.playing = true;
    this.completed = false;
    this._apply(0);
  }

  jumpToFullBloom() {
    this.time = this.duration;
    this.progress = 1;
    this.playing = false;
    this.completed = true;
    this._apply(1);
  }

  update(delta, elapsed) {
    if (!this.playing) {
      // Keep applying current progress so breathing/flutter base stays consistent
      this._apply(this.progress);
      return;
    }

    this.time += delta;
    const local = Math.max(0, this.time);
    const t = Math.min(local / this.duration, 1);

    // Overall eased progress
    this.progress = easeInOutCubic(t);

    // Provide sub-progress for stem and petals for more control
    const stemProgress = easeOutCubic(clamp((t - 0.02) / 0.42, 0, 1));
    const petalProgress = easeInOutCubic(clamp((t - 0.22) / 0.72, 0, 1));

    this.tulip.setBloom(this.progress, { stemProgress, petalProgress });

    if (t >= 0.999 && this.time >= 0 && !this.completed) {
      this.completed = true;
      this.playing = false;
      this.progress = 1;
      this._apply(1);
      for (const cb of this._completeCallbacks) cb();
    }
  }

  _apply(p) {
    // When not actively playing, still apply the static progress
    // so the tulip holds its shape (and update() can add flutter).
    const t = p;
    const stemProgress = easeOutCubic(clamp((t - 0.02) / 0.42, 0, 1));
    // map p back roughly for petal progress
    const petalProgress = easeInOutCubic(clamp((t - 0.05) / 0.90, 0, 1));
    this.tulip.setBloom(t, { stemProgress, petalProgress });
  }
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
