# Better Singing

[Deutsche Anleitung](README.de.md)

A singing trainer that runs in the browser and installs like a desktop app. No server, no account, no build step.

- **User name profiles.** Every singer on a computer has their own range, level, lessons and scores.
- **Voice type test.** Sing a comfortable, a low and a high note; the app suggests bass, baritone, tenor, alto, mezzo-soprano or soprano.
- **15 lessons and 22 exercises** in three levels: posture, breathing from the diaphragm, pitch, registers, mixed voice, vowels, agility, dynamics, vibrato.
- **Live pitch line** with a score, tips and a recording to listen back to.
- **English and German**, with a switch in the header. German mode uses German note names (H, B, Fis) and German lyrics for some songs.
- **14 sing-along songs**, moved into your range automatically, plus your own audio files.
- **Works offline** once it has been opened.

## Put it online with GitHub Pages

1. Sign in at github.com and create a new **public** repository, for example `better-singing`.
2. On the empty repository page choose **uploading an existing file**.
3. Unzip the download, open the `better-singing` folder and drag **everything inside it** onto the page (`index.html` must be at the top level). Choose **Commit changes**.
4. Open **Settings**, then **Pages**. Under **Build and deployment** pick **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
5. After a minute or two the app is live at `https://YOUR-NAME.github.io/better-singing/`. Share that address.

## Add it to the desktop

| Browser | How |
| --- | --- |
| Chrome, Edge (Windows, Mac, Linux) | Click **Install app** in the header, or the install icon in the address bar |
| Safari on Mac | File menu, **Add to Dock** |
| iPhone, iPad | Share, **Add to Home Screen** |
| Android | **Install app** in the header, or browser menu, **Install app** |

## Good to know

- A user name is a label, not a login. Profiles have no password and stay in that one browser. Settings has **Save backup** and **Restore backup** to move them.
- Sound from the microphone is analysed on the device and never uploaded.
- Use headphones if you can. With speakers, the app keeps the melody silent while you sing so it does not score itself.
- The voice type is an estimate from your range, not a teacher's judgement.

## Add a song

Add an entry to `js/songs.js`. Each note is `note/beats/syllable`, for example `C4/1/Twin- C4/1/kle,`. The chords must last as many beats as the melody; `npm test` checks that. Only publish songs that are in the public domain or that you have a licence for. Put German titles, tips or lyrics in the `GERMAN` list in the same file.

## Change a text

English texts are in `js/app.js` and `js/course.js`. Their German versions are in `js/i18n.js`, listed by the English text. `npm test` reports any text without a German version.

## Run it locally

```
python3 -m http.server 8080
```

Then open `http://localhost:8080`. The microphone does not work when you double-click `index.html`; browsers require https or localhost.

## Credits

Fonts: Bricolage Grotesque and Figtree, SIL Open Font License (see `fonts/`). All included songs are traditional or in the public domain.
