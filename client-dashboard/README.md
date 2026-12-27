# Victorious Visuals Client Dashboard

The portal is reusable across clients. Each client signs in with an account stored in Cloudflare D1. The Worker returns only the projects assigned to the authenticated client, so one client cannot browse another client's dashboard.

## Project lifecycle

Use these D1 `status` values:

- `review`, `revision`, `in-progress` — displayed in **In review**.
- `completed`, `approved`, `delivered` — displayed in **Completed**.
- `redesigned`, `redesign` — displayed in **Redesigned**.

Each project is rendered as a responsive card. If `dashboard_thumb` and `preview_image` are empty, the card automatically uses a low-opacity teal icon tile based on its category.

## Where project information lives

`project-preview/js/project-data.js` now contains only public, non-secret portal settings. Client credentials and project records must not be stored in a public JavaScript file. Add clients and projects to Cloudflare D1 using the SQL and helper instructions in `../cloudflare-worker/README.md`. The dashboard layout itself is shared; the same UI serves every client based on the signed-in account.

## Delivery ZIP files

Store ZIP files in the private R2 bucket, not in this public folder. See `packages/README.md`. If a project has no `package_key`, the download action opens the designed “Oops this package is not available.” page.
