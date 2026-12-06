'use strict';

class Registry {
  constructor(terminal) {
    this.terminal = terminal;
    this.counters = new Map();
    this.histograms = new Map();
  }

  counter(name, labels = {}) {
    const key = `${name}|${JSON.stringify(labels)}`;
    if (!this.counters.has(key)) this.counters.set(key, { name, labels, value: 0 });
    const metric = this.counters.get(key);
    return { inc(step = 1) { metric.value += step; } };
  }

  histogram(name, labels = {}) {
    const key = `${name}|${JSON.stringify(labels)}`;
    if (!this.histograms.has(key)) this.histograms.set(key, { name, labels, buckets: [], count: 0, sum: 0 });
    const metric = this.histograms.get(key);
    return {
      observe(seconds) {
        metric.buckets.push(seconds);
        metric.count += 1;
        metric.sum += seconds;
      },
    };
  }

  snapshot() {
    return {
      terminal: this.terminal,
      counters: [...this.counters.values()],
      histograms: [...this.histograms.values()],
    };
  }
}

module.exports = { Registry };
