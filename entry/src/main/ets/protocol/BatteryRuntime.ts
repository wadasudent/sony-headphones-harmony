const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const MAX_GAP = 3 * MINUTE;
const MIN_DROP = 5;
const MAX_SAMPLES = 48;

export interface BatterySample {
  mode: number;
  codec: number;
  drop: number;
  minutes: number;
}

export interface BatteryReading {
  level: number;
  charging: boolean;
  mode: number;
  codec: number;
  time: number;
}

export class BatteryEstimate {
  remainingMinutes: number = -1;
  recentDrain: number = -1;
  earlierDrain: number = -1;
}

function validMode(mode: number): boolean {
  return Number.isInteger(mode) && mode >= 0 && mode <= 2;
}

function validCodec(codec: number): boolean {
  return Number.isInteger(codec) && codec > 0 && codec <= 255;
}

function usable(sample: BatterySample): boolean {
  return validMode(sample.mode) && validCodec(sample.codec) &&
    Number.isInteger(sample.drop) && sample.drop >= MIN_DROP && sample.drop <= 100 &&
    Number.isFinite(sample.minutes) && sample.minutes >= 30 &&
    sample.minutes >= 6 * sample.drop && sample.minutes <= 45 * sample.drop;
}

function pointsPerHour(samples: BatterySample[]): number {
  let minutes = 0;
  let drop = 0;
  for (const sample of samples) {
    minutes += sample.minutes;
    drop += sample.drop;
  }
  return 60 * drop / minutes;
}

export class BatteryRuntime {
  private samples: BatterySample[] = [];
  private start?: BatteryReading;
  private last?: BatteryReading;

  load(serialized: string): void {
    this.reset();
    try {
      const samples = JSON.parse(serialized) as BatterySample[];
      if (Array.isArray(samples)) {
        this.samples = samples.filter((sample: BatterySample) => sample !== null && usable(sample)).slice(-MAX_SAMPLES);
      }
    } catch (_) { /* Unreadable history starts a new estimate. */ }
  }

  serialize(): string { return JSON.stringify(this.samples); }

  resetInterval(): void {
    this.start = undefined;
    this.last = undefined;
  }

  reset(): void {
    this.samples = [];
    this.resetInterval();
  }

  observe(reading: BatteryReading): boolean {
    if (!Number.isInteger(reading.level) || reading.level < 0 || reading.level > 100 ||
      reading.charging || !validMode(reading.mode) || !validCodec(reading.codec)) {
      this.resetInterval();
      return false;
    }
    const previous = this.last;
    const start = this.start;
    this.last = reading;
    if (start === undefined || previous === undefined || reading.time <= previous.time ||
      reading.time - previous.time > MAX_GAP || reading.time - start.time > 12 * HOUR ||
      reading.mode !== previous.mode || reading.codec !== previous.codec || reading.level > previous.level) {
      this.start = reading;
      return false;
    }

    const sample: BatterySample = {
      mode: reading.mode,
      codec: reading.codec,
      drop: start.level - reading.level,
      minutes: (reading.time - start.time) / MINUTE
    };
    if (sample.drop < MIN_DROP) { return false; }
    this.start = reading;
    if (!usable(sample)) { return false; }
    this.samples.push(sample);
    if (this.samples.length > MAX_SAMPLES) { this.samples.shift(); }
    return true;
  }

  estimate(level: number, mode: number, codec: number): BatteryEstimate {
    const result = new BatteryEstimate();
    if (level <= 0 || level > 100 || !validMode(mode) || !validCodec(codec)) { return result; }
    const matching = this.samples.filter((sample: BatterySample) => sample.mode === mode && sample.codec === codec);
    if (matching.length < 2) { return result; }
    result.recentDrain = pointsPerHour(matching.slice(-3));
    result.remainingMinutes = level * 60 / result.recentDrain;
    if (matching.length >= 6) {
      result.earlierDrain = pointsPerHour(matching.slice(-6, -3));
    }
    return result;
  }
}
