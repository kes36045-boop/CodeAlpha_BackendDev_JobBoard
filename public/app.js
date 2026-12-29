const app = document.querySelector("#app");
const authDialog = document.querySelector("#authDialog");
const authForm = document.querySelector("#authForm");
let authMode = "login";
let currentView = "jobs";

const session = {
  get user() { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } },
  get token() { return localStorage.getItem("token"); },
};

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (session.token) headers.Authorization = `Bearer ${session.token}`;
  if (!(options.body instanceof FormData) && options.body) headers["Content-Type"] = "application/json";
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}

function updateAccount() {
  const area = document.querySelector("#accountArea");
  if (session.user) {
    area.innerHTML = `<button class="ghost" id="logoutButton">Log out</button><strong>${escapeHtml(session.user.name)}</strong>`;
    document.querySelector("#logoutButton").onclick = () => { localStorage.clear(); location.reload(); };
  } else {
    area.innerHTML = `<button class="primary" id="loginButton">Log in</button>`;
    document.querySelector("#loginButton").onclick = openAuth;
  }
  document.querySelectorAll(".protected").forEach(el => el.style.display = "none");
  if (session.user) {
    document.querySelectorAll(`.${session.user.role}-only`).forEach(el => el.style.display = "block");
  }
  document.querySelectorAll(".nav-link").forEach(el => el.classList.toggle("active", el.dataset.view === currentView));
}

function openAuth(mode = "login") {
  setAuthMode(mode);
  authDialog.showModal();
}

function setAuthMode(mode) {
  authMode = mode;
  document.querySelectorAll("[data-auth-tab]").forEach(el => el.classList.toggle("active", el.dataset.authTab === mode));
  document.querySelector("#registerFields").hidden = mode !== "register";
  document.querySelector("#authError").textContent = "";
  authForm.querySelector('button[type="submit"]').textContent = mode === "login" ? "Log in" : "Create account";
}

document.querySelector(".dialog-close").onclick = () => authDialog.close();
document.querySelectorAll("[data-auth-tab]").forEach(el => el.onclick = () => setAuthMode(el.dataset.authTab));
document.querySelectorAll("[data-view]").forEach(el => el.onclick = event => {
  event.preventDefault();
  const view = el.dataset.view;
  if (["candidate", "employer", "admin"].includes(view) && !session.user) return openAuth();
  currentView = view;
  renderView(view);
});

authForm.onsubmit = async event => {
  event.preventEvent?.();
  event.preventDefault();
  const data = Object.fromEntries(new FormData(authForm));
  try {
    if (authMode === "register") {
      await api("/api/auth/register", { method:"POST", body:JSON.stringify(data) });
    }
    const login = await api("/api/auth/login", { method:"POST", body:JSON.stringify({ email:data.email, password:data.password }) });
    localStorage.setItem("token", login.token);
    localStorage.setItem("user", JSON.stringify(login.user));
    authDialog.close();
    location.reload();
  } catch (error) {
    document.querySelector("#authError").textContent = error.message;
  }
};

function jobCard(job) {
  const employer = job.Employer?.name || "Hiring company";
  return `<article class="job-card">
    <span class="company">${escapeHtml(employer)}</span>
    <h3>${escapeHtml(job.title)}</h3>
    <div class="meta">
      ${job.location ? `<span>📍 ${escapeHtml(job.location)}</span>` : ""}
      ${job.type ? `<span class="pill">${escapeHtml(job.type)}</span>` : ""}
      ${job.salaryMin ? `<span>From $${Number(job.salaryMin).toLocaleString()}</span>` : ""}
    </div>
    <p>${escapeHtml(job.description || "").slice(0, 180)}${job.description?.length > 180 ? "…" : ""}</p>
    <div class="job-actions">${session.user?.role === "candidate" ? `<button class="primary apply-button" data-job="${job.id}">Apply now</button>` : `<button class="ghost details-button" data-job="${job.id}">View job</button>`}</div>
  </article>`;
}

