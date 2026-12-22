import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchWorkdayBoard } from '../scripts/lib/workday';

test('collects every page although only the first one reports the total', async () => {
  const postings = Array.from({ length: 53 }, (_, index) => ({ title: `Role ${index}`, externalPath: `/job/${index}` }));
  const offsets: number[] = [];
  const jobs = await fetchWorkdayBoard('wd5', 'example', 'Example', async (_url, init) => {
    const { offset, limit } = JSON.parse(String(init.body));
    offsets.push(offset);
    return { total: offset === 0 ? postings.length : 0, jobPostings: postings.slice(offset, offset + limit) };
  });
  assert.equal(jobs.length, 53);
  assert.deepEqual(offsets, [0, 20, 40]);
});
