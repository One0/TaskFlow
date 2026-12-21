# Aurora · a three-minute product tour

This fictional release workspace contains 77 tasks. The 45 PROD IDs follow the roadmap. The remaining foundation and release tasks, dates, priorities, statuses and descriptions illustrate a workflow. They are not an audit log or a QA report.

## Run locally

From the repository root in two terminals, use Python 3.13 and the Node version from the main README. Leave ports 8137 and 3138 free. Check that the backend starts before opening the app.

```sh
cd backend
uv run --python 3.13 --locked --extra dev python ../docs/aurora/demo.py
```

```sh
cd frontend
npm ci --strict-peer-deps --engine-strict &&
npm run build &&
cp -R public .next/standalone/ &&
cp -R .next/static .next/standalone/.next/ &&
API_ORIGIN=http://127.0.0.1:8137 HOSTNAME=127.0.0.1 PORT=3138 node .next/standalone/server.js
```

Visit http://127.0.0.1:3138 in a fresh browser session. Stop both servers with Ctrl+C. A new demo backend starts with fresh temporary SQLite data. Run in a separate checkout if another frontend build is active.

1. **Overview** shows 57 completed tasks, three due today and two overdue. Search for PROD-006 to find the planning work.
2. **Upcoming → Week**. Clear filters and set the daily limit to four. Find the Tuesday immediately after the Monday printed by the demo server. If it falls outside the first seven days, use the right arrow (**Next week**) once. Look for six tasks on Tuesday. Choose **Review suggestions** and check that Tuesday goes from six to four. The proposed destinations depend on the displayed week. Choose **Apply 2 changes**, then **Undo plan** and confirm.
3. **Completed**. Choose **Select**, check two tasks and confirm **Reopen selected (2)**. The count falls from 57 to 55. Choose **Undo reopen** and check that Analytics shows 57 of 77 tasks complete again.

![Upcoming week](Week.png)
![Plan preview](Balance.png)
![Analytics](Analytics.png)

## Contribute

Start with [the contribution guide](../../CONTRIBUTING.md). Reproduce one small issue, describe the expected result and add a focused regression test. Good places to investigate include keyboard focus after undo, date boundaries and stale edits across tabs.
