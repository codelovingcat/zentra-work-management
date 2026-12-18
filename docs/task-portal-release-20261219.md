# TTC Task Portal — independent production release

This PR is a portal-only release gate. It does not authorize a Zentra or NotifyFlow deployment.

- Source: codelovingcat/zentra-work-management; merge this PR into main and record the exact resulting SHA, not a historical deployment.
- Vercel project: turkishtechcommunity-task-management (`prj_Ny0BC7hPuHjqeuFXqvtvlysuzyZn`). Team: uremsancaktutan-6784s-projects.
- Target domain: https://turkishtechcommunity-task-management.vercel.app ; keep https://ttc-task-portal.vercel.app for existing links.
- Current known production commit before this release: `1fc55cf99a214d249a76652063cdc178d7a69327` (#365).
- Verify project settings in Vercel before release: Root Directory `apps/member-portal`, install command `cd ../.. && npm ci`, build command `cd ../.. && npm run build:portal`, output directory `dist`. The last successful build log confirmed the portal build, not the root admin build. Keep automatic Git build skipping enabled.
- Required checks: from repository root run npm ci, npm run typecheck:portal, npm run test:portal, npm run build:portal. Verify exact reviewed SHA and required live schema/RPCs described in docs/december-19-critical-release.md; do not publish if checks fail or schema is missing.
- After PR merge and checks: in the above Vercel project's Deployments > Create Deployment, select exact merged source commit/branch and production target; if the UI cannot bypass ignored build, use a scoped manual Vercel deployment, not Redeploy of the old commit. Confirm project ID, source SHA, portal build and output before assigning production aliases.
- Acceptance: member password login, direct task mail read (no status change), member tabs/PNG/theme/score, active ticket cancellation, inactive ticket deletion, unrelated member data denied. Public guest email remains disabled until separate worker and schema release gates pass.
- Never deploy repository root as the task portal. Never point this release to DevCodexa management or Render. No secret, deployment, or project setting changes are made by this PR. Merge alone does not publish because automated builds are intentionally skipped.
