'use strict';

class Registry {
  constructor(terminal) {
    this.terminal = terminal;
    this.counters = new Map();
  }

  counter(name, labels = {}) {
    const key = `${name}|${JSON.stringify(labels)}`;
    if (!this.counters.has(key)) this.counters.set(key, { name, labels, value: 0 });
    const metric = this.counters.get(key);
    return { inc(step = 1) { metric.value += step; } };
  }

  snapshot() {
    return {
      terminal: this.terminal,
      counters: [...this.counters.values()],
    };
  }
}

module.exports = { Registry };
