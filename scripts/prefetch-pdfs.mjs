// Reads every open solicitation PDF of imported DIBBS days through the
// site's /api/solicitations/prefetch endpoint, one batch per request, and
// saves the details read from each. Run it after scripts/sync-dibbs.mjs.
//
//   SYNC_SECRET=... node scripts/prefetch-pdfs.mjs [base-url] [MM-DD-YYYY]
//
// The default site is http://127.0.0.1:3000. Without a date it reads the
// newest list DIBBS has posted; earlier days are left alone. The three daily
// runs each continue where the last one stopped. It stops after MAX_MINUTES (default 50) and leaves the rest for
// the next scheduled run, so a large day never fails the job.

const base = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/$/, "");
const date = process.argv[3] || "";
const secret = process.env.SYNC_SECRET || "";
const deadline = Date.now() + Number(process.env.MAX_MINUTES || 50) * 60000;
if (!secret) {
  console.error("Set SYNC_SECRET to the site's SYNC_SECRET config var.");
  process.exit(1);
}
if (date && !/^\d{2}-\d{2}-\d{4}$/.test(date)) {
  console.error(`Invalid date "${date}". Use MM-DD-YYYY.`);
  process.exit(1);
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const timeLeft = () => Date.now() < deadline;

async function call(url, init) {
  for (let attempt = 1; ; ) {
    let response, body;
    try {
      response = await fetch(url, { ...init, signal: AbortSignal.timeout(90000) });
      body = await response.json();
    } catch (error) {
      // Network trouble, or the server waking up.
      if (attempt++ >= 4) throw error;
      console.log(`Request failed (${error.message}), retrying`);
      await wait(attempt * 10000);
      continue;
    }
    if (response.ok) return body;
    // A wrong or missing secret will not fix itself; fail the job so it shows.
    if (response.status === 403) {
      console.error("The site refused the SYNC_SECRET. Check it matches the one set on the site.");
      process.exit(1);
    }
    // Another run is reading a batch right now; take turns.
    if (response.status === 409 && timeLeft()) {
      await wait(15000);
      continue;
    }
    // A day that was never imported will not appear by retrying.
    if (response.status === 409 || /not been imported/.test(body.message) || attempt++ >= 4)
      throw new Error(body.message || `HTTP ${response.status}`);
    console.log(`Request failed (${body.message || response.status}), retrying`);
    await wait(attempt * 10000);
  }
}

const dates = date ? [date] : (await call(`${base}/api/dates`)).dates.slice(0, 1);
let read = 0;
const failed = [];
for (const day of dates) {
  if (!timeLeft()) break;
  console.log(`Reading solicitation PDFs for ${day}`);
  try {
    for (;;) {
      const batch = await call(`${base}/api/solicitations/prefetch?date=${day}`, {
        method: "POST",
        headers: { "x-sync-secret": secret },
      });
      read += batch.read;
      failed.push(...batch.failed);
      console.log(`Read ${read}, ${batch.remaining} left`);
      // Stop when nothing is left, when a whole batch only failed (DIBBS is
      // down), or when time is up; the next scheduled run picks up the rest.
      if (!batch.remaining || !batch.read) break;
      if (!timeLeft()) {
        console.log(`Out of time with ${batch.remaining} left; the next run continues.`);
        break;
      }
    }
  } catch (error) {
    // A day not imported yet, or the site briefly down: move on.
    console.log(`Skipped ${day}: ${error.message}`);
  }
}
for (const line of failed) console.log(`Failed ${line}`);
console.log(`Done: read ${read}, failed ${failed.length}.`);