async function renderJobs() {
  app.innerHTML = `<section class="hero">
    <h1>Find work that fits you</h1>
    <p>Discover opportunities from teams looking for people like you.</p>
    <form class="search" id="jobSearch">
      <input name="q" placeholder="Job title, skill or keyword">
      <input name="location" placeholder="City or remote">
      <button>Search jobs</button>
    </form>
  </section>
  <section class="content"><div class="results-head"><h2>Latest opportunities</h2><span id="resultCount"></span></div><div class="jobs" id="jobResults"><div class="empty">Loading jobs…</div></div></section>`;
  await loadJobs();
  document.querySelector("#jobSearch").onsubmit = event => { event.preventDefault(); loadJobs(new FormData(event.currentTarget)); };
  attachJobButtons();
}

async function loadJobs(formData) {
  const params = formData ? new URLSearchParams(formData).toString() : "";
  try {
    const jobs = await api(`/api/jobs${params ? `?${params}` : ""}`);
    document.querySelector("#resultCount").textContent = `${jobs.length} jobs`;
    document.querySelector("#jobResults").innerHTML = jobs.length ? jobs.map(jobCard).join("") : '<div class="empty">No jobs match your search.</div>';
    attachJobButtons();
  } catch (error) {
    document.querySelector("#jobResults").innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`;
  }
}

function attachJobButtons() {
  document.querySelectorAll(".apply-button").forEach(button => button.onclick = () => applyForJob(button.dataset.job));
  document.querySelectorAll(".details-button").forEach(button => button.onclick = () => viewJob(button.dataset.job));
}

async function applyForJob(jobId) {
  if (!session.user) return openAuth();
  if (session.user.role !== "candidate") return alert("Log in with a candidate account to apply.");
  const coverLetter = prompt("Add a cover letter (optional):") || "";
  try {
    await api("/api/applications", { method:"POST", body:JSON.stringify({ jobId:Number(jobId), coverLetter }) });
    alert("Application submitted.");
  } catch (error) { alert(error.message); }
}

async function viewJob(jobId) {
  try {
    const job = await api(`/api/jobs/${jobId}`);
    alert(`${job.title}\n\n${job.description}`);
  } catch (error) { alert(error.message); }
}

async function renderCandidate() {
  app.innerHTML = `<section class="page"><div class="page-head"><div><h1>Candidate workspace</h1><p>Manage applications and your resume.</p></div></div><div class="grid">
    <section class="panel"><h2>Upload resume</h2><form id="resumeForm" class="stack"><input type="file" name="resume" accept=".pdf,.doc,.docx" required><button class="primary">Upload resume</button></form><div id="resumeList"></div></section>
    <section class="panel"><h2>Notifications</h2><div id="notifications"></div></section></div>
    <section class="panel"><h2>My applications</h2><div id="applications"></div></section></section>`;
  document.querySelector("#resumeForm").onsubmit = async event => {
    event.preventDefault();
    try {
      await api("/api/resumes", { method:"POST", body:new FormData(event.currentTarget) });
      alert("Resume uploaded.");
      loadResumes();
    } catch (error) { alert(error.message); }
  };
  await Promise.all([loadResumes(), loadApplications(), loadNotifications()]);
}

async function loadResumes() {
  try {
    const resumes = await api("/api/resumes");
    document.querySelector("#resumeList").innerHTML = resumes.length ? resumes.map(r => `<p>📄 ${escapeHtml(r.originalName)}</p>`).join("") : "<p>No resumes uploaded.</p>";
  } catch (error) { document.querySelector("#resumeList").textContent = error.message; }
}

async function loadApplications() {
  try {
    const applications = await api("/api/applications/mine");
    document.querySelector("#applications").innerHTML = applications.length ? `<table class="table"><thead><tr><th>Job</th><th>Status</th><th>Applied</th></tr></thead><tbody>${applications.map(a => `<tr><td>${escapeHtml(a.Job?.title || "Job")}</td><td><span class="status">${escapeHtml(a.status)}</span></td><td>${new Date(a.createdAt).toLocaleDateString()}</td></tr>`).join("")}</tbody></table>` : '<div class="empty">You have not applied yet.</div>';
  } catch (error) { document.querySelector("#applications").textContent = error.message; }
}

async function loadNotifications() {
  try {
    const notices = await api("/api/notifications");
    document.querySelector("#notifications").innerHTML = notices.length ? notices.map(n => `<div class="notice">${escapeHtml(n.message)}</div>`).join("") : "<p>No notifications.</p>";
  } catch (error) { document.querySelector("#notifications").textContent = error.message; }
}

async function renderEmployer() {
  app.innerHTML = `<section class="page"><div class="page-head"><div><h1>Employer workspace</h1><p>Post opportunities and review applications.</p></div></div><div class="grid">
    <section class="panel"><h2>Post a job</h2><form id="jobForm" class="stack">
      <label>Title<input name="title" required></label><label>Description<textarea name="description" required></textarea></label>
      <label>Location<input name="location"></label><label>Type<select name="type"><option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option></select></label>
      <div class="grid"><label>Minimum salary<input name="salaryMin" type="number"></label><label>Maximum salary<input name="salaryMax" type="number"></label></div>
      <button class="primary">Publish job</button></form></section>
    <section class="panel"><h2>Applications</h2><label>Job ID<input id="applicationJobId" type="number" placeholder="Enter job ID"></label><button class="ghost" id="loadApplications">View applications</button><div id="employerApplications"></div></section></div></section>`;
  document.querySelector("#jobForm").onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.salaryMin = data.salaryMin ? Number(data.salaryMin) : null;
    data.salaryMax = data.salaryMax ? Number(data.salaryMax) : null;
    try { await api("/api/jobs", { method:"POST", body:JSON.stringify(data) }); alert("Job published."); event.currentTarget.reset(); } catch (error) { alert(error.message); }
  };
  document.querySelector("#loadApplications").onclick = loadEmployerApplications;
}

async function loadEmployerApplications() {
  const jobId = document.querySelector("#applicationJobId").value;
  if (!jobId) return alert("Enter a job ID.");
  try {
    const applications = await api(`/api/applications/job/${jobId}`);
    document.querySelector("#employerApplications").innerHTML = applications.length ? applications.map(a => `<div class="notice">Application #${a.id} — ${escapeHtml(a.status)} <select data-app="${a.id}"><option>submitted</option><option>reviewed</option><option>interview</option><option>offered</option><option>rejected</option></select> <button class="ghost status-button" data-app="${a.id}">Update</button></div>`).join("") : "<p>No applications.</p>";
    document.querySelectorAll(".status-button").forEach(button => button.onclick = async () => {
      const select = document.querySelector(`select[data-app="${button.dataset.app}"]`);
      await api(`/api/applications/${button.dataset.app}/status`, { method:"PATCH", body:JSON.stringify({ status:select.value }) });
      loadEmployerApplications();
    });
  } catch (error) { alert(error.message); }
}

