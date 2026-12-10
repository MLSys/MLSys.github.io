const stationRecord = "https://chengzhiwei0930-spec.github.io/mlsys-poster-intake-2026/endpoint.json";
const latestStationRecord = "https://api.github.com/repos/chengzhiwei0930-spec/mlsys-poster-intake-2026/contents/endpoint.json?ref=main";
const byId = id => document.getElementById(id);
const form = byId("poster-form");
const fields = byId("poster-fields");
const button = byId("submit-poster");
const picker = byId("poster-file");
const drop = byId("file-drop");
const studentInput = byId("student-id");
const receiptField = byId("receipt-field");
const classInput = byId("class-code");
const codeInput = byId("previous-code");
const deadline = Date.parse(byId("poster-deadline").dateTime);
const maxPdfMB = Number(byId("max-pdf-mb").textContent);
const maxPdfBytes = maxPdfMB * 1_000_000;
let file = null;
let uploading = false;
let closed = false;
let deadlineTimer;
const pendingCodes = new Map();

function stored(key) {
  try { return sessionStorage.getItem("mlsys.posters." + key) || ""; }
  catch { return ""; }
}
function remember(key, value) {
  try { sessionStorage.setItem("mlsys.posters." + key, value); }
  catch { /* The receipt can also be saved manually. */ }
}
function getCode(id) {
  const key = "mlsys.posters.edit." + id;
  let saved = "";
  try { saved = localStorage.getItem(key) || ""; } catch { /* Use the tab copy. */ }
  return pendingCodes.get(id) || saved || stored("edit." + id);
}
function saveCode(id, code) {
  pendingCodes.set(id, code);
  remember("edit." + id, code);
  try { localStorage.setItem("mlsys.posters.edit." + id, code); } catch { /* The receipt also contains the code. */ }
}
function syncDeadline(forceClosed = false) {
  window.clearTimeout(deadlineTimer);
  const remaining = deadline - Date.now();
  closed = closed || forceClosed || remaining <= 0;
  fields.disabled = button.disabled = uploading || closed;
  form.hidden = closed;
  byId("poster-closed").hidden = !closed;
  if (!closed) deadlineTimer = window.setTimeout(() => syncDeadline(), Math.min(remaining, 2147483647));
}
function showError(message) {
  const error = byId("form-error");
  error.textContent = message;
  error.hidden = !message;
}
function useClassLink() {
  const code = new URLSearchParams(location.hash.slice(1)).get("k") || stored("class");
  classInput.value = code;
  byId("class-field").hidden = Boolean(code);
  classInput.required = !code;
}
function sizeLabel(bytes) {
  return bytes < 1_000_000 ? Math.max(1, Math.round(bytes / 1000)) + " KB" : (bytes / 1_000_000).toFixed(1) + " MB";
}
function selectFile(next) {
  file = null;
  showError("");
  if (next && /\.pdf$/i.test(next.name) && next.size > 0 && next.size <= maxPdfBytes) {
    file = next;
  } else if (next) {
    picker.value = "";
    showError("Choose a PDF no larger than " + maxPdfMB + " MB.");
  }
  byId("file-name").textContent = file ? file.name : "Choose a PDF";
  byId("file-hint").textContent = file ? sizeLabel(file.size) + " · Choose another file" : "or drag and drop it here";
}
function setProgress(percent) {
  byId("upload-progress").value = percent;
  byId("upload-label").textContent = percent === 100 ? "Checking and saving your PDF…" : "Uploading " + percent + "%";
}
async function publicJson(url, headers) {
  const response = await fetch(url, { headers, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error("Service unavailable");
  return response.json();
}
async function findStation() {
  // GitHub Pages can briefly cache the previous address after a reconnection.
  // Check reachability before sending any student details or PDF bytes.
  const stamp = Date.now();
  const sources = [
    [stationRecord + "?t=" + stamp, {}],
    [latestStationRecord + "&t=" + stamp, { Accept: "application/vnd.github.raw+json" }]
  ];
  for (const [url, headers] of sources) {
    try {
      const { origin } = await publicJson(url, headers);
      if (typeof origin !== "string" || !/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(origin)) continue;
      const status = await publicJson(origin + "/api/posters/status");
      if (status.course === "mlsys-posters-fall-2026") return origin;
    } catch { /* A freshly published address may already be available. */ }
  }
  throw new Error("The poster service is reconnecting. Keep this page open and try again shortly.");
}
async function sendFile(pdf, info, classCode, editCode) {
  const origin = await findStation();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", origin + "/api/posters");
    xhr.withCredentials = false;
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.setRequestHeader("X-Poster-Info", encodeURIComponent(JSON.stringify(info)));
    xhr.setRequestHeader("X-Poster-Class", classCode);
    xhr.setRequestHeader("X-Poster-Edit", editCode);
    xhr.setRequestHeader("X-Poster-Size", String(pdf.size));
    xhr.timeout = 10 * 60 * 1000;
    xhr.responseType = "json";
    xhr.upload.onprogress = e => { if (e.lengthComputable) setProgress(Math.round(e.loaded / e.total * 100)); };
    xhr.onerror = () => reject(new Error("Could not reach the upload service. Keep this page open and try again."));
    xhr.ontimeout = () => reject(new Error("The upload timed out. Check your connection and try again."));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response?.poster) return resolve(xhr.response.poster);
      const problem = new Error(xhr.response?.error || "The upload did not finish. Please try again.");
      problem.status = xhr.status;
      reject(problem);
    };
    xhr.send(pdf);
  });
}
function showReceipt(poster, code) {
  byId("receipt-student").textContent = "Student ID " + poster.studentId;
  const time = new Intl.DateTimeFormat("en-GB", {month:"short", day:"numeric", hour:"2-digit", minute:"2-digit", second:"2-digit", timeZone:"Asia/Shanghai"}).format(new Date(poster.updatedAt));
  byId("receipt-version").textContent = "Version " + poster.version + " · " + sizeLabel(poster.size) + " · " + time + " (Beijing time)";
  byId("receipt-code").value = code;
  byId("poster-receipt").hidden = false;
  byId("receipt-heading").focus();
}

