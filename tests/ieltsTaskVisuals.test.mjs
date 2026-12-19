import test from 'node:test';
import assert from 'node:assert/strict';
import { WRITING_VISUALS } from '../src/ielts/taskVisuals.js';
import { writingLessons } from '../src/ielts/readingWriting.js';

const prompt = (id) => writingLessons.find((lesson) => lesson.id === id).practice.prompt;
const rows = (source) => source.split('\n').filter((line) => line.includes('|')).map((line) => line.split('|').map((cell) => cell.trim()));
const numeric = (row) => [row[0], ...row.slice(1).map((cell) => Number(cell.replace(/[% ,]/g, '')))];
const chartRows = (chart) => chart.labels.map((label, i) => [label, ...chart.series.map((series) => series.values[i])]);

test('line, grouped bars and capstone contain exactly the data in their complete task prompts', () => {
  for (const id of ['writing-02', 'writing-04', 'writing-15']) {
    const table = rows(prompt(id));
    const expected = table.slice(1).map(numeric);
    assert.deepEqual(chartRows(WRITING_VISUALS[id]), expected, id);
  }
});

test('museum visual preserves columns and units from the writing task', () => {
  const table = rows(prompt('writing-10'));
  const visual = WRITING_VISUALS['writing-10'];
  assert.deepEqual(visual.headers, table[0]);
  assert.deepEqual(visual.rows, table.slice(1).map(numeric));
});

test('two-visual task keeps enrolments distinct from satisfaction percentages', () => {
  const table = rows(prompt('writing-12'));
  const [enrolments, satisfaction] = WRITING_VISUALS['writing-12'].charts;
  assert.deepEqual(enrolments.labels.map((label, i) => [label, enrolments.values[i]]), table.slice(1, 5).map(numeric));
  assert.deepEqual(satisfaction.labels.map((label, i) => [label, satisfaction.values[i]]), table.slice(6).map(numeric));
  assert.equal(enrolments.unit, 'Enrolments');
  assert.match(satisfaction.unit, /%/);
});

test('all numerical values fit a zero-based chart scale and every series has all category values', () => {
  for (const visual of Object.values(WRITING_VISUALS)) {
    if (visual.series) for (const series of visual.series) {
      assert.equal(series.values.length, visual.labels.length);
      assert.ok(series.values.every((value) => Number.isFinite(value) && value >= 0 && value <= (visual.max || 100)));
    }
    if (visual.charts) for (const chart of visual.charts) {
      assert.equal(chart.labels.length, chart.values.length);
      assert.ok(chart.values.every((value) => value >= 0 && value <= chart.max));
    }
  }
});
