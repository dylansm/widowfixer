# widowfixer

Simply add the class:

```
.wf
```

To any block of text to remove unwanted typographical widows.

When the last line of a block holds a single word, the library adjusts the block's word-spacing by the smallest amount that brings a second word onto that line. It tries offsets in 0.25px steps, loosening up to 8px or tightening down to -1px, relative to the block's own word-spacing. If nothing in that range fixes the widow, the block is left untouched.

It re-checks when a block is resized and when web fonts finish loading.

## Settings

The limits are the four fields at the top of the `WidowFixer` class in `main.js`: `wordThreshold`, `minSpacing`, `maxSpacing` and `step`.

## Things to watch for

1. Put the class on the text block itself (a paragraph, a heading), not on a wrapper around several blocks.
2. Inline markup, links, superscripts and subscripts inside the block are fine.
3. A widow is left alone when the last two words cannot fit on one line together.
4. Blocks added to the page after load are not picked up.

## Testing

`test.js` resizes `index.html` through a range of widths and checks every block against a brute-force search. It needs [playwright-cli](https://playwright.dev) and a served copy of this folder:

```
python3 -m http.server
playwright-cli open --browser=chromium http://localhost:8000/index.html
playwright-cli run-code --filename=test.js
```

Use `--browser=webkit` or `--browser=firefox` for the other engines.

## Browser compatibility

- Current Chrome, Firefox, Safari and Edge (needs `ResizeObserver`).
