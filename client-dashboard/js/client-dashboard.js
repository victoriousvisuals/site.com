(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const login = $("loginLanding"), dashboard = $("clientDashboard"), projectView = $("projectView");
  const grid = $("dashboardProjectGrid");
  let currentClient = null, allProjects = [], currentFilter = "all", reviewExpiryTimer = null, unopenedProjectCount = 0;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const api = async (path, options = {}) => {
    const response = await fetch(`/api${path}`, { credentials: "same-origin", cache: "no-store", ...options,
      headers: { ...(options.body ? {"Content-Type":"application/json"} : {}), ...(options.headers || {}) }
    });
    let data = {};
    const type = response.headers.get("content-type") || "";
    if (type.includes("application/json")) data = await response.json();
    if (!response.ok) throw Object.assign(new Error(data.message || "The request could not be completed."), { status: response.status, data });
    return data;
  };
  function showLogin(message = "") {
    login.hidden = false; dashboard.hidden = true; projectView.hidden = true;
    $("loginError").textContent = message; $("loginError").hidden = !message;
    if (message) $("loginHint").hidden = true;
  }
  function showDashboard() {
    login.hidden = true; dashboard.hidden = false; projectView.hidden = true;
    window.scrollTo({top: 0, behavior: "smooth"});
  }
  function switchDashboardTab(tab) {
    const conversations = tab === "conversations";
    const projectsPanel = $("projectsTabPanel");
    const conversationsPanel = $("conversationsTabPanel");
    const projectsButton = $("projectsTabButton");
    const conversationsButton = $("conversationsTabButton");
    if (!projectsPanel || !conversationsPanel || !projectsButton || !conversationsButton) return;
    projectsPanel.hidden = conversations;
    conversationsPanel.hidden = !conversations;
    projectsPanel.classList.toggle("is-active", !conversations);
    conversationsPanel.classList.toggle("is-active", conversations);
    projectsButton.classList.toggle("is-active", !conversations);
    conversationsButton.classList.toggle("is-active", conversations);
    projectsButton.setAttribute("aria-selected", String(!conversations));
    conversationsButton.setAttribute("aria-selected", String(conversations));
    if (conversations) loadClientMessages();
  }
  function setClientIdentity(client) {
    const name = String(client?.name || "").trim();
    $("dashboardClientName").textContent = name || "there";
    const businessName = String(client?.businessName || "").trim();
    const businessElement = $("dashboardBusinessName");
    businessElement.textContent = businessName ? `Business: ${businessName}` : "";
    businessElement.hidden = !businessName;
  }
  function statusKey(project) {
    const s = String(project.status || "review").toLowerCase();
    if (["completed", "approved", "delivered"].includes(s)) return "completed";
    if (["redesigned", "redesign"].includes(s)) return "redesigned";
    return "review";
  }
  function statusLabel(project) {
    const key = statusKey(project);
    if (key === "completed") return "Completed";
    if (key === "redesigned") return "Redesigned";
    return project.statusLabel || "In review";
  }
  function projectIcon(project) {
    const category = String(project.category || "").toLowerCase();
    if (category.includes("website") || category.includes("web")) return "bi-window-stack";
    if (category.includes("logo") || category.includes("brand")) return "bi-vector-pen";
    if (category.includes("video") || category.includes("motion")) return "bi-play-btn";
    if (category.includes("print") || category.includes("flyer") || category.includes("graphic")) return "bi-image";
    return "bi-palette2";
  }
  function card(project) {
    const status = statusKey(project);
    const image = project.dashboardThumb || project.previewImage;
    const thumb = image
      ? `<div class="project-thumb has-image"><img src="${esc(image)}" alt="" loading="lazy"></div>`
      : `<div class="project-thumb project-thumb-placeholder"><i class="bi ${projectIcon(project)}"></i><span>Preview artwork</span></div>`;
    const download = status === "review"
      ? `<span class="project-card-download is-pending"><i class="bi bi-chat-left-text"></i> Comment on project</span>`
      : project.packageAvailable
        ? `<span class="project-card-download"><i class="bi bi-download"></i> Package ready</span>`
        : `<span class="project-card-download is-pending"><i class="bi bi-hourglass-split"></i> Package pending</span>`;
    return `<button type="button" class="project-card" data-project-id="${esc(project.id)}" data-status="${status}" aria-label="Open ${esc(project.title)}">${thumb}<span class="project-card-body"><span class="project-card-top"><span class="project-card-category">${esc(project.category || "Creative project")}</span><span class="project-status status-${status}">${esc(statusLabel(project))}</span></span><strong class="project-card-title">${esc(project.title)}</strong><span class="project-card-code">${esc(project.code || project.id)}</span><span class="project-card-bottom">${download}<i class="bi bi-arrow-up-right-circle"></i></span></span></button>`;
  }
  function renderProjects() {
    const visible = allProjects.filter(p => currentFilter === "all" || statusKey(p) === currentFilter);
    $("countAll").textContent = allProjects.length;
    $("countReview").textContent = allProjects.filter(p => statusKey(p) === "review").length;
    $("countCompleted").textContent = allProjects.filter(p => statusKey(p) === "completed").length;
    $("countRedesigned").textContent = allProjects.filter(p => statusKey(p) === "redesigned").length;
    $("dashboardProjectCount").textContent = `${allProjects.length} ${allProjects.length === 1 ? "project" : "projects"}`;
    const projectBadge = $("projectsTabCount");
    if (projectBadge) { projectBadge.textContent = unopenedProjectCount > 99 ? "99+" : String(unopenedProjectCount); projectBadge.hidden = unopenedProjectCount === 0; }
    grid.innerHTML = visible.length ? visible.map(card).join("") : `<div class="dashboard-empty"><span class="empty-icon"><i class="bi bi-folder2-open"></i></span><h3>No projects in this category yet</h3><p>When a project is added to this category, it will appear here.</p></div>`;
    grid.querySelectorAll("[data-project-id]").forEach(button => button.addEventListener("click", () => openProjectById(button.dataset.projectId)));
  }
  async function refreshUnopenedProjectCount() {
    try { const result = await api("/projects/unopened-count"); unopenedProjectCount = Math.max(0, Number(result.unopened_count) || 0); renderProjects(); } catch (_) {}
  }
  async function loadDashboard() {
    const result = await api("/projects");
    allProjects = Array.isArray(result.projects) ? result.projects : [];
    renderProjects();
    await refreshUnopenedProjectCount();
    scheduleReviewExpiry();
  }
  function messageDate(value) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? String(value || '') : d.toLocaleString(undefined, {dateStyle:'medium',timeStyle:'short'});
  }
  function renderConversation(target, messages, emptyText) {
    target.innerHTML = messages.length ? messages.map(m => {
      const mine = m.sender_role === 'client';
      const role = mine ? 'You' : 'Victorious Visuals';
      const css = mine ? 'is-client' : 'is-team';
      return '<article class="conversation-message ' + css + '"><div class="conversation-message-meta"><strong>' + role + '</strong><time>' + esc(messageDate(m.created_at)) + '</time></div><p>' + esc(m.message) + '</p></article>';
    }).join('') : '<p class="conversation-empty">' + esc(emptyText) + '</p>';
    target.scrollTop = target.scrollHeight;
  }
  async function refreshClientUnreadCount() {
    const badge = $("conversationsTabCount");
    if (!badge || !currentClient) return;
    try {
      const result = await api("/messages/unread-counts");
      const count = Math.max(0, Number(result.unread_count) || 0);
      badge.textContent = count > 99 ? "99+" : String(count);
      badge.hidden = count === 0;
    } catch (_) {}
  }
  async function loadClientMessages() {
    const list = $('clientMessagesList');
    if (!list || !currentClient) return;
    try {
      const result = await api('/messages');
      renderConversation(list, result.messages || [], 'No messages yet. Send a message and our team will get back to you here.');
      await refreshClientUnreadCount();
    } catch (error) { list.innerHTML = '<p class="conversation-empty" role="alert">' + esc(error.message) + '</p>'; }
  }
  async function sendClientMessage(event) {
    event.preventDefault();
    const input = $('clientMessageInput'), button = $('clientMessageSend'), message = input.value.trim();
    if (!message) return;
    button.disabled = true; button.textContent = 'Sending…';
    try {
      await api('/messages', {method:'POST',body:JSON.stringify({message})});
      input.value = '';
      await loadClientMessages();
    } catch (error) { window.alert(error.message); }
    finally { button.disabled = false; button.innerHTML = '<i class="bi bi-send"></i> Send message'; }
  }
  async function loadProjectComments(projectId) {
    const list = $('projectCommentsList');
    if (!list || !projectId) return;
    list.innerHTML = '<p class="conversation-empty">Loading project comments…</p>';
    try {
      const result = await api('/projects/' + encodeURIComponent(projectId) + '/comments');
      renderConversation(list, result.messages || [], 'No comments yet. Add the first comment about this project.');
      await refreshClientUnreadCount();
    } catch (error) { list.innerHTML = '<p class="conversation-empty" role="alert">' + esc(error.message) + '</p>'; }
  }
  async function sendProjectComment(event) {
    event.preventDefault();
    const input = $('projectCommentInput'), button = $('projectCommentSend'), project = window.VV_ACTIVE_PROJECT, message = input.value.trim();
    if (!project || !message) return;
    button.disabled = true; button.textContent = 'Sending…';
    try {
      await api('/projects/' + encodeURIComponent(project.id) + '/comments', {method:'POST',body:JSON.stringify({message})});
      input.value = '';
      await loadProjectComments(project.id);
    } catch (error) { window.alert(error.message); }
    finally { button.disabled = false; button.innerHTML = '<i class="bi bi-send"></i> Send comment'; }
  }
  function scheduleReviewExpiry() {
    if (reviewExpiryTimer) clearTimeout(reviewExpiryTimer);
    const now = Date.now();
    const expiryTimes = allProjects.filter(p => statusKey(p) === 'review' && p.createdAt)
      .map(p => new Date(p.createdAt).getTime() + 21 * 86400000)
      .filter(t => Number.isFinite(t) && t > now);
    if (!expiryTimes.length) return;
    const nextExpiry = Math.min(...expiryTimes);
    reviewExpiryTimer = setTimeout(() => loadDashboard().catch(() => {}), Math.min(2147000000, Math.max(1000, nextExpiry - now + 1000)));
  }

  async function openProjectById(id) {
    try {
      const result = await api(`/projects/${encodeURIComponent(id)}`);
      try { await api(`/projects/${encodeURIComponent(result.project.id)}/viewed`, {method:"POST", body:"{}"}); await refreshUnopenedProjectCount(); } catch (_) {}
      const url = new URL(location.href); url.search = ""; url.searchParams.set("id", result.project.id); history.pushState({}, "", url);
      window.VV_PORTAL.openProject(result.project);
    } catch (error) {
      showDashboard();
      grid.insertAdjacentHTML("afterbegin", `<div class="dashboard-alert" role="alert">${esc(error.message || "This project could not be opened.")}</div>`);
    }
  }
  async function signIn(event) {
    event.preventDefault();
    const username = $("clientIdentifier").value.trim().toLowerCase(), password = $("clientPassword").value;
    if (!username || !password) { showLogin("Please enter your username and passkey."); return; }
    const submit = $("clientLoginForm").querySelector("button[type=submit]");
    submit.disabled = true; submit.innerHTML = '<span>Signing in…</span><span class="spinner-border spinner-border-sm"></span>';
    try {
      const result = await api("/login", { method: "POST", body: JSON.stringify({ username, password }) });
      currentClient = result.client;
      setClientIdentity(currentClient);
      await loadDashboard();
      await loadClientMessages();
      showDashboard();
      const requestedId = new URLSearchParams(location.search).get("id") || new URLSearchParams(location.search).get("ref") || new URLSearchParams(location.search).get("project");
      if (requestedId) await openProjectById(requestedId);
    } catch (error) {
      showLogin(error.status === 429 ? "Too many sign-in attempts. Please wait a little and try again." : "We couldn't sign you in with those details. Check your credentials or contact Victorious Visuals for help.");
    } finally {
      submit.disabled = false; submit.innerHTML = '<span>Sign in to Dashboard</span><i class="bi bi-arrow-right"></i>';
    }
  }
  async function signOut() {
    try { await api("/logout", { method: "POST", body: "{}" }); } catch (_) {}
    currentClient = null; allProjects = [];
    const clean = new URL(location.href); clean.search = ""; history.replaceState({}, "", clean);
    $("clientPassword").value = ""; showLogin("You have been signed out.");
  }
  // Navbar appearance comes exclusively from ../css/victorious-visuals.css.
  // Bootstrap's standard .show class controls the mobile collapse and Help dropdown.
  const navToggle = $("clientNavToggle");
  const navCollapse = $("navbarNav");
  const helpToggle = $("helpDropdown");
  const helpMenu = $("helpDropdownMenu");
  if (navToggle && navCollapse) {
    const closeHelp = () => {
      if (!helpToggle || !helpMenu) return;
      helpMenu.classList.remove("show");
      helpToggle.setAttribute("aria-expanded", "false");
    };
    const closeNav = () => {
      closeHelp();
      navCollapse.classList.remove("show");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open navigation menu");
    };
    navToggle.addEventListener("click", () => {
      const isOpen = navCollapse.classList.toggle("show");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
      if (!isOpen) closeHelp();
    });
    navCollapse.querySelectorAll(".navbar-nav > .nav-item:not(.vv-help-dropdown) > a").forEach(link => {
      link.addEventListener("click", closeNav);
    });
    if (helpToggle && helpMenu) {
      helpToggle.addEventListener("click", event => {
        if (window.innerWidth >= 992) return;
        event.preventDefault();
        event.stopPropagation();
        const isOpen = helpMenu.classList.toggle("show");
        helpToggle.setAttribute("aria-expanded", String(isOpen));
      });
      helpMenu.querySelectorAll("a").forEach(link => link.addEventListener("click", closeNav));
    }
    window.addEventListener("resize", () => {
      if (window.innerWidth >= 992) closeNav();
    });
  }
  $("clientLoginForm").addEventListener("submit", signIn);
  $("clientMessageForm").addEventListener("submit", sendClientMessage);
  $("projectCommentForm").addEventListener("submit", sendProjectComment);
  $("logoutButton").addEventListener("click", signOut);
  $("togglePassword").addEventListener("click", () => {
    const input = $("clientPassword"), visible = input.type === "password";
    input.type = visible ? "text" : "password";
    $("togglePassword").innerHTML = `<i class="bi ${visible ? "bi-eye-slash" : "bi-eye"}"></i>`;
    $("togglePassword").setAttribute("aria-label", visible ? "Hide passkey" : "Show passkey");
  });
  document.querySelectorAll(".project-filter").forEach(button => button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    document.querySelectorAll(".project-filter").forEach(b => b.classList.toggle("is-active", b === button));
    renderProjects();
  }));
  document.querySelectorAll("[data-dashboard-tab]").forEach(button => button.addEventListener("click", () => {
    switchDashboardTab(button.dataset.dashboardTab);
  }));
  window.VV_PORTAL = {
    api,
    showDashboard,
    openProject(project) { login.hidden = true; dashboard.hidden = true; window.VV_ACTIVE_PROJECT = project; document.dispatchEvent(new CustomEvent("vv:open-project", { detail: project })); },
    refresh: loadDashboard,
    loadProjectComments,
    openMessages() {
      showDashboard();
      switchDashboardTab("conversations");
      $("clientMessageInput")?.focus({preventScroll:true});
    }
  };
  async function init() {
    try {
      const session = await api("/session");
      if (!session.authenticated) { showLogin(); return; }
      currentClient = session.client; setClientIdentity(currentClient);
      await loadDashboard(); showDashboard(); await refreshClientUnreadCount();
      setInterval(() => {
        refreshClientUnreadCount();
        if (!$("conversationsTabPanel")?.hidden) loadClientMessages();
      }, 20000);
      const requestedId = new URLSearchParams(location.search).get("id") || new URLSearchParams(location.search).get("ref") || new URLSearchParams(location.search).get("project");
      if (requestedId) await openProjectById(requestedId);
    } catch (_) {
      const isLocalPreview = location.protocol === "file:" || ["localhost", "127.0.0.1", "::1"].includes(location.hostname);
      showLogin(isLocalPreview
        ? "The client portal is unavailable in this local preview."
        : "The client portal is temporarily unavailable. Please try again shortly.");
    }
  }
  init();
})();