async function renderAdmin() {
  app.innerHTML = `<section class="page"><div class="page-head"><div><h1>Admin</h1><p>Platform users and reporting.</p></div></div><section class="panel" id="adminStats">Loading…</section><section class="panel" id="adminUsers"></section></section>`;
  try {
    const [stats, users] = await Promise.all([api("/api/admin/stats"), api("/api/admin/users")]);
    document.querySelector("#adminStats").innerHTML = `<h2>Reporting</h2><div class="grid"><div><strong>${stats.users}</strong><br>Users</div><div><strong>${stats.jobs}</strong><br>Jobs</div><div><strong>${stats.applications}</strong><br>Applications</div></div>`;
    document.querySelector("#adminUsers").innerHTML = `<h2>Users</h2><table class="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead><tbody>${users.map(u => `<tr><td>${escapeHtml(u.name)}</td><td>${escapeHtml(u.email)}</td><td>${escapeHtml(u.role)}</td></tr>`).join("")}</tbody></table>`;
  } catch (error) { app.querySelector("#adminStats").textContent = error.message; }
}

function renderView(view) {
  document.querySelectorAll("[data-view]").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  currentView = view;
  if (view === "jobs") renderJobs();
  if (view === "candidate") renderCandidate();
  if (view === "employer") renderEmployer();
  if (view === "admin") renderAdmin();
  updateAccount();
}

updateAccount();
renderJobs();
