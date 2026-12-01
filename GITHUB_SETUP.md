# One-time: get a GitHub Personal Access Token (to host the 4.3 GB download)

We're uploading the release zip to a **GitHub Release** (unlimited size, free for
public repos — unlike Cloudflare Pages which caps files at 25 MiB). Uploading via
the GitHub API needs a token. You create it once here; I handle everything after.

## 1. Create the token

1. Open **https://github.com/settings/tokens/new** (you must be logged into your
   GitHub account — the one that will own the OpenField repo).
2. **Note:** the *access token* box (a `ghp_…` string) is shown **only once**,
   right after you click the button at the bottom. Copy it before the page ever
   refreshes.
3. Fill the form like this:

   | Field | Value |
   |---|---|
   | **Note** | `openfield-release-uploads` |
   | **Expiration** | choose something (e.g. 30 days) — it's only used for upload sessions |
   | **Select scopes** | tick **`repo`** (this one checkbox covers everything a public repo needs: contents read/write, release management, repo creation) |

4. Click **Generate token** at the very bottom.

> That's it — **`repo` is the only scope you need.** Do **not** tick any other
> boxes (no `admin:*`, no `sudo`, no `workflow`, etc.).

## 2. Hand it to me

Paste the `ghp_…` token into this chat (e.g. `token = ghp_…`).
I will then:
- confirm which account it belongs to,
- ask you which GitHub **username** the OpenField repo should live under
  (defaults to the token's owner — probably `kunalavhad74`),
- create the repo (or find the existing one), push the catalog + website, and
  upload the 4.3 GB zip + `.sha256` as a release,
- wire the resulting download URL into the site and redeploy.

## 3. About the token

- It is **session-only** — I never write it to a file, never commit it, and I
  use it only in transient (non-persistent) env vars during the upload.
- After we're done you can **revoke it anytime** at
  **https://github.com/settings/tokens** (find `openfield-release-uploads` →
  Delete). Deleting it does **not** remove anything already uploaded — the zip
  stays on the repo and the download keeps working.

## Optional: if you prefer, create a scoped token instead of `repo`

If you'd rather not grant `repo` broadly, these three granular scopes do the job
for a **public** repo:
- `public_repo` (Contents: Read & write — needed to push files & upload assets)
- `admin:public_repo` (Admin: Manage a public repo — needed to create the repo and manage releases)

Either the single `repo` scope **or** those two scoped checkboxes work.
