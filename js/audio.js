// audio.js — Ses sistemi

const SFX_KEY = 'rafx_sfx';
let _actx     = null;

function getSfxVolume() {
  const v = parseInt(localStorage.getItem(SFX_KEY));
  return isNaN(v) ? 80 : Math.max(0, Math.min(100, v));
}
function setSfxVolume(v) {
  localStorage.setItem(SFX_KEY, String(Math.max(0, Math.min(100, v))));
}
function isMuted() { return getSfxVolume() === 0; }

function actx() {
  return _actx || (_actx = new (window.AudioContext || window.webkitAudioContext)());
}

function tone(freq, type, dur, vol = 0.12) {
  const sfxVol = getSfxVolume();
  if (sfxVol === 0) return;
  try {
    const c = actx(), o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    g.gain.setValueAtTime(vol * sfxVol / 100, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.start(c.currentTime);
    o.stop(c.currentTime + dur);
  } catch(e) { console.warn('RAF× ses hatası:', e); }
}

/* ── Müzik parçası seçimi ── */
const MUSIC_TRACK_KEY = 'rafx_music_track';
const MUSIC_TRACK_LIST = [
  { id: 'dolunay',  name: 'Dolunay',       src: 'sarki/dolunay.mp3' },
  { id: 'sevgin',   name: 'Sevgin Bitmiş', src: 'sarki/sevgin-bitmis.mp3' },
  { id: 'tozpembe', name: 'Toz Pembe',     src: 'sarki/toz-pembe.mp3' },
  { id: 'tralala',  name: 'Tralala',       src: 'sarki/tralala.mp3' },
];
const MUSIC_TRACKS = MUSIC_TRACK_LIST.map(t => t.id);

function getMusicTrack() {
  const t = localStorage.getItem(MUSIC_TRACK_KEY);
  return MUSIC_TRACKS.includes(t) ? t : MUSIC_TRACKS[0];
}
function setMusicTrack(track) {
  if (!MUSIC_TRACKS.includes(track)) return;
  localStorage.setItem(MUSIC_TRACK_KEY, track);
  // Müzik çalıyorsa yumuşakça kapatıp yeni şarkıyı başlat
  if (_musicGain) {
    stopAmbientMusic();
    setTimeout(startAmbientMusic, 1700);
  }
}

/* ── Arka plan müziği (sarki/ klasöründeki mp3'ler) ── */
const MUSIC_KEY     = 'rafx_music';
const MUSIC_POS_KEY = 'rafx_music_pos';   // sayfa değişince şarkı baştan başlamasın
const MUSIC_MAX     = 0.35;                // %100 ses = bu kazanç (efektlerin altında kalsın)
let _musicGain   = null;
let _musicAudio  = null;
let _musicSource = null;
let _musicTrackId = null;   // çalan şarkı (seçim değişse bile konumu doğru şarkıya yazmak için)

function getMusicVolume() {
  const v = parseInt(localStorage.getItem(MUSIC_KEY));
  return isNaN(v) ? 70 : Math.max(0, Math.min(100, v));
}
function setMusicVolume(v) {
  const vol = Math.max(0, Math.min(100, v));
  localStorage.setItem(MUSIC_KEY, String(vol));
  if (_musicGain) {
    const ctx = actx();
    _musicGain.gain.cancelScheduledValues(ctx.currentTime);
    _musicGain.gain.setValueAtTime(MUSIC_MAX * vol / 100, ctx.currentTime);
  }
  if (_musicAudio && !_musicSource) {
    clearInterval(_musicFadeTimer);
    _musicAudio.volume = MUSIC_MAX * vol / 100;
  }
}

/* <audio> öğesinin sesini yumuşakça değiştir (Web Audio kullanılamadığında) */
let _musicFadeTimer = null;
function _fadeElement(audio, to, ms, done) {
  clearInterval(_musicFadeTimer);
  const from = audio.volume, steps = Math.max(1, Math.round(ms / 50));
  let i = 0;
  _musicFadeTimer = setInterval(() => {
    i++;
    try { audio.volume = Math.max(0, Math.min(1, from + (to - from) * (i / steps))); } catch (e) {}
    if (i >= steps) { clearInterval(_musicFadeTimer); _musicFadeTimer = null; if (done) done(); }
  }, 50);
}
function isMusicOn()       { return getMusicVolume() > 0; }
function setMusicOn(val)   { setMusicVolume(val ? 70 : 0); }

function _saveMusicPos() {
  if (!_musicAudio) return;
  try {
    sessionStorage.setItem(MUSIC_POS_KEY, JSON.stringify({ track: _musicTrackId, t: _musicAudio.currentTime }));
  } catch (e) {}
}

function startAmbientMusic() {
  if (_musicGain || getMusicVolume() === 0) return;
  const ctx   = actx();
  ctx.resume();
  const track = MUSIC_TRACK_LIST.find(t => t.id === getMusicTrack()) || MUSIC_TRACK_LIST[0];

  _musicGain = ctx.createGain();
  _musicGain.gain.setValueAtTime(0, ctx.currentTime);
  _musicGain.gain.linearRampToValueAtTime(MUSIC_MAX * getMusicVolume() / 100, ctx.currentTime + 3);
  _musicGain.connect(ctx.destination);

  const audio = new Audio(track.src);
  audio.loop = true;
  audio.preload = 'auto';
  _musicAudio = audio;
  _musicTrackId = track.id;
  const target = MUSIC_MAX * getMusicVolume() / 100;
  // http(s): ses Web Audio üzerinden (iOS'ta <audio>.volume değiştirilemiyor).
  // file:// : tarayıcı Web Audio'ya giden dosya sesini güvenlik gereği sıfırlar → doğrudan çal.
  _musicSource = null;
  if (/^https?:$/.test(location.protocol)) {
    try {
      _musicSource = ctx.createMediaElementSource(audio);
      _musicSource.connect(_musicGain);
    } catch (e) { _musicSource = null; }
  }
  if (!_musicSource) {
    audio.volume = 0;
    _fadeElement(audio, target, 3000);
  }

  // Aynı şarkı önceki sayfada çalıyorsa kaldığı yerden devam et
  try {
    const pos = JSON.parse(sessionStorage.getItem(MUSIC_POS_KEY) || 'null');
    if (pos && pos.track === track.id && pos.t > 0) {
      audio.addEventListener('loadedmetadata', () => {
        if (pos.t < audio.duration - 1) audio.currentTime = pos.t;
      }, { once: true });
    }
  } catch (e) {}

  // Seçili şarkı yüklenemezse (ör. çevrimdışı ve henüz indirilmemiş) önbellekteki başka bir şarkıya geç
  const tried = new Set([track.id]);
  audio.addEventListener('error', () => _musicFallback(audio, tried));
  // İlk kez çalınca diğer şarkıları da arka planda indir: sonra internetsiz de hepsi çalar
  audio.addEventListener('playing', _cacheAllSongs, { once: true });

  audio.play().catch(err => console.warn('RAF× müzik çalınamadı:', err && err.message));
}

const MUSIC_CACHE_NAME = 'rafx-music-v1';   // sw.js içindeki MUSIC_CACHE ile aynı olmalı
const _songUrl = t => new URL(t.src, location.href).href;

async function _musicFallback(audio, tried) {
  if (_musicAudio !== audio || !('caches' in window)) return;
  let cachedUrls = [];
  try {
    const c = await caches.open(MUSIC_CACHE_NAME);
    cachedUrls = (await c.keys()).map(r => r.url);
  } catch (e) { return; }
  const alt = MUSIC_TRACK_LIST.find(t => !tried.has(t.id) && cachedUrls.includes(_songUrl(t)));
  if (!alt || _musicAudio !== audio) return;
  tried.add(alt.id);
  _musicTrackId = alt.id;          // konum kaydı çalan şarkıya yazılsın; kullanıcının seçimi değişmez
  audio.src = alt.src;
  audio.play().catch(() => {});
}

function _cacheAllSongs() {
  const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
  if (!sw || !navigator.onLine) return;
  sw.postMessage({ type: 'cache-music', urls: MUSIC_TRACK_LIST.map(_songUrl) });
}

function stopAmbientMusic() {
  if (!_musicGain) return;
  _saveMusicPos();
  const ctx    = actx();
  const gain   = _musicGain;
  const audio  = _musicAudio;
  const source = _musicSource;
  _musicGain = null; _musicAudio = null; _musicSource = null;
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
  if (!source && audio) _fadeElement(audio, 0, 1500);
  setTimeout(() => {
    try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {}
    try { source && source.disconnect(); } catch (e) {}
    try { gain.disconnect(); } catch (e) {}
  }, 1600);
}

window.addEventListener('pagehide', _saveMusicPos);

/* Tarayıcılar sayfa açılır açılmaz ses çalmaya izin vermez: müzik açıksa
   ilk dokunuşta ya da tuş basışında başlat. skipSelector içindeki öğeler
   (ör. kendi Çal/Durdur düğmesi) bu işi kendisi yapar, atlanır. */
function startMusicOnFirstGesture(skipSelector) {
  if (!isMusicOn()) return;
  const remove = () => {
    document.removeEventListener('pointerdown', go, true);
    document.removeEventListener('keydown', go, true);
  };
  function go(e) {
    if (skipSelector && e.target && e.target.closest && e.target.closest(skipSelector)) return;
    remove();
    if (isMusicOn()) startAmbientMusic();
  }
  document.addEventListener('pointerdown', go, true);
  document.addEventListener('keydown', go, true);
}

// Do Re Mi Fa Sol La Si Do Re Mi (C4–E5)
const SCALE_FREQS = [261.6, 293.7, 329.6, 349.2, 392.0, 440.0, 493.9, 523.3, 587.3, 659.3];

const sndPickup  = () => tone(480, 'sine', 0.07, 0.06);
const sndCorrect = (shelfIndex = 0) => {
  const freq = SCALE_FREQS[Math.min(shelfIndex, SCALE_FREQS.length - 1)];
  tone(freq, 'sine', 0.18, 0.12);
};
const sndWrong   = () => tone(220, 'sawtooth', 0.08, 0.06);
const sndWinMelody = () => {
  SCALE_FREQS.forEach((f, i) =>
    setTimeout(() => tone(f, 'sine', 0.22, 0.13), i * 90)
  );
};

/* Raf dolu — başka hiçbir yerde kullanılmaz */
const sndShelfFull = () => {
  tone(310, 'square',   0.055, 0.11);
  setTimeout(() => tone(200, 'triangle', 0.10,  0.09), 35);
};
