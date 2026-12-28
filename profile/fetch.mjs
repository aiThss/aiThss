import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const OUT_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(OUT_DIR, 'github.json');

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
    pullRequests(states: [OPEN, CLOSED, MERGED]) {
      totalCount
    }
    issues(states: [OPEN, CLOSED]) {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  if (days.length === 0) {
    return {
      firstDate: null,
      lastDate: null,
      currentStreak: { length: 0, start: null, end: null },
      longestStreak: { length: 0, start: null, end: null, dates: [] }
    };
  }

  // Longest streak
  let bestLen = 0;
  let bestStart = null;
  let bestEnd = null;
  let bestDates = [];

  let runLen = 0;
  let runStart = null;
  let runDates = [];

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (runLen === 0) runStart = d.date;
      runLen += 1;
      runDates.push(d.date);
      if (runLen >= bestLen) {
        bestLen = runLen;
        bestStart = runStart;
        bestEnd = d.date;
        bestDates = [...runDates];
      }
    } else {
      runLen = 0;
      runStart = null;
      runDates = [];
    }
  }

  // Current streak: start from today if >0, else yesterday if >0
  let curLen = 0;
  let curStart = null;
  let curEnd = null;
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (curLen === 0) curEnd = days[idx].date;
    curStart = days[idx].date;
    curLen += 1;
    idx -= 1;
  }

  return {
    firstDate: days[0].date,
    lastDate: days[days.length - 1].date,
    currentStreak: { length: curLen, start: curStart, end: curEnd },
    longestStreak: {
      length: bestLen,
      start: bestStart,
      end: bestEnd,
      dates: bestDates
    }
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log(
      '[fetch] No GITHUB_TOKEN set — skipping live fetch (render.mjs will use sample data unless profile/data/github.json already exists).'
    );
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${login}-profile-cards`
    },
    body: JSON.stringify({ query: QUERY, variables: { login } })
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL failed (${res.status}): ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found.`);
  }

  const contrib = user.contributionsCollection;
  const calendar = contrib.contributionCalendar;
  const repos = user.repositories.nodes ?? [];

  let totalStars = 0;
  const langMap = new Map();
  for (const repo of repos) {
    totalStars += repo.stargazerCount ?? 0;
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name) continue;
      langMap.set(name, (langMap.get(name) ?? 0) + (edge.size ?? 0));
    }
  }

  const languages = [...langMap.entries()]
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes);

  const streaks = computeStreaks(calendar.weeks ?? []);

  const commits =
    (contrib.totalCommitContributions ?? 0) +
    (contrib.restrictedContributionsCount ?? 0);
  const prs = Math.max(
    contrib.totalPullRequestContributions ?? 0,
    user.pullRequests?.totalCount ?? 0
  );
  const issues = Math.max(
    contrib.totalIssueContributions ?? 0,
    user.issues?.totalCount ?? 0
  );

  const output = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits,
      prs,
      issues,
      stars: totalStars,
      repos: user.repositories.totalCount ?? repos.length,
      followers: user.followers?.totalCount ?? 0
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions ?? 0,
      weeks: calendar.weeks ?? [],
      ...streaks
    }
  };

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(
    `[fetch] Saved GitHub data for ${user.login}: ${commits} commits, ${prs} PRs, ${issues} issues, ${totalStars} stars, ${output.stats.repos} repos, ${calendar.totalContributions} contributions.`
  );
}

main().catch((err) => {
  console.error('[fetch] Error:', err.message);
  process.exit(1);
});
