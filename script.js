const recordBtn = document.getElementById("record");
const overdubBtn = document.getElementById("overdub");
const stopBtn = document.getElementById("stop");
const statusEl = document.getElementById("status");

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

let micStream;
let mediaRecorder;
let chunks = [];

let loopBuffer = null;
let loopDuration = 0;
let layers = [];
let loopStartTime = 0;

// ---- Setup Mic ----
navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
  micStream = stream;
});

// ---- Record Base Loop ----
recordBtn.addEventListener("click", async () => {
  statusEl.textContent = "Recording base loop...";
  chunks = [];

  mediaRecorder = new MediaRecorder(micStream);
  mediaRecorder.ondataavailable = e => chunks.push(e.data);
  mediaRecorder.onstop = createBaseLoop;

  mediaRecorder.start();
  recordBtn.disabled = true;
  overdubBtn.disabled = true;
});

// ---- Create Base Loop ----
async function createBaseLoop() {
  const blob = new Blob(chunks);
  const arrayBuffer = await blob.arrayBuffer();
  loopBuffer = await audioCtx.decodeAudioData(arrayBuffer);

  loopDuration = loopBuffer.duration;
  playLoop(loopBuffer);

  overdubBtn.disabled = false;
  statusEl.textContent = "Loop playing";
}

// ---- Play Loop ----
function playLoop(buffer) {
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(audioCtx.destination);
  source.start();

  loopStartTime = audioCtx.currentTime;
}

// ---- Overdub ----
overdubBtn.addEventListener("click", () => {
  statusEl.textContent = "Overdubbing...";
  chunks = [];

  mediaRecorder = new MediaRecorder(micStream);
  mediaRecorder.ondataavailable = e => chunks.push(e.data);
  mediaRecorder.onstop = addLayer;

  mediaRecorder.start();

  // Stop exactly after one loop
  setTimeout(() => mediaRecorder.stop(), loopDuration * 1000);
});

// ---- Add Layer ----
async function addLayer() {
  const blob = new Blob(chunks);
  const arrayBuffer = await blob.arrayBuffer();
  const buffer = await audioCtx.decodeAudioData(arrayBuffer);

  layers.push(buffer);
  playLayer(buffer);

  statusEl.textContent = `Layers: ${layers.length + 1}`;
}

// ---- Play Layer Synced ----
function playLayer(buffer) {
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(audioCtx.destination);

  const offset =
    (audioCtx.currentTime - loopStartTime) % loopDuration;

  source.start(audioCtx.currentTime, offset);
}

// ---- Stop All ----
stopBtn.addEventListener("click", () => {
  location.reload();
});
