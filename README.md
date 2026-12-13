# Shankar Calculator 1.0.0

## Files
- index.html: the screens (calculator, converter, history, settings, about, privacy)
- style.css: dark/light glass design and landscape layout
- parser.js: safe math engine
- app.js: buttons, history, converter, settings, install, updates
- service-worker.js: offline cache and updates
- manifest.json: install details and shortcut
- offline.html: fallback page
- icon-192.png, icon-512.png: app icons

## Publish from an Android phone
1. In Chrome, sign in to github.com and create a public repository named shankar-calculator.
2. Unzip the download with your Files app.
3. In the repository choose Add file > Upload files and upload all the files.
4. Settings > Pages > Deploy from a branch > main > / (root) > Save.
5. Open https://shankardaleibio.github.io/shankar-calculator/ and use Settings > Install app.

For every update, change shankar-calc-v1 in service-worker.js to v2, v3 and so on.

## Test on your phone (not yet tested)
- [ ] Buttons, scientific keys, DEG/RAD
- [ ] Each converter category; currency online, then in airplane mode
- [ ] History, copy, share, theme, vibration, sound, full screen
- [ ] Portrait and landscape
- [ ] Install, then open in airplane mode
- [ ] Update banner after publishing v2
