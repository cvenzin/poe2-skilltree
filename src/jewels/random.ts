// PoE's TinyMT32 variant. The recurrence differs from stock TinyMT.
// Reuse one state for repeated reseeds during exhaustive socket searches.
const A = 0x8f7011ee;
const B = 0xfc78ff1f;
const C = 0x3793fdff;
const range = 0x100000000;

export class JewelRandom {
  private a = 0;
  private b = 0;
  private c = 0;
  private d = 0;

  reset(key: readonly number[]) {
    let a = 0, b = A, c = B, d = C;
    // Rotate the four registers instead of indexing a circular buffer.
    for (let round = 0; round < 12; round++) {
      const final = round >= 8;
      const combined = final ? (a + b + d) >>> 0 : a ^ b ^ d;
      const mixed = Math.imul(combined ^ (combined >>> 27), final ? 1566083941 : 1664525);
      const input = round === 0 ? key.length : key[round - 1] ?? 0;
      const index = round % 4;
      a = (final ? b ^ mixed : b + mixed) >>> 0;
      const value = final ? mixed - index : mixed + index + input;
      b = (final ? c ^ value : c + value) >>> 0;
      c = d;
      d = value >>> 0;
    }
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
    for (let i = 0; i < 8; i++) this.step();
  }

  private step() {
    const y = this.d ^ (this.d << 1);
    const t = (this.a & 0x7fffffff) ^ this.b ^ this.c;
    const x = t ^ (t >>> 1) ^ y;
    this.a = this.b;
    this.b = this.c ^ ((x & 1) ? A : 0);
    this.c = y ^ (x << 10) ^ ((x & 1) ? B : 0);
    this.d = x;
  }

  below(bound: number) {
    const limit = range - range % bound;
    for (;;) {
      this.step();
      const sum = this.a + (this.c >>> 8);
      const word = (this.d ^ sum ^ ((sum & 1) ? C : 0)) >>> 0;
      if (word < limit) return word % bound;
    }
  }
}
