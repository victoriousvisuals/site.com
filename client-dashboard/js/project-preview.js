(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const stage = $("previewStage");
  let activeProject = null, zoom = 1, activeGalleryIndex = 0, showGalleryImageFn = null;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const statusClass = status => ["approved", "completed", "redesigned"].includes(String(status).toLowerCase()) ? "is-approved" : "is-review";
  function setZoom(value) {
    zoom = Math.max(1, Math.min(3, value)); $("zoomValue").textContent = `${Math.round(zoom * 100)}%`;
    const img = stage.querySelector(".preview-art, .live-thumb"); if (img) img.style.transform = `scale(${zoom})`;
  }
  function makeMagnifier(img) {
    if (activeProject.previewType !== "static") return;
    stage.classList.add("is-static"); const lens = document.createElement("div"); lens.className = "magnifier"; stage.appendChild(lens);
    stage.onpointermove = event => {
      const rect = img.getBoundingClientRect(), x = event.clientX - rect.left, y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) { lens.style.display = "none"; return; }
      lens.style.display = "block"; const scale = 2.25;
      lens.style.left = `${event.clientX - stage.getBoundingClientRect().left - 84}px`; lens.style.top = `${event.clientY - stage.getBoundingClientRect().top - 84}px`;
      lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`; lens.style.backgroundSize = `${rect.width * scale}px ${rect.height * scale}px`; lens.style.backgroundPosition = `${-(x * scale - 84)}px ${-(y * scale - 84)}px`;
    };
    stage.onpointerleave = () => { lens.style.display = "none"; };
  }
  function openLightbox(src, alt) {
    $("lightboxImage").src = src; $("lightboxImage").alt = alt || "Project preview"; $("lightbox").classList.add("is-open"); $("lightbox").setAttribute("aria-hidden", "false"); document.body.classList.add("lightbox-open"); $("lightboxClose").focus();
  }
  function closeLightbox() { $("lightbox").classList.remove("is-open"); $("lightbox").setAttribute("aria-hidden", "true"); document.body.classList.remove("lightbox-open"); }
  function renderProject(project) {
    activeProject = project; $("projectView").hidden = false; $("loginLanding").hidden = true; $("clientDashboard").hidden = true;
    zoom = 1; stage.className = "preview-stage"; stage.innerHTML = ""; $("zoomValue").textContent = "100%";
    $("projectTitle").textContent = project.title || "Project"; $("projectDescription").textContent = project.description || ""; $("clientName").textContent = project.clientName || project.client || "—";
    $("projectCode").textContent = project.code || project.id; $("projectCategory").textContent = project.category || "—"; $("projectUpdated").textContent = project.updated || "—";
    $("statusPill").textContent = project.statusLabel || "In progress"; $("statusPill").className = `status-pill ${statusClass(project.status)}`;
    $("deliverables").innerHTML = (project.deliverables || []).map(item => `<li>${esc(item)}</li>`).join(""); $("reviewNote").textContent = project.reviewNote || "Please share any feedback with our team before final packaging.";
    const liveBtn = $("livePreviewBtn");
    if (project.livePreviewUrl) { liveBtn.href = project.livePreviewUrl; liveBtn.hidden = false; $("previewHint").innerHTML = '<i class="bi bi-window"></i> Website thumbnail · Open the working project using Live Preview'; }
    else { liveBtn.hidden = true; $("previewHint").innerHTML = '<i class="bi bi-zoom-in"></i> Hover over the artwork to magnify · Click or tap to inspect'; }
    const gallery = Array.isArray(project.previewImages) && project.previewImages.length ? project.previewImages : (project.previewImage ? [project.previewImage] : []);
    activeGalleryIndex = 0;
    const thumbs = $("previewThumbnails"); thumbs.innerHTML = ""; thumbs.hidden = gallery.length < 2;
    function showGalleryImage(index) {
      activeGalleryIndex = Math.max(0, Math.min(gallery.length - 1, index));
      stage.className = "preview-stage"; stage.onpointermove = null; stage.onpointerleave = null; stage.innerHTML = "";
      const image = document.createElement("img"); image.className = project.previewType === "live" ? "live-thumb" : "preview-art";
      image.src = gallery[activeGalleryIndex]; image.alt = `${project.title || "Project"} preview ${activeGalleryIndex + 1}`; image.loading = "eager"; image.decoding = "async";
      image.addEventListener("load", () => { if (project.previewType === "static") makeMagnifier(image); });
      image.addEventListener("error", () => { stage.innerHTML = '<div class="preview-loading">Preview image could not be loaded. Please contact Victorious Visuals.</div>'; });
      image.addEventListener("click", () => openLightbox(image.src, image.alt)); stage.appendChild(image); setZoom(zoom);
      [...thumbs.querySelectorAll("[data-gallery-index]")].forEach(button => button.classList.toggle("is-active", Number(button.dataset.galleryIndex) === activeGalleryIndex));
    }
    showGalleryImageFn = showGalleryImage;
    if (gallery.length) {
      thumbs.innerHTML = gallery.map((src,index) => `<button type="button" class="preview-gallery-thumb ${index===0?"is-active":""}" data-gallery-index="${index}" aria-label="Show preview image ${index+1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join("");
      showGalleryImage(0);
    } else { stage.innerHTML = '<div class="preview-loading">No preview image has been added for this project yet.</div>'; }
    const feedbackText = `Hello Victorious Visuals, I would like to share feedback on project ${project.code || project.id} — ${project.title}.`;
    $("feedbackBtn").href = `https://wa.me/${window.VV_PORTAL_CONFIG.feedbackPhone}?text=${encodeURIComponent(feedbackText)}`;
    const isReview = String(project.status || "").toLowerCase() === "review";
    const download = $("downloadPackageBtn"); download.hidden = isReview; download.disabled = false; download.innerHTML = '<i class="bi bi-download"></i> Download project package';
    $("feedbackBtn").hidden = isReview;
    const commentsSection = $("projectCommentsSection");
    commentsSection.hidden = !isReview;
    if (isReview) window.VV_PORTAL.loadProjectComments(project.id);
    document.title = `${project.title} | Project Preview — Victorious Visuals`;
    setZoom(1); window.scrollTo({top: 0, behavior: "smooth"});
  }
  function openDownloadConfirmation() {
    if (!activeProject) return;
    const dialog = $("downloadAccessDialog");
    $("downloadAccessCode").value = "";
    $("downloadConfirmError").hidden = true;
    $("downloadConfirmError").textContent = "";
    dialog.hidden = false;
    document.body.classList.add("download-dialog-open");
    setTimeout(() => $("downloadAccessCode").focus(), 30);
  }
  function closeDownloadConfirmation() {
    $("downloadAccessDialog").hidden = true;
    document.body.classList.remove("download-dialog-open");
    $("downloadAccessCode").value = "";
  }
  async function downloadPackage(event) {
    event.preventDefault();
    if (!activeProject) return;
    const code = $("downloadAccessCode").value;
    const errorBox = $("downloadConfirmError");
    const submit = $("confirmDownloadButton");
    if (!code) { errorBox.textContent = "Please enter your passkey."; errorBox.hidden = false; return; }
    submit.disabled = true; submit.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Verifying…';
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/download`, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: code })
      });
      if (response.status === 404) { closeDownloadConfirmation(); location.href = `package-unavailable.html?project=${encodeURIComponent(activeProject.title || "")}`; return; }
      if (response.status === 401) throw new Error("The passkey is incorrect. Please check it and try again.");
      if (response.status === 429) throw new Error("Too many verification attempts. Please wait before trying again.");
      if (!response.ok) throw new Error("We couldn't prepare the download. Please try again.");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = objectUrl; a.download = activeProject.packageName || `${(activeProject.code || activeProject.id).replace(/[^a-z0-9_-]/gi, "-")}-project.zip`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
      closeDownloadConfirmation();
    } catch (error) {
      errorBox.textContent = error.message || "Download failed. Please try again."; errorBox.hidden = false;
    } finally {
      submit.disabled = false; submit.innerHTML = '<span>Verify &amp; Download</span><i class="bi bi-download"></i>';
    }
  }
  $("previewThumbnails").addEventListener("click", event => { const button=event.target.closest("[data-gallery-index]"); if(button&&activeProject&&showGalleryImageFn){showGalleryImageFn(Number(button.dataset.galleryIndex));} });
  document.addEventListener("vv:open-project", event => renderProject(event.detail));
  $("backToLookup").addEventListener("click", () => {
    const clean = new URL(location.href); clean.search = ""; history.replaceState({}, "", clean); activeProject = null; closeLightbox(); $("projectView").hidden = true; window.VV_PORTAL.showDashboard();
  });
  $("zoomIn").addEventListener("click", () => setZoom(zoom + .25)); $("zoomOut").addEventListener("click", () => setZoom(zoom - .25));
  $("fullscreenBtn").addEventListener("click", () => { const img = stage.querySelector("img"); if (img) openLightbox(img.src, img.alt); });
  $("lightboxClose").addEventListener("click", closeLightbox); $("lightbox").addEventListener("click", e => { if (e.target === $("lightbox")) closeLightbox(); });
  $("lightboxZoom").addEventListener("click", () => { const img = $("lightboxImage"), enlarged = img.dataset.zoomed !== "true"; img.style.transform = enlarged ? "scale(1.6)" : "scale(1)"; img.dataset.zoomed = String(enlarged); $("lightboxZoom").textContent = enlarged ? "Reset zoom" : "Zoom in"; });
  $("downloadPackageBtn").addEventListener("click", openDownloadConfirmation);
  $("contactBtn").addEventListener("click", () => window.VV_PORTAL.openMessages());
  $("downloadConfirmForm").addEventListener("submit", downloadPackage);
  $("closeDownloadConfirm").addEventListener("click", closeDownloadConfirmation);
  $("downloadAccessDialog").addEventListener("click", event => { if (event.target === $("downloadAccessDialog")) closeDownloadConfirmation(); });
  $("toggleDownloadCode").addEventListener("click", () => {
    const input = $("downloadAccessCode"), visible = input.type === "password";
    input.type = visible ? "text" : "password";
    $("toggleDownloadCode").innerHTML = `<i class="bi ${visible ? "bi-eye-slash" : "bi-eye"}"></i>`;
    $("toggleDownloadCode").setAttribute("aria-label", visible ? "Hide passkey" : "Show passkey");
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeLightbox(); if (!$("downloadAccessDialog").hidden) closeDownloadConfirmation(); } });
  $("copyCode").addEventListener("click", async () => { if (!activeProject) return; try { await navigator.clipboard.writeText(activeProject.code || activeProject.id); $("copyCode").innerHTML = '<i class="bi bi-check2"></i> Copied'; } catch (_) { $("copyCode").textContent = activeProject.code || activeProject.id; } });
})();
