# site-deploys

One place to publish static websites to GitHub Pages.

Each folder in `sites/` becomes its own public repository with GitHub Pages turned on:

```
sites/bcintlogistics/  →  github.com/31337gg/bcintlogistics  →  https://31337gg.github.io/bcintlogistics/
```

## How it works

1. Add or change files in `sites/<name>/` and push to `main`.
2. The **Deploy sites to GitHub Pages** workflow runs for the folders that changed:
   - creates `31337gg/<name>` if it does not exist yet;
   - replaces its contents with `sites/<name>/` and pushes to `main`;
   - turns on GitHub Pages (branch `main`, root) if it is off.
3. The workflow summary lists the published URLs. A new Pages site can take a minute or two to appear.

To redeploy by hand: **Actions → Deploy sites to GitHub Pages → Run workflow** (enter a folder name, or leave it empty for all sites).

Custom domain: put a `CNAME` file (for example `bcintlogistics.com`) in `sites/<name>/` and set the DNS records.

## One-time setup

The workflow needs a token that can create repositories, because the default `GITHUB_TOKEN` only works inside this repository.

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Resource owner: your account. Repository access: **All repositories**.
3. Repository permissions, **Read and write**: **Administration** (create repositories), **Contents** (push), **Pages** (turn on Pages). Metadata stays read-only.
4. In this repository: **Settings → Secrets and variables → Actions → New repository secret**, name `DEPLOY_TOKEN`, paste the token.

When the token expires, generate a new one and update the secret.

## Notes

- A deploy replaces everything in the target repository with the folder contents. Edit sites here, not in the target repositories.
- Deleting a folder here does not delete the published repository.