useClassLink();
syncDeadline();
window.addEventListener("hashchange", useClassLink);
window.addEventListener("pageshow", () => syncDeadline());
document.addEventListener("visibilitychange", () => { if (!document.hidden) syncDeadline(); });
byId("receipt-code").addEventListener("focus", e => e.target.select());
studentInput.addEventListener("input", () => {
  receiptField.hidden = true;
  codeInput.required = false;
  codeInput.value = "";
  byId("poster-receipt").hidden = true;
  showError("");
});
picker.addEventListener("change", () => selectFile(picker.files[0]));
drop.addEventListener("dragover", e => { e.preventDefault(); if (!uploading && !closed) drop.classList.add("is-dragging"); });
drop.addEventListener("dragleave", () => drop.classList.remove("is-dragging"));
drop.addEventListener("drop", e => {
  e.preventDefault();
  drop.classList.remove("is-dragging");
  if (uploading || closed) return;
  if (e.dataTransfer.files.length !== 1) return showError("Choose one poster PDF at a time.");
  selectFile(e.dataTransfer.files[0]);
});
form.addEventListener("submit", async e => {
  e.preventDefault();
  syncDeadline();
  if (uploading || closed) return;
  showError("");
  const studentId = studentInput.value.trim().normalize("NFKC").toUpperCase();
  const classCode = classInput.value.trim();
  if (!classCode) { byId("class-field").hidden = false; classInput.focus(); return showError("Enter the class code from your TA."); }
  if (!file) { picker.focus(); return showError("Choose your poster PDF."); }
  const code = receiptField.hidden
    ? getCode(studentId) || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,"0")).join("")
    : codeInput.value.trim().toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(code)) return showError("Enter the 32-character code from your receipt.");
  if (receiptField.hidden) saveCode(studentId, code);
  uploading = true;
  fields.disabled = button.disabled = true;
  byId("upload-state").hidden = false;
  setProgress(0);
  try {
    const poster = await sendFile(file, {studentId}, classCode, code);
    saveCode(studentId, code);
    remember("class", classCode);
    byId("class-field").hidden = true;
    receiptField.hidden = true;
    codeInput.required = classInput.required = false;
    codeInput.value = picker.value = "";
    selectFile(null);
    showReceipt(poster, code);
  } catch (err) {
    if (err.status === 410) syncDeadline(true);
    if (err.status === 409) { receiptField.hidden = false; codeInput.required = true; }
    if (err.status === 403) { byId("class-field").hidden = false; classInput.required = true; }
    showError(err.message || "The upload did not finish. Please try again.");
  } finally {
    uploading = false;
    syncDeadline();
    byId("upload-state").hidden = true;
  }
});
