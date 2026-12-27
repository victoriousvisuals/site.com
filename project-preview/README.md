# Victorious Visuals — Client Project Portal

The Project Preview area now has three stages:

1. **Client sign-in:** clients enter their Client ID and Access Code.
2. **Client dashboard:** the authenticated client sees only the projects assigned to their account, grouped into In review, Completed and Redesigned. Cards use project thumbnails when configured, or a soft teal icon tile when no thumbnail is available.
3. **Individual project review:** selecting a card opens its preview, project information, magnification/fullscreen tools, Live Preview (for website projects), feedback link and package download action.

The dashboard grid is responsive and shared by all clients. There is no public project selector or public list of client projects. A direct project URL such as `/project-preview/?id=VV-2026-001` is still supported: the client signs in first, then the requested project opens automatically if it belongs to that account. `?ref=` and `?project=` are also supported.

## Add clients and projects

Client accounts and project assignments are stored in Cloudflare D1, not in this public JavaScript file. This is intentional: placing credentials or private client records in `project-data.js` would expose them to every visitor. The file `js/project-data.js` contains only safe display settings.

See `../cloudflare-worker/README.md` for the complete Cloudflare setup, client account creation, project SQL template and ZIP delivery instructions. The `client-dashboard/` folder contains dashboard documentation and the private-package storage convention.

## Project fields

A D1 project record contains an internal ID, client ID, project code/reference, title, category, description, lifecycle status, preview type/image, optional live preview URL, deliverables, review note and optional package key/name. The `client_id` determines which authenticated dashboard can see the record.

Status mapping:

- `review`, `revision`, `in-progress` → **In review**
- `completed`, `approved`, `delivered` → **Completed**
- `redesigned`, `redesign` → **Redesigned**

If no `dashboard_thumb` or `preview_image` is set, the dashboard automatically displays a low-opacity teal icon tile.

## Download packages

Project ZIPs are stored in the private Cloudflare R2 bucket `victorious-visuals-client-packages`, using client-specific object keys such as `kiriza-foundation/kiriza-website-final.zip`. The browser can download a package only after the Worker verifies the signed-in client owns the selected project and the client re-enters their Access Code. When no package is configured or the R2 file is missing, the client sees `package-unavailable.html` with the message **“Oops this package is not available.”**

Do not commit delivery ZIPs into the GitHub Pages repository. See `../client-dashboard/packages/README.md`.

## Preserved preview features

- Existing Victorious Visuals navigation and footer.
- Existing `#009eaa` accent colour.
- Responsive project artwork display, zoom, magnifier and fullscreen lightbox.
- Live Preview button for website projects.
- Project details, deliverables, status and WhatsApp feedback.
- Back to Dashboard navigation.

## Important privacy limitation

Cloudflare D1 protects account and project metadata, and private R2 protects ZIP downloads. The existing Kiriza preview image and live website are still stored in the public GitHub Pages folder to preserve the current preview. Their static URLs are therefore still public if someone already knows them. For complete confidentiality, move those preview assets and the live website build into private R2 and serve them through authenticated Worker routes before placing sensitive material in the portal.


## Client authentication and package downloads

The Access Code is never stored in frontend files or returned to the browser. It is stored in D1 only as a PBKDF2-SHA-256 hash plus a unique salt. Package downloads require the client to re-enter the same Access Code; the Worker verifies it against the D1 hash before streaming from the private R2 bucket. The Worker uses the R2 binding `PROJECT_PACKAGES`.
