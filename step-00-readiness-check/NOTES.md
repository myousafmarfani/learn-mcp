# Step 00: Readiness Check

My notes for the setup step. Short version: the tools are in, the clone and remotes look right, and I worked through all seven checks. Check 7 is the one I could only do partly, and I say why below.

**My repo**

- Official repo: `panaversity/learn-mcp`
- My fork: `myousafmarfani/learn-mcp`
- Local clone: `D:\learn-mcp`, on `main`
- `origin` is my fork, `upstream` is the official repo. Both have `main` at `62e9a64`, same as my local copy.

## Tool versions

| Tool | Version |
|---|---|
| Node.js | v24.22.3 |
| npm | 11.19.1 |
| Git | 2.56.0.windows.4 |
| Wrangler | 4.171.0 |
| OpenCode | v2.4.4 |

Node is above the 24.22.1 minimum, so the MCP Inspector will start.

## The seven checks

| Check | Passed? | What I read |
|---|---|---|
| 1. Git and GitHub | Yes | Checked the fork, clone and remotes by hand. Committed, tagged and pushed in GitHub Desktop. |
| 2. The terminal | Yes | All four versions printed. Set a variable and read it back, then checked it in a new window. |
| 3. Reading TypeScript | Yes | Read the `checkStock` example and answered the three questions. |
| 4. HTTP, JSON and APIs | Yes | Ran `curl.exe -i` on the repo URL. GitHub rate limited me, so I read a 403 instead of a 200. |
| 5. SQL basics | Yes | Worked the query out by hand from the rows. |
| 6. Keeping secrets safe | Yes | Read `.gitignore` and checked tracked files with `git ls-files`. |
| 7. Working with Claude in a Claude project | Partly | No Claude plan on this machine, so I tested the same loop in OpenCode with the `build-mcp-server` skill. |

### 1. Git and GitHub

The fork exists and the clone is on `main`. `origin` points to my fork, `upstream` to `panaversity`, and both remote branches match my local `main`. I went through this file line by line before saving it: it is a new file holding my results. The same commit also adds my `opencode.json` agent permission file, which is mine, not the bootcamp's.

The commit, the tag and the push were the last part of this check, and I did them in GitHub Desktop. I keep `git commit` and `git push` blocked for the agent, so this bit stays mine to click. The notes commit is `bcef0aa`, and it is pushed. The tag is `step-01-done`, on the step 01 commit.

### 2. The terminal

`node --version`, `npm --version`, `git --version` and `npx wrangler --version` all printed a version, listed in the table above.

The variable test:

```powershell
$env:STOCKROOM_ENV = "dev"
echo $env:STOCKROOM_ENV   # prints dev
```

In a new PowerShell window the same `echo` printed nothing, because the variable only lives in the window that set it.

### 3. Reading TypeScript

1. `{ ok: false, message: "sku and a positive whole quantity are required" }`. The schema wants a whole number, and 2.5 is not one, so it fails before any request goes out.
2. `fetch` returns a promise, so `await` waits for the response before the next line reads it.
3. `{ ok: false, message: "Stock service answered 404" }`, because `res.ok` is false for anything outside 200 to 299.

The function takes `unknown` (whatever the caller sends) and returns `{ ok, message }`, so the caller gets a plain result instead of a throw.

### 4. HTTP, JSON and APIs

I ran `curl.exe -i https://api.github.com/repos/panaversity/learn-mcp`. GitHub rate limited this network, so the status line was `HTTP/1.1 403 rate limit exceeded` instead of 200. The headers still showed `content-type: application/json; charset=utf-8`, and the body was the rate limit message in JSON.

`default_branch` is `main`. I got that from git rather than the API, since both remotes report `refs/heads/main` as HEAD. A repo that does not exist would answer `404 Not Found`. The `Authorization: Bearer <token>` header is how a token goes in a request without putting it in the URL.

### 5. SQL basics

One row: `Karachi Foods | 500`. `WHERE` drops order 12 (total 50) before the grouping, so Lahore Traders has no orders left and does not show up. Karachi Foods keeps 300 and 200, which add up to 500.

`customers.id` is the primary key, and `orders.customer_id` is a foreign key pointing at it.

### 6. Keeping secrets safe

`.gitignore` lines 11 to 13 ignore `.dev.vars` and `.dev.vars.*`, and keep `!.dev.vars.example` so the placeholder file can be committed. `.env` and `.env.*` are covered the same way. `git ls-files` found nothing matching `.env` or `.vars`, so nothing secret is tracked right now.

Locally a Worker reads `NEON_URL` from `.dev.vars`. In production it comes from `wrangler secret put NEON_URL`. If a real key reaches the public fork, I rotate it first: make a new key, revoke the old one. Deleting the commit is not enough once it is public.

### 7. Working with Claude in a Claude project

Being honest here: I don't have a paid Claude plan, so I could not set up a real Claude project, thread or permission prompt. What I could test is the same control loop in OpenCode.

- Permissions ask before any edit or shell command, `git commit` and `git push` are denied, and folders outside the project are denied.
- I started the `build-mcp-server` skill myself and asked which deployment model fits a server that Claude and ChatGPT reach over the internet. It picked a remote server over HTTP, not MCPB or local stdio. No files were edited.
- `git log` shows the upstream commits only, nothing from the agent.

So the checking part works, but the Claude project part is still missing. I'm leaving this one as partly done.

## Reflection

**What I learned:** a readiness check is mostly about proving I can check things myself. The terminal test clicked when the new window lost the variable, and the SQL question made me stop and apply `WHERE` before `GROUP BY` instead of guessing.

**What was hard, and how I got past it:** GitHub rate limited my network during the HTTP check, so I had to read a 403 and work out `default_branch` from git. The Claude project check was harder, because I don't have the plan for it, and I decided to say so instead of pretending.

**What I will learn next on my own:** reading TypeScript and writing SQL, so I can review the agent's code without taking its word for it.
