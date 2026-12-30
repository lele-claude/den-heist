# Den Heist
A fox burglary game for PC and VR in the browser (Three.js + WebXR, no build step). The game is the `game/` folder.

## Play it with VR and friends
Host the `game` folder on any static HTTPS site, e.g. drag it onto https://app.netlify.com/drop, or upload the zip to itch.io as an HTML game. Open that link on a PC or in the headset's browser. Private codes connect players through PeerJS's free public broker. VR requires HTTPS.

Try it on one PC: `cd game && python3 -m http.server 8000`, then open http://localhost:8000

## Controls
PC: WASD walk, mouse look, Shift run, C sneak, Space jump, E use/steal/hide (hold to pick locks), F torch, Q listen (house owner).
VR: you have no legs. Push off floors and walls with your hands. Trigger or grip uses things. Right stick snap turns. Right trigger drives, left trigger reverses, A/B leaves the seat or toggles the torch, X/Y resets your height.

## Where to change things
`js/cast.js` residents (look, lines, speed, sight, hearing) | `js/ai.js` routines | `js/house.js` rooms | `js/loot.js` items | `js/main.js` `quota` and `TIERS` | `js/fox.js` fox model and fur | `js/vr.js` arm movement | `js/util.js` `EYE` player height

## Tests (from this folder, with `game` parent served on port 8123)
`node rules.cjs`, `node behave.cjs`, `node hide.cjs`, `node mp.cjs`, `node vrtest.cjs`
