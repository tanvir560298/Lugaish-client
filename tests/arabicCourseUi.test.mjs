import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';


const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/' });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.HTMLMediaElement.prototype.pause = function () {};
const { createRoot } = await import('react-dom/client');
await mkdir(new URL('../tmp/', import.meta.url), { recursive: true });
const bundlePath = new URL(`../tmp/arabic-ui-test-${process.pid}.mjs`, import.meta.url);
const bundle = await build({ entryPoints: [new URL('../src/arabic/ArabicCoursePage.jsx', import.meta.url).pathname], bundle: true, write: false, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' } });
await writeFile(bundlePath, bundle.outputFiles[0].text);
const { ArabicCoursePage } = await import(pathToFileURL(bundlePath.pathname).href);
after(async () => { await unlink(bundlePath); dom.window.close(); });

async function mount(path = '/learn/arabic', clear = true) {
  if (clear) window.localStorage.clear();
  const root = createRoot(document.getElementById('root'));
  await act(async () => root.render(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(Routes, null,
    React.createElement(Route, { path: '/learn/arabic', element: React.createElement(ArabicCoursePage) }),
    React.createElement(Route, { path: '/learn/arabic/:week/:slot', element: React.createElement(ArabicCoursePage) }),
    React.createElement(Route, { path: '/learn/arabic/*', element: React.createElement(ArabicCoursePage) }),
  ))));
  return async () => { await act(async () => root.unmount()); };
}
const button = text => [...document.querySelectorAll('button')].find(node => node.textContent.trim() === text);
const click = async element => { assert.ok(element, 'Expected an interactive control'); await act(async () => element.click()); };
async function fill(element, value) {
  assert.ok(element, 'Expected a text field');
  await act(async () => {
    const prototype = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
const stored = () => JSON.parse(window.localStorage.getItem('lugaish_arabic_year_v1'));


test('Arabic course shows52weeks and156 real class links',async()=>{const unmount=await mount('/learn/arabic');try{assert.equal(document.querySelectorAll('.ay-week').length,52);assert.equal(document.querySelectorAll('.ay-class-row').length,156);assert.match(document.querySelector('h1').textContent,/আরবি/);}finally{await unmount();}});
test('invalid Arabic class route offers recovery',async()=>{const unmount=await mount('/learn/arabic/99/1');try{assert.match(document.querySelector('h1').textContent,/পাওয়া যাচ্ছে না/);}finally{await unmount();}});
