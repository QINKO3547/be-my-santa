(function () {
  "use strict";

  // Snowfall canvas: mixed small and large flakes drifting down.
  var canvas = document.getElementById("snowCanvas");
  var ctx = canvas.getContext("2d");
  var flakes = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();
  for (var i = 0; i < 130; i++) {
    flakes.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 3.2,
      s: 0.4 + Math.random() * 1.4,
      drift: Math.random() * Math.PI * 2,
      ds: 0.005 + Math.random() * 0.02
    });
  }
  function snowLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    flakes.forEach(function (f) {
      f.y += f.s;
      f.drift += f.ds;
      f.x += Math.sin(f.drift) * 0.6;
      if (f.y > canvas.height + 6) { f.y = -6; f.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(snowLoop);
  }
  snowLoop();

  // Hat fitting state. Default follows the benchmark: big hat, width a bit
  // wider than the head, brim centred and level just above the eyes.
  var hats = [
    { src: "assets/hat-droop-right.png", w: 84, x: 8, y: -3, rot: 0 },
    { src: "assets/hat-droop-left.png", w: 84, x: 8, y: -3, rot: 0 },
    { src: "assets/hat-front.png", w: 82, x: 9, y: -3, rot: 0 },
    { src: "assets/hat-upright.png", w: 46, x: 27, y: -16, rot: 0 }
  ];
  var hatIndex = 0;
  var hatState = { w: 80, x: 10, y: -4, rot: 0 };

  var frame = document.getElementById("frame");
  var pfpImg = document.getElementById("pfpImg");
  var hatImg = document.getElementById("hatImg");
  var statusEl = document.getElementById("status");
  var stage = document.getElementById("stage");
  var sizeSlider = document.getElementById("sizeSlider");
  var tiltSlider = document.getElementById("tiltSlider");
  var currentHandle = "";

  function applyHat() {
    hatImg.style.width = hatState.w + "%";
    hatImg.style.left = hatState.x + "%";
    hatImg.style.top = hatState.y + "%";
    hatImg.style.transform = "rotate(" + hatState.rot + "deg)";
  }
  function setHatStyle(idx) {
    hatIndex = ((idx % hats.length) + hats.length) % hats.length;
    var h = hats[hatIndex];
    hatImg.src = h.src;
    hatState = { w: h.w, x: h.x, y: h.y, rot: h.rot };
    sizeSlider.value = String(Math.round(h.w));
    tiltSlider.value = "0";
    applyHat();
  }

  sizeSlider.addEventListener("input", function () {
    var nw = parseInt(sizeSlider.value, 10);
    var cx = hatState.x + hatState.w / 2;
    hatState.w = nw;
    hatState.x = cx - nw / 2;
    applyHat();
  });
  tiltSlider.addEventListener("input", function () {
    hatState.rot = hats[hatIndex].rot + parseInt(tiltSlider.value, 10);
    applyHat();
  });
  document.getElementById("styleBtn").addEventListener("click", function () {
    setHatStyle(hatIndex + 1);
  });

  // Drag the hat with pointer events.
  var dragging = null;
  hatImg.addEventListener("pointerdown", function (e) {
    dragging = { px: e.clientX, py: e.clientY, x: hatState.x, y: hatState.y };
    hatImg.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  hatImg.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var rect = frame.getBoundingClientRect();
    hatState.x = dragging.x + ((e.clientX - dragging.px) / rect.width) * 100;
    hatState.y = dragging.y + ((e.clientY - dragging.py) / rect.height) * 100;
    applyHat();
  });
  hatImg.addEventListener("pointerup", function () { dragging = null; });
  hatImg.addEventListener("pointercancel", function () { dragging = null; });

  function pfpSources(handle) {
    return [
      "https://unavatar.io/x/" + encodeURIComponent(handle),
      "https://api.unavatar.io/x/" + encodeURIComponent(handle),
      "https://images.weserv.nl/?url=unavatar.io/x/" + encodeURIComponent(handle)
    ];
  }

  function loadPfp(handle) {
    currentHandle = handle;
    statusEl.textContent = "Fetching the profile picture for @" + handle + " ...";
    var sources = pfpSources(handle);
    var attempt = 0;
    var probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.onload = function () {
      pfpImg.src = probe.src;
      stage.classList.remove("hidden");
      setHatStyle(0);
      statusEl.textContent = "Here is @" + handle + " as Santa. Drag the hat or change its size, tilt and style, then download.";
    };
    probe.onerror = function () {
      attempt += 1;
      if (attempt < sources.length) {
        probe.src = sources[attempt];
      } else {
        stage.classList.add("hidden");
        statusEl.textContent = "Could not find a profile picture for @" + handle + ". Check the handle and try again.";
      }
    };
    probe.src = sources[0];
  }

  document.getElementById("searchForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var raw = document.getElementById("handleInput").value.trim().replace(/^@+/, "");
    if (!raw) { statusEl.textContent = "Type an X handle first."; return; }
    loadPfp(raw);
  });
  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.getElementById("handleInput").value = chip.getAttribute("data-handle");
      loadPfp(chip.getAttribute("data-handle"));
    });
  });

  // Download: composite PFP plus hat at 800x800.
  document.getElementById("downloadBtn").addEventListener("click", function () {
    var out = document.createElement("canvas");
    out.width = 800; out.height = 800;
    var octx = out.getContext("2d");
    octx.fillStyle = "#eaf7ff";
    octx.fillRect(0, 0, 800, 800);
    function drawHatAndSave() {
      var hat = new Image();
      hat.crossOrigin = "anonymous";
      hat.onload = function () {
        var hw = (hatState.w / 100) * 800;
        var hh = hw * (hat.naturalHeight / hat.naturalWidth);
        octx.save();
        octx.translate((hatState.x / 100) * 800 + hw / 2, (hatState.y / 100) * 800 + hh / 2);
        octx.rotate((hatState.rot * Math.PI) / 180);
        octx.drawImage(hat, -hw / 2, -hh / 2, hw, hh);
        octx.restore();
        var a = document.createElement("a");
        a.download = "be-my-santa-" + (currentHandle || "santa") + ".png";
        a.href = out.toDataURL("image/png");
        a.click();
      };
      hat.onerror = function () { statusEl.textContent = "Download failed. Try again."; };
      hat.src = hats[hatIndex].src;
    }
    var pfp = new Image();
    pfp.crossOrigin = "anonymous";
    pfp.onload = function () {
      // Cover-fit the square frame.
      var scale = Math.max(800 / pfp.naturalWidth, 800 / pfp.naturalHeight);
      var w = pfp.naturalWidth * scale, h = pfp.naturalHeight * scale;
      octx.drawImage(pfp, (800 - w) / 2, (800 - h) / 2, w, h);
      drawHatAndSave();
    };
    pfp.onerror = function () { statusEl.textContent = "Download failed. The picture could not be loaded again."; };
    pfp.src = pfpImg.src;
  });

  // Santa flyby every 30 to 50 seconds, bottom-left to top-right.
  var flyby = document.getElementById("flyby");
  function doFlyby() {
    flyby.classList.remove("fly");
    void flyby.offsetWidth;
    flyby.classList.add("fly");
    setTimeout(doFlyby, 30000 + Math.random() * 20000);
  }
  setTimeout(doFlyby, 9000);

  // Music toggle: a small synthesized music-box loop (Jingle Bells phrase).
  var audioCtx = null, musicOn = false, musicTimer = null;
  var melody = [ // [midi note, beats]
    [76,1],[76,1],[76,2],[76,1],[76,1],[76,2],[76,1],[79,1],[72,1.5],[74,0.5],[76,4],
    [77,1],[77,1],[77,1.5],[77,0.5],[77,1],[76,1],[76,1],[76,0.5],[76,0.5],[76,1],[74,1],[74,1],[76,1],[74,2],[79,2]
  ];
  function noteFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  function playNote(midi, when, dur) {
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.value = noteFreq(midi);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.18, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(when); osc.stop(when + dur + 0.05);
  }
  function scheduleLoop() {
    if (!musicOn) return;
    var beat = 0.34, t = audioCtx.currentTime + 0.05, total = 0;
    melody.forEach(function (n) {
      playNote(n[0], t + total * beat, Math.min(n[1] * beat * 1.8, 1.1));
      total += n[1];
    });
    musicTimer = setTimeout(scheduleLoop, total * beat * 1000 + 600);
  }
  var musicBtn = document.getElementById("musicBtn");
  musicBtn.addEventListener("click", function () {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    musicOn = !musicOn;
    musicBtn.textContent = musicOn ? "Music: On" : "Music: Off";
    musicBtn.setAttribute("aria-pressed", String(musicOn));
    if (musicOn) { audioCtx.resume(); scheduleLoop(); }
    else if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  });
})();
