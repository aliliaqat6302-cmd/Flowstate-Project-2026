import assert from "node:assert/strict";
import { test } from "node:test";
import { printWithSize } from "../../src/lib/print.js";

function printEnvironment(t) {
  class TestElement {
    style = {};
    children = [];

    append(item) {
      item.parent = this;
      this.children.push(item);
    }

    remove() {
      this.parent.children = this.parent.children.filter((item) => item !== this);
    }

    getBoundingClientRect() {
      return { height: 192 };
    }
  }

  const body = new TestElement();
  const head = new TestElement();
  const classes = new Set();
  body.classList = { add: (name) => classes.add(name), remove: (name) => classes.delete(name) };
  const receipt = { cloneNode: () => new TestElement() };
  const document = {
    body, head, createElement: () => new TestElement(),
    getElementById: (id) => body.children.find((element) => element.id === id),
    querySelector: () => receipt,
  };
  const window = new EventTarget();
  const dispatched = [];
  window.print = () => {
    assert.ok(classes.has("printing"));
    const [printContainer] = body.children;
    assert.equal(printContainer.children.length, 1);
    dispatched.push({ size: head.children[0].textContent, contentWidth: printContainer.style.width });
  };
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  globalThis.document = document;
  globalThis.window = window;
  t.after(() => {
    globalThis.document = previousDocument;
    globalThis.window = previousWindow;
  });

  return { document, window, dispatched, classes };
}

test("receipt printing uses the selected paper, prevents duplicate jobs and cleans up", (t) => {
  const { document, window, dispatched, classes } = printEnvironment(t);
  for (const [paper, size, width] of [
    ["58mm", "58mm 57mm", "54mm"],
    ["80mm", "80mm 59mm", "74mm"],
    ["A4", "A4", "180mm"],
  ]) {
    assert.equal(printWithSize(paper), true);
    assert.equal(printWithSize(paper), false);
    assert.deepEqual(dispatched.at(-1), { size: `@page { size: ${size}; margin: ${paper === "A4" ? 15 : paper === "58mm" ? 2 : 3}mm; }`, contentWidth: width });
    window.dispatchEvent(new Event("afterprint"));
    assert.equal(document.body.children.length, 0);
    assert.equal(document.head.children.length, 0);
    assert.ok(!classes.has("printing"));
  }
  assert.equal(printWithSize("A4", null), false);
});

test("a browser print failure removes the temporary receipt", (t) => {
  const { document, window, classes } = printEnvironment(t);
  window.print = () => { throw new Error("Printing unavailable"); };
  assert.equal(printWithSize("A4"), false);
  assert.equal(document.body.children.length, 0);
  assert.equal(document.head.children.length, 0);
  assert.ok(!classes.has("printing"));
});
