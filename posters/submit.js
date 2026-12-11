const stationRecord = "https://chengzhiwei0930-spec.github.io/mlsys-poster-intake-2026/endpoint.json";
const latestStationRecord = "https://api.github.com/repos/chengzhiwei0930-spec/mlsys-poster-intake-2026/contents/endpoint.json?ref=main";
const byId = id => document.getElementById(id);
const form = byId("poster-form");
const fields = byId("poster-fields");
const button = byId("submit-poster");
const picker = byId("poster-file");
const drop = byId("file-drop");
const studentInput = byId("student-id");
const nameInput = byId("full-name");
const deadline = Date.parse(byId("poster-deadline").dateTime);
const maxPdfMB = Number(byId("max-pdf-mb").textContent);
const maxPdfBytes = maxPdfMB * 1_000_000;
let file = null;
let uploading = false;
let closed = false;
let deadlineTimer;
let activeReceipt = null;
let receiptRequest = 0;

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
function sizeLabel(bytes) {
  return bytes < 1_000_000 ? Math.max(1, Math.round(bytes / 1000)) + " KB" : (bytes / 1_000_000).toFixed(1) + " MB";
}
function selectFile(next) {
  file = null;
  showError("");
  if (next) byId("poster-receipt").hidden = true;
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
      if (status.course === "mlsys-posters-fall-2026" && status.privateReceipts) return origin;
    } catch { /* A freshly published address may already be available. */ }
  }
  throw new Error("The poster service is reconnecting. Keep this page open and try again shortly.");
}
async function sendFile(pdf, studentId, fullName) {
  const origin = await findStation();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", origin + "/api/posters");
    xhr.withCredentials = false;
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.setRequestHeader("X-Poster-Info", encodeURIComponent(JSON.stringify({studentId, fullName, fileName:pdf.name})));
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
function beijingTime(value) {
  const format = new Intl.DateTimeFormat("en-GB", {year:"numeric", month:"short", day:"numeric", hour:"2-digit", minute:"2-digit", second:"2-digit", timeZone:"Asia/Shanghai"});
  return format.format(new Date(value)) + " (Beijing time)";
}
const receiptStates = {
  selected: ["Selected for printing", "This is the PDF currently selected for printing."],
  superseded: ["Not selected for printing", "A different version is selected. Use that version’s receipt to view its PDF."],
  review: ["Awaiting staff review", "Your file is saved. Check the student ID and name below. If either is incorrect, submit again before the deadline."]
};
function receiptUrl(token) {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "receipt=" + token;
  return url.href;
}
function printNote(poster) {
  if (poster.status === "superseded" && poster.selectedVersion) {
    return "Version " + poster.selectedVersion + " is currently selected. Open that version’s receipt to check its PDF.";
  }
  if (poster.status === "review" && poster.selectedVersion) {
    return "Version " + poster.selectedVersion + " remains selected for printing. Check the student ID and Chinese name below.";
  }
  return receiptStates[poster.status][1];
}
function showReceipt(poster, token, title = "Poster received") {
  const [status] = receiptStates[poster.status];
  const checkedAt = poster.checkedAt || new Date();
  activeReceipt = {poster, token, checkedAt};
  byId("receipt-heading").textContent = title;
  byId("receipt-message").textContent = "";
  byId("receipt-status").textContent = status;
  byId("receipt-status").parentElement.dataset.status = poster.status;
  byId("receipt-status-note").textContent = printNote(poster);
  byId("receipt-checked").textContent = "Status checked " + beijingTime(checkedAt);
  byId("receipt-student").textContent = poster.fullName + " · " + poster.studentId;
  byId("receipt-filename").textContent = poster.fileName;
  byId("receipt-version").textContent = String(poster.version) + " · " + sizeLabel(poster.size);
  byId("receipt-time").textContent = beijingTime(poster.updatedAt);
  byId("receipt-link").href = receiptUrl(token);
  byId("receipt-details").hidden = false;
  byId("receipt-retry").hidden = true;
  byId("poster-receipt").hidden = false;
  byId("receipt-heading").focus();
}

async function privateResponse(token, pdf = false) {
  const origin = await findStation();
  const response = await fetch(origin + "/api/posters/receipt" + (pdf ? "/pdf" : ""), {
    headers:{Authorization:"Bearer " + token}, cache:"no-store", credentials:"omit", referrerPolicy:"no-referrer",
    ...(pdf ? {} : {signal:AbortSignal.timeout(20000)})
  });
  if (response.status === 404) throw new Error("This receipt link is invalid. Open the link in your saved receipt.");
  if (!response.ok) throw new Error("Your receipt is temporarily unavailable. Please try again.");
  return response;
}
async function openPrivateReceipt() {
  const request = ++receiptRequest;
  const isReceipt = location.hash.startsWith("#receipt=");
  byId("poster-intake").hidden = isReceipt;
  document.querySelector(".poster-hero").hidden = isReceipt;
  byId("receipt-return").hidden = !isReceipt;
  byId("receipt-return").querySelector("a").href = location.pathname;
  if (!isReceipt) {
    activeReceipt = null;
    byId("poster-receipt").hidden = true;
    return;
  }
  const token = location.hash.slice("#receipt=".length);
  activeReceipt = null;
  byId("receipt-details").hidden = true;
  byId("receipt-retry").hidden = true;
  byId("poster-receipt").hidden = false;
  byId("receipt-heading").textContent = "Poster receipt";
  byId("receipt-message").textContent = "Checking the current print status…";
  try {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error("This receipt link is incomplete. Open the link in your saved receipt.");
    const response = await privateResponse(token);
    const {poster} = await response.json();
    if (request === receiptRequest) showReceipt(poster, token, "Poster receipt");
  } catch (error) {
    if (request !== receiptRequest) return;
    byId("receipt-message").textContent = error.message;
    byId("receipt-retry").hidden = false;
  }
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function saveReceipt() {
  if (!activeReceipt) return;
  const {poster, token, checkedAt} = activeReceipt;
  const doc = document.implementation.createHTMLDocument("Course Project Poster Receipt");
  doc.documentElement.lang = "en";
  const meta = doc.createElement("meta");
  meta.setAttribute("charset", "utf-8");
  doc.head.prepend(meta);
  function line(tag, text) {
    const element = doc.createElement(tag);
    element.textContent = text;
    doc.body.append(element);
    return element;
  }
  line("h1", "Course Project Poster Receipt");
  line("p", poster.fullName + " · Student ID " + poster.studentId);
  line("p", poster.fileName + " · Version " + poster.version + " · " + sizeLabel(poster.size));
  line("p", "Submitted at " + beijingTime(poster.updatedAt));
  line("p", "Print status when checked on " + beijingTime(checkedAt) + " — " + receiptStates[poster.status][0]);
  if (poster.status !== "selected") line("p", printNote(poster));
  const link = line("a", "Check current print status and download this PDF");
  link.href = receiptUrl(token);
  link.rel = "noreferrer";
  line("p", "Keep this receipt private. Anyone with the link can download this version.");
  downloadBlob(new Blob(["<!doctype html>\n", doc.documentElement.outerHTML], {type:"text/html;charset=utf-8"}),
               "poster-receipt-" + poster.studentId + "-v" + poster.version + ".html");
}
byId("download-receipt").addEventListener("click", saveReceipt);
byId("download-pdf").addEventListener("click", async () => {
  if (!activeReceipt) return;
  const {poster, token} = activeReceipt;
  const download = byId("download-pdf");
  download.disabled = true;
  byId("receipt-message").textContent = "Downloading your PDF…";
  try {
    const response = await privateResponse(token, true);
    let received = 0, percent = -1;
    const progress = new TransformStream({
      transform(chunk, controller) {
        received += chunk.byteLength;
        const next = Math.floor(received * 100 / poster.size);
        if (next !== percent) byId("receipt-message").textContent = "Downloading your PDF… " + next + "%";
        percent = next;
        controller.enqueue(chunk);
      }
    });
    const blob = await new Response(response.body.pipeThrough(progress), {headers:{"Content-Type":"application/pdf"}}).blob();
    if (blob.size !== poster.size) throw new Error("The download was incomplete. Try again.");
    downloadBlob(blob, poster.fileName);
    byId("receipt-message").textContent = "";
  } catch (error) {
    byId("receipt-message").textContent = error.message;
  } finally {
    download.disabled = false;
  }
});
byId("receipt-retry").addEventListener("click", openPrivateReceipt);
byId("receipt-link").addEventListener("click", event => {
  if (event.currentTarget.href === location.href) {
    event.preventDefault();
    openPrivateReceipt();
  }
});
window.addEventListener("hashchange", openPrivateReceipt);
window.addEventListener("pageshow", event => {
  if (event.persisted && location.hash.startsWith("#receipt=")) openPrivateReceipt();
});

if (location.hash.startsWith("#k=")) history.replaceState(history.state, "", location.pathname + location.search);
openPrivateReceipt();
syncDeadline();
window.addEventListener("pageshow", () => syncDeadline());
document.addEventListener("visibilitychange", () => { if (!document.hidden) syncDeadline(); });
form.addEventListener("input", () => {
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
  if (!studentId) { studentInput.focus(); return showError("Enter your student ID."); }
  const fullName = nameInput.value.trim();
  if (!/\p{Script=Han}/u.test(fullName)) { nameInput.focus(); return showError("Enter your full name in Chinese characters."); }
  if (!file) { picker.focus(); return showError("Choose your poster PDF."); }
  uploading = true;
  fields.disabled = button.disabled = true;
  byId("upload-state").hidden = false;
  setProgress(0);
  try {
    const poster = await sendFile(file, studentId, fullName);
    picker.value = "";
    selectFile(null);
    showReceipt(poster, poster.receiptToken);
  } catch (err) {
    if (err.status === 410) syncDeadline(true);
    showError(err.message || "The upload did not finish. Please try again.");
  } finally {
    uploading = false;
    syncDeadline();
    byId("upload-state").hidden = true;
  }
});
