# Private client delivery packages

Do **not** put client ZIP files in this GitHub Pages folder. GitHub Pages is public, so any ZIP committed here can be downloaded by anyone who knows its URL.

The actual delivery archives are stored in the private Cloudflare R2 bucket `victorious-visuals-client-packages`. The Worker R2 binding is named `PROJECT_PACKAGES`.

Use a client-specific object key, for example:

`kiriza-foundation/kiriza-website-final.zip`

After uploading the ZIP to R2, update the matching D1 `projects` row with the exact `package_key` and `package_name`. The authenticated Worker verifies the signed-in client's project ownership and asks the client to re-enter their Access Code before streaming the file.

If a project has no package key or the R2 object is missing, the portal displays the dedicated unavailable-package page.
