import type { WorkdayJob } from './normalize';

const WORKDAY_PAGE_SIZE = 20;
const WORKDAY_PAGE_LIMIT = 500;

// NOTE: each Workday page goes through fetchJson with its own retry budget
// and pages are fetched sequentially, so worst-case per-company cost scales
// with page count. With a single Workday company this is tolerable and the
// workflow's 30-minute job timeout is the backstop; do not add per-page
// parallelism without revisiting the budget documented on fetchJson.
export async function fetchWorkdayBoard(
  host: string,
  tenant: string,
  site: string,
  fetchJson: (url: string, init: RequestInit) => Promise<unknown>
): Promise<WorkdayJob[]> {
  const url = `https://${tenant}.${host}.myworkdayjobs.com/wday/cxs/${tenant}/${site}/jobs`;
  const postings: WorkdayJob[] = [];
  let total: number | undefined;
  for (let offset = 0; offset < WORKDAY_PAGE_LIMIT * WORKDAY_PAGE_SIZE; offset += WORKDAY_PAGE_SIZE) {
    const payload = await fetchJson(url, { method: 'POST', body: JSON.stringify({ appliedFacets: {}, limit: WORKDAY_PAGE_SIZE, offset }) }) as { total?: number; jobPostings?: WorkdayJob[] };
    const page = payload.jobPostings;
    if (!Array.isArray(page)) throw new Error('Invalid Workday response');
    // Workday reports `total: 0` on every page after the first.
    if (offset === 0) total = payload.total;
    postings.push(...page);
    if (page.length === 0 || (typeof total === 'number' && postings.length >= total)) break;
  }
  return postings;
}
