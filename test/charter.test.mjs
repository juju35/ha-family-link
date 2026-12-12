// The ha-* charter: no filled button (an outline on a see-through face, the accent outline for the main action of a
// block and red for danger), tiles with a 10 px radius, popups at the top of the card.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bundle } from '../scripts/bundle.mjs';

const source = bundle('src/family-link-card/index.js');
// The cards' CSS is written one rule per line.
const css = [...source.matchAll(/^\s*([.@][^{}\n]*)\{([^{}\n]*)\}\s*$/gm)].map((m) => [m[1].split(',').map((s) => s.trim()), m[2]]);
const rules = (sel) => css.filter(([sels]) => sels.includes(sel)).map(([, body]) => body);
const BUTTONS = ['.btn', '.act', '.pchip', '.qchip', '.chip', '.stepper'];
const STATES = ['.btn.red', '.btn.blue', '.btn.green', '.btn.big', '.act.ringing', '.act.sos', '.chip.sel', '.periods .pchip', '.periods .pchip.sel'];

test('charter: no filled button', () => {
  for (const sel of BUTTONS) {
    const base = rules(sel).join(';');
    assert.match(base, /background: transparent/, sel);
    assert.match(base, /border: 1px solid color-mix\(in srgb, var\(--primary-text-color\) 18%, transparent\)/, sel);
  }
  assert.match(rules('.btn').join(';'), /border-radius: 18px/);
  assert.match(rules('.btn').join(';'), /font-size: 13px; font-weight: 500/);
  for (const sel of STATES) for (const r of rules(sel)) assert.doesNotMatch(r, /background(-color)?:/, sel);
  // Only hover tints the face, lightly.
  const hover = css.filter(([sels]) => sels.some((s) => s.includes(':hover') && BUTTONS.some((b) => s.startsWith(b))));
  assert.ok(hover.length);
  for (const [, body] of hover) assert.match(body, /background: color-mix\(in srgb, var\(--bc[^)]*\)\) 8%, transparent\)/);
});

test('charter: the main action of a block is the only accent button, danger ones in red', () => {
  const classes = [...source.matchAll(/<button class="(btn[^"]*)" data-action="([\w-]+)"/g)].map((m) => [m[2], m[1].split(' ')]);
  const accent = (c) => classes.filter(([, cl]) => cl.includes(c)).map(([a]) => a).sort();
  assert.deepEqual(accent('blue'), ['refresh-location']);
  assert.deepEqual(accent('green'), ['unlock']);
  assert.deepEqual(accent('red'), ['confirm-yes', 'revoke', 'send-emergency']);
  assert.ok(!/<button class="btn[^"]*"[^>]*style=/.test(source), 'no inline colour on a button');
});

test('charter: tiles with a 10 px radius, popups at the top of the card', () => {
  for (const sel of ['.tile', '.mini-tile']) assert.match(rules(sel).join(';'), /border-radius: 10px/, sel);
  assert.match(rules('.layer').join(';'), /top: 0/);
});
