# ArsisRadio Cast receiver

The page a TV (Chromecast, Google TV) or a Chromecast Audio runs when ArsisRadio casts to it. It plays the station's stream and shows the station, the song on air, its cover and year.

Served by GitHub Pages at `https://leg976.github.io/arsis-cast-receiver/`.

## Files

- `index.html`: the page and the Cast Web Receiver SDK.
- `receiver.js`: playback, the screen, and the ArsisRadio message namespace.
- `receiver.css`: the TV layout (1920×1080, dark, large type).

## Setup

1. GitHub: **Settings → Pages**, source: the `main` branch, root folder.
2. [Google Cast SDK Developer Console](https://cast.google.com/publish): add a **Custom Receiver** with the URL above, and allow casting to audio-only devices. Add the TV (and any Chromecast Audio) as a test device by its serial number; the device needs a restart about 15 minutes later.
3. Use the application id the console gives in the ArsisRadio app.

## What the phone sends

### LOAD

A normal Cast LOAD request with the stream URL (`contentType` e.g. `audio/mpeg`). The screen shows:

- `media.customData.nowPlaying`, when present (same fields as below), or else
- the standard metadata: `title` as the song (or the station before a song is known), `artist` or `subtitle` as the station, the first image as the cover.

### Song updates

JSON messages on the namespace `urn:x-cast:hu.turul.arsisradio`, sent whenever the song changes; the stream keeps playing:

```json
{
  "type": "nowPlaying",
  "stationName": "103.9 Rock FM",
  "stationLogoUrl": "https://…/logo.png",
  "song": "AC/DC - Back In Black",
  "coverUrl": "https://…/cover.jpg",
  "year": "1980"
}
```

Every field except `type` is optional. Without a cover the station logo is shown.

## Testing without the app

Google's [Cast Command and Control (CaC) Tool](https://casttool.appspot.com/cactool/) can load a stream into this receiver from Chrome: enter the application id, connect to the TV, and load e.g. `https://icast.connectmedia.hu/5301/live.mp3` with content type `audio/mpeg`. For a short while after loading, the screen shows how many seconds the station took to start.

## Security

The page is public and holds no secrets: no tokens or keys may ever be added here. It shows only what the casting phone sends, as plain text (no HTML is interpreted).
