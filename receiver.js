/*
 * ArsisRadio Cast receiver: plays the station the phone sends and shows the station, the song on
 * air, its cover and year on the TV. On an audio-only device (Chromecast Audio) the same page runs
 * without a screen.
 *
 * What is shown comes from two places:
 * - the LOAD request: the media metadata (title, artist or subtitle, first image), or the
 *   `customData.nowPlaying` object when the ArsisRadio app sends one;
 * - later updates on the ArsisRadio message namespace (see README.md), when the song changes.
 */

const NAMESPACE = 'urn:x-cast:hu.turul.arsisradio';

/** How long the start time stays on screen, for measuring how fast a station starts. */
const START_TIME_VISIBLE_MS = 10000;

const context = cast.framework.CastReceiverContext.getInstance();
const playerManager = context.getPlayerManager();
playerManager.setMediaElement(document.getElementById('player'));

const screen = document.getElementById('screen');
const backdrop = document.getElementById('backdrop');
const cover = document.getElementById('cover');
const stationLogo = document.getElementById('station-logo');
const stationName = document.getElementById('station-name');
const song = document.getElementById('song');
const year = document.getElementById('year');
const status = document.getElementById('status');

let loadStartedAt = null;
let statusTimer = null;

/** Sets an image's address, or removes it (the image then stays hidden). */
function setImage(image, url) {
  if (url) {
    image.src = url;
  } else {
    image.removeAttribute('src');
  }
}

/**
 * Shows what is on air. Every field is optional:
 * { stationName, stationLogoUrl, song, coverUrl, year }.
 * Without a cover the station logo stands in, as in the app.
 */
function render(nowPlaying) {
  const artworkUrl = nowPlaying.coverUrl || nowPlaying.stationLogoUrl || null;
  screen.classList.remove('idle');
  stationName.textContent = nowPlaying.stationName || '';
  setImage(stationLogo, nowPlaying.stationLogoUrl);
  setImage(cover, artworkUrl);
  // JSON.stringify quotes and escapes the address, so it cannot break out of the CSS value.
  backdrop.style.backgroundImage = artworkUrl ? `url(${JSON.stringify(artworkUrl)})` : 'none';
  song.textContent = nowPlaying.song || '';
  year.textContent = nowPlaying.year ? String(nowPlaying.year) : '';
}

/** What a LOAD request shows: the app's own data if present, else the standard metadata. */
function nowPlayingOf(media) {
  const metadata = media.metadata || {};
  const firstImage = (metadata.images || [])[0];
  const standard = {
    stationName: metadata.artist || metadata.subtitle || '',
    song: metadata.title || '',
    coverUrl: firstImage ? firstImage.url : null,
  };
  const custom = media.customData && media.customData.nowPlaying;
  return custom || standard;
}

function showStatus(text) {
  clearTimeout(statusTimer);
  status.textContent = text;
}

// A new station: show it at once, before the stream starts, and start the clock.
playerManager.setMessageInterceptor(cast.framework.messages.MessageType.LOAD, (request) => {
  loadStartedAt = Date.now();
  render(nowPlayingOf(request.media));
  showStatus('Connecting…');
  return request;
});

playerManager.addEventListener(cast.framework.events.EventType.PLAYING, () => {
  const startedIn = loadStartedAt === null ? null : (Date.now() - loadStartedAt) / 1000;
  loadStartedAt = null;
  showStatus(startedIn === null ? '' : `Started in ${startedIn.toFixed(1)} s`);
  statusTimer = setTimeout(() => { status.textContent = ''; }, START_TIME_VISIBLE_MS);
});

playerManager.addEventListener(cast.framework.events.EventType.BUFFERING, (event) => {
  if (event.isBuffering) {
    showStatus('Connecting…');
  }
});

playerManager.addEventListener(cast.framework.events.EventType.PAUSE, () => {
  showStatus('Paused');
});

playerManager.addEventListener(cast.framework.events.EventType.ERROR, (event) => {
  showStatus('This station cannot be played right now');
  console.error('Playback error', event.detailedErrorCode, event.error);
});

// Song changes from the phone, without reloading the stream.
context.addCustomMessageListener(NAMESPACE, (event) => {
  const message = event.data || {};
  if (message.type === 'nowPlaying') {
    render(message);
  }
});

const options = new cast.framework.CastReceiverOptions();
options.customNamespaces = { [NAMESPACE]: cast.framework.system.MessageType.JSON };
// A live radio has nothing to seek: pause, volume and mute only.
options.supportedCommands =
  cast.framework.messages.Command.PAUSE |
  cast.framework.messages.Command.STREAM_VOLUME |
  cast.framework.messages.Command.STREAM_MUTE;
context.start(options);
