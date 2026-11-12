class WidowFixer {
  constructor() {
    // A last line holding this many words or fewer is a widow.
    this.wordThreshold = 1;
    // Limits and step of the px offset applied to the element's own word-spacing.
    this.minSpacing = -1;
    this.maxSpacing = 8;
    this.step = 0.25;

    const elements = [...document.querySelectorAll('.wf')];
    this.pending = new Set();
    elements.forEach((el) => this.fix(el));

    const observer = new ResizeObserver((entries) => entries.forEach((e) => this.schedule(e.target)));
    elements.forEach((el) => observer.observe(el));
    // A late web font changes word widths without resizing the element.
    if (document.fonts) {
      document.fonts.ready.then(() => elements.forEach((el) => this.schedule(el)));
    }
  }

  // Debounced: fix() reflows the element once per spacing it tries.
  schedule(el) {
    this.pending.add(el);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.pending.forEach((p) => this.fix(p));
      this.pending.clear();
    }, 100);
  }

  // Applies the smallest word-spacing offset that removes the widow, or none if nothing in range does.
  fix(el) {
    const { style } = el;
    style.wordSpacing = '';
    const words = WidowFixer.lastWords(el, this.wordThreshold + 1);
    if (!WidowFixer.hasWidow(words)) return;

    const base = parseFloat(window.getComputedStyle(el).wordSpacing) || 0;
    const fixedBy = (offset) => {
      if (offset < this.minSpacing || offset > this.maxSpacing) return false;
      style.wordSpacing = `${base + offset}px`;
      return !WidowFixer.hasWidow(words);
    };
    const limit = Math.max(this.maxSpacing, -this.minSpacing);
    for (let i = 1; i * this.step <= limit; i++) {
      // Loosening first: at equal size it reads better than tightening.
      if (fixedBy(i * this.step) || fixedBy(-i * this.step)) return;
    }
    style.wordSpacing = '';
  }

  // Ranges for the last `count` words, or none if the text is shorter than that.
  // A word runs to the next whitespace, even across inline elements: "end.<sup>1</sup>" is one word.
  static lastWords(el, count) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const words = [];
    let midWord = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.nodeValue;
      const re = /\S+/g;
      for (let m = re.exec(text); m; m = re.exec(text)) {
        const end = m.index + m[0].length;
        if (midWord && m.index === 0) {
          Object.assign(words[words.length - 1], { endNode: node, end });
        } else {
          words.push({ node, start: m.index, endNode: node, end });
        }
      }
      midWord = /\S$/.test(text);
    }
    if (words.length < count) return [];
    return words.slice(-count).map((w) => {
      const range = document.createRange();
      range.setStart(w.node, w.start);
      range.setEnd(w.endNode, w.end);
      return range;
    });
  }

  // True when the first and last of `words` end on different lines.
  static hasWidow(words) {
    if (!words.length) return false;
    const endRect = (range) => {
      const rects = range.getClientRects();
      return rects[rects.length - 1];
    };
    const a = endRect(words[0]);
    const b = endRect(words[words.length - 1]);
    if (!a || !b) return false; // not rendered, e.g. display: none
    // Same line if either rect's vertical middle falls inside the other: tolerates sup/sub offsets.
    const holdsMiddle = (outer, inner) => {
      const middle = (inner.top + inner.bottom) / 2;
      return middle > outer.top && middle < outer.bottom;
    };
    return !(holdsMiddle(a, b) || holdsMiddle(b, a));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  (() => new WidowFixer())();
});
