const base = process.env.LOAD_BASE_URL ?? "http://localhost:3102";
const password = "load-test-password-123";
const levels = [10, 50, 100];

function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

function cookiesFrom(response) {
  return response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
}

async function timed(request) {
  const started = performance.now();
  const response = await request();
  return { ms: performance.now() - started, response };
}

async function runUser(index) {
  const email = `load${index}@example.edu`;
  const login = await timed(() =>
    fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }),
  );
  if (!login.response.ok) throw new Error(`login ${index}: ${login.response.status}`);
  const cookie = cookiesFrom(login.response);

  const dashboard = await timed(() =>
    fetch(`${base}/`, { headers: { cookie } }),
  );
  const api = await timed(() =>
    fetch(`${base}/api/assignments`, { headers: { cookie } }),
  );
  return {
    login: login.ms,
    dashboard: dashboard.ms,
    api: api.ms,
    statuses: [dashboard.response.status, api.response.status],
  };
}

console.log(`Load test against ${base} (synthetic users only)`);
for (const concurrency of levels) {
  const started = performance.now();
  const results = await Promise.all(
    Array.from({ length: concurrency }, (_, index) => runUser(index + 1)),
  );
  const totalMs = performance.now() - started;
  const summarize = (key) => {
    const values = results.map((entry) => entry[key]);
    return {
      p50: Math.round(percentile(values, 0.5)),
      p95: Math.round(percentile(values, 0.95)),
      max: Math.round(Math.max(...values)),
    };
  };
  const failures = results.filter((entry) =>
    entry.statuses.some((status) => status >= 500),
  ).length;
  console.log(
    JSON.stringify(
      {
        concurrency,
        wallClockMs: Math.round(totalMs),
        requestsPerSecond: Math.round((concurrency * 3) / (totalMs / 1000)),
        loginMs: summarize("login"),
        dashboardMs: summarize("dashboard"),
        apiMs: summarize("api"),
        serverErrorResponses: failures,
      },
      null,
      2,
    ),
  );
}
