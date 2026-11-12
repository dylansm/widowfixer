// Checks index.html across viewport widths: every .wf box must carry exactly the smallest
// word-spacing offset that leaves 2+ words on its last line, or none when no offset in range works.
// Run against a served copy of this folder:
//   playwright-cli open --browser=chromium http://localhost:8000/index.html   (or webkit, firefox)
//   playwright-cli run-code --filename=test.js
async (page) => {
  const check = () => {
    // Measured independently of main.js: every word's rect, grouped into lines by vertical position.
    const lastLineWords = (el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const rects = [];
      let midWord = false;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const re = /\S+/g;
        for (let m = re.exec(node.nodeValue); m; m = re.exec(node.nodeValue)) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const list = range.getClientRects();
          if (midWord && m.index === 0) rects.pop();
          rects.push(list[list.length - 1]);
        }
        midWord = /\S$/.test(node.nodeValue);
      }
      const last = rects[rects.length - 1];
      const middle = (r) => (r.top + r.bottom) / 2;
      const sameLine = (r) => Math.abs(middle(r) - middle(last)) < Math.min(r.height, last.height) * 0.75;
      let count = 0;
      while (count < rects.length && sameLine(rects[rects.length - 1 - count])) count++;
      return count;
    };
    return [...document.querySelectorAll('.wf')].map((el, i) => {
      const applied = el.style.wordSpacing;
      let expected = '';
      el.style.wordSpacing = '';
      if (lastLineWords(el) < 2) {
        const offsets = [];
        for (let s = 0.25; s <= 8; s += 0.25) offsets.push(s, ...(s <= 1 ? [-s] : []));
        const best = offsets.find((s) => {
          el.style.wordSpacing = `${s}px`;
          return lastLineWords(el) >= 2;
        });
        expected = best === undefined ? '' : `${best}px`;
      }
      el.style.wordSpacing = applied;
      return applied === expected ? null : `box ${i}: applied "${applied}", expected "${expected}"`;
    });
  };
  const failures = [];
  let adjusted = 0;
  for (let width = 400; width <= 1600; width += 25) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(400);
    adjusted += await page.evaluate(() => [...document.querySelectorAll('.wf')].filter((el) => el.style.wordSpacing).length);
    (await page.evaluate(check)).forEach((f) => f && failures.push(`${width}px ${f}`));
  }
  if (failures.length) throw new Error(`\n${failures.join('\n')}`);
  return `ok: ${adjusted} adjustments verified`;
}
