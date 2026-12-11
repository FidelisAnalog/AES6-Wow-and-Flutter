# Working in this repo: the environments, how they work, and why

Read this before touching a branch other than `main`, a workflow, or any `wf_core*.py` file.

## Why there are test environments

The analysis engine is Python (`wf_core`). It is the part that changes most, and it can only be judged by running real recordings through it and looking at the results. Nothing tests it automatically. So the engine gets tried in a real, hosted copy of the app before anything goes to the public site.

There are **two** test environments so that two versions of the engine can be compared **side by side**, each in its own browser tab.

## The engine files are experiments

The `wf_core_*.py` files at the repo root (`wf_core_hilbert11.py`, `wf_core_FFT1.py`, `wf_core_FFT3.py`, ...) are experiments in method. **None of them belongs to an environment.** What sits on a test environment changes freely: FFT1 against FFT2 one day, hilbert against FFT another. It has no fixed relation to what the public site runs.

Do not hard-code "this environment runs that experiment" anywhere, in a workflow or in code.

An environment runs whatever its branch's root **`wf_core.py`** is. That file is a copy of one experiment. `spa/public/python/wf_core.py` is a second copy, used by `npm run dev` and kept in step with the root one.

## The environments

| Branch | A push to it runs | Result |
|---|---|---|
| `main` | nothing | Where work lands. Nothing is published from it. |
| `test` | `.github/workflows/pages-channels.yml` | `https://code.myhi.fi/AES6-Wow-and-Flutter/test/` |
| `preview` | `.github/workflows/pages-channels.yml` | `https://code.myhi.fi/AES6-Wow-and-Flutter/preview/` |
| `production` | `.github/workflows/publish.yml` | A pull request in `FidelisAnalog/Documentation`. Once that is merged: `https://myhi.fi/tools/wow-flutter` |

`test` and `preview` are equals: two slots, no order between them. Each of the three branches is `main` plus the commit that sets its `wf_core.py`.

Nothing should ever publish from `main`: its own `wf_core.py` is just whichever experiment was last left there.

## Putting an experiment on a test slot

1. Get the owner's go: which experiment, which slot.
2. Switch to the slot's branch (`test` or `preview`) and merge `main` into it, so it has the current app and the current experiment files.
3. Copy the experiment over both engine files and commit, naming the experiment in the message:
   ```
   cp wf_core_FFT2.py wf_core.py
   cp wf_core_FFT2.py spa/public/python/wf_core.py
   git commit -am "Test: merge main + FFT2"
   ```
4. Push the branch. The workflow takes two to four minutes.
5. Open the slot's address and hard-reload; pages are cached for up to ten minutes.

**Editing an experiment file on `main` does not change what a slot runs.** The slot keeps its old copy until steps 2 to 4 are done again.

To compare two experiments, put one on `test` and the other on `preview` and open both addresses.

## How the test slots are built

`pages-channels.yml` builds both branches into one GitHub Pages site for this repo, on a push to either. A Pages deploy replaces the whole site, which is why both are rebuilt every time. For each slot it builds the standalone app from that branch and ships that branch's root `wf_core.py`. The site's root address redirects to this repository.

It relies on two repository settings: Pages source set to "GitHub Actions", and the `github-pages` environment allowing the `main`, `test` and `preview` branches to deploy.

## How production differs

A push to `production` does not put anything live. `publish.yml` builds the app and opens (or updates) one pull request in the site's repository, containing the app's script and `production`'s root `wf_core.py`. The owner merging that pull request is what makes it live.

Production ships the **embed** build (`npm run build:embed`; see `spa/EMBED.md`). The test slots ship the **standalone** build. The engine is the same in both, so the slots are the right place to judge an engine change. The page around the app is not the same, so a layout problem in the embed will not show on a test slot.

`publish.yml` needs the repository variable `PUBLISH_APP_CLIENT_ID` and the secret `PUBLISH_APP_PRIVATE_KEY`.

## Rules

- **Never push to `production`, `test` or `preview`, and never merge into them, without the owner's explicit go for that push.** A push to `production` opens a pull request on the public site's repo; a push to a test slot replaces what is on both slots' site.
- Only the owner and AI agents acting for him push to this repo.
- Never run a shallow fetch (`git fetch --depth`) in this checkout or a worktree of it. It truncates the local history and makes merges between these branches fail.
