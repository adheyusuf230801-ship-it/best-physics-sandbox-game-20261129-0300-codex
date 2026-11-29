// A small integer PRNG. Its entire state belongs to the simulation.
export class Random {
  constructor(seed = 1) { this.state = seed >>> 0 || 1; }
  next() {
    let x = this.state;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.state = x >>> 0;
    return this.state / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
}
