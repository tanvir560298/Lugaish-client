import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { readingLessons, writingLessons } from '../src/ielts/readingWriting.js';

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://localhost/' });
for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: dom.window[key] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.HTMLMediaElement.prototype.pause = function () {};
const { createRoot } = await import('react-dom/client');
await mkdir(new URL('../tmp/', import.meta.url), { recursive: true });
const bundlePath = new URL(`../tmp/ielts-ui-test-${process.pid}.mjs`, import.meta.url);
const bundle = await build({ entryPoints: [new URL('../src/ielts/IeltsCoursePage.jsx', import.meta.url).pathname], bundle: true, write: false, format: 'esm', platform: 'node', packages: 'external', jsx: 'automatic', loader: { '.css': 'empty' } });
await writeFile(bundlePath, bundle.outputFiles[0].text);
const { IeltsCoursePage } = await import(pathToFileURL(bundlePath.pathname).href);
after(async () => { await unlink(bundlePath); dom.window.close(); });

async function mount(path = '/learn/ielts', clear = true) {
  if (clear) window.localStorage.clear();
  const root = createRoot(document.getElementById('root'));
  await act(async () => root.render(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(Routes, null,
    React.createElement(Route, { path: '/learn/ielts', element: React.createElement(IeltsCoursePage) }),
    React.createElement(Route, { path: '/learn/ielts/:module/:classNumber', element: React.createElement(IeltsCoursePage) }),
    React.createElement(Route, { path: '/learn/ielts/*', element: React.createElement(IeltsCoursePage) }),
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
const stored = () => JSON.parse(window.localStorage.getItem('lugaish_ielts_mastery_v1'));

test('course opens as Academic, lists all60 classes, and filters the curriculum', async () => {
  const unmount = await mount();
  try {
    assert.equal(document.querySelector('.im-track select').value, 'academic');
    await click(button('All 60 classes'));
    assert.equal(document.querySelectorAll('.im-class-list .im-lesson-row').length, 60);
    await fill(document.querySelector('input[type=search]'), 'headings');
    assert.ok(document.querySelectorAll('.im-class-list .im-lesson-row').length > 0);
    assert.ok(document.querySelectorAll('.im-class-list .im-lesson-row').length < 60);
  } finally { await unmount(); }
});

test('Reading answer check, reflection, completion and baseline survive reopening the class', async () => {
  let unmount = await mount('/learn/ielts/reading/01');
  try {
    await click(button('2. Practise'));
    for (const question of readingLessons[0].practice.questions) {
      const answer = Array.isArray(question.answer) ? question.answer[0] : question.answer;
      const fieldset = [...document.querySelectorAll('.im-question')].find(node => node.querySelector('input')?.name === question.id || node.textContent.includes(question.prompt));
      if (question.type === 'choice') await click([...fieldset.querySelectorAll('input')].find(input => input.value === answer));
      else await fill(fieldset.querySelector('input'), answer);
    }
    await click(button('Check my answers'));
    const total = readingLessons[0].practice.questions.length;
    assert.equal(stored().entries['academic:reading-01'].lastScore.correct, total);
    assert.equal(document.querySelectorAll('.im-correct').length, total);
    await click(button('3. Reflect'));
    assert.equal(button('Complete this class').disabled, true);
    await fill(document.querySelector('.im-step:not([hidden]) textarea'), 'I located each answer in its paragraph and will scan names before reading closely next time.');
    assert.equal(button('Complete this class').disabled, false);
    await click(button('Complete this class'));
    assert.ok(stored().entries['academic:reading-01'].completedAt);
    assert.ok(stored().entries['academic:reading-01'].nextReviewAt);
    await unmount();
    unmount = await mount('/learn/ielts/reading/01', false);
    assert.match(document.querySelector('.im-lesson-header').textContent, /Complete/);
    assert.equal(stored().entries['academic:reading-01'].firstScore.correct, total);
  } finally { await unmount(); }
});

test('Writing autosaves drafts and requires a real response, self-review and reflection before completion', async () => {
  const unmount = await mount('/learn/ielts/writing/01');
  try {
    await click(button('2. Practise'));
    await fill(document.querySelector('.im-draft-label textarea'), 'A short draft.');
    assert.equal(stored().entries['academic:writing-01'].draft, 'A short draft.');
    for (const input of document.querySelectorAll('.im-checklist input')) await click(input);
    await click(button('3. Reflect'));
    await fill(document.querySelector('.im-step:not([hidden]) textarea'), 'I will develop my comparison with figures and avoid describing each row separately.');
    assert.equal(button('Complete this class').disabled, true);
    await click(button('2. Practise'));
    await fill(document.querySelector('.im-draft-label textarea'), writingLessons[0].practice.modelAnswer);
    await click(button('3. Reflect'));
    assert.equal(button('Complete this class').disabled, false);
    await click(button('Complete this class'));
    assert.ok(stored().entries['academic:writing-01'].completedAt);
  } finally { await unmount(); }
});

test('invalid class URLs offer recovery instead of showing a different class', async () => {
  for (const path of ['/learn/ielts/reading/99', '/learn/ielts/unknown/01', '/learn/ielts/missing']) {
    const unmount = await mount(path);
    try { assert.match(document.querySelector('h1').textContent, /could not be found/); }
    finally { await unmount(); }
  }
});

test('an empty answer submission and a reflection cannot complete an objective class', async () => {
  const unmount = await mount('/learn/ielts/reading/01');
  try {
    await click(button('2. Practise'));
    await click(button('Check my answers'));
    await click(button('3. Reflect'));
    await fill(document.querySelector('.im-step:not([hidden]) textarea'), 'I need to read the passage carefully before answering every question.');
    assert.equal(button('Complete this class').disabled, true);
    assert.equal(stored().entries['academic:reading-01'].completedAt, undefined);
  } finally { await unmount(); }
});

test('the Writing capstone requires each task minimum separately and restores both drafts', async () => {
  let unmount = await mount('/learn/ielts/writing/15');
  try {
    await click(button('2. Practise'));
    const drafts = document.querySelectorAll('.im-draft-label textarea');
    await fill(drafts[0], 'word '.repeat(149));
    await fill(drafts[1], 'word '.repeat(300));
    for (const input of document.querySelectorAll('.im-checklist input')) await click(input);
    await click(button('3. Reflect'));
    await fill(document.querySelector('.im-step:not([hidden]) textarea'), 'I will leave enough time to complete the overview and check my main argument.');
    assert.equal(button('Complete this class').disabled, true, '449 total words cannot conceal an undersized Task 1');
    await click(button('2. Practise'));
    await fill(document.querySelectorAll('.im-draft-label textarea')[0], 'word '.repeat(150));
    await click(button('3. Reflect'));
    assert.equal(button('Complete this class').disabled, false);
    await unmount();
    unmount = await mount('/learn/ielts/writing/15', false);
    assert.equal(stored().entries['academic:writing-15'].draftTask1.trim().split(/\s+/).length, 150);
    assert.equal(stored().entries['academic:writing-15'].draftTask2.trim().split(/\s+/).length, 300);
  } finally { await unmount(); }
});

test('General Training selects the corresponding benchmark without changing the Academic default', async () => {
  const unmount = await mount();
  try {
    const select = document.querySelector('.im-track select');
    assert.equal(select.value, 'academic');
    await act(async () => { select.value = 'general'; select.dispatchEvent(new Event('change', { bubbles: true })); });
    assert.equal(stored().track, 'general');
    assert.match(document.querySelector('.im-benchmark a').href, /general-training-test$/);
  } finally { await unmount(); }
});
