# Birthday scrapbook

A paper collage birthday experience: opening gift, instant camera, birthday toast,
film memories, Wuhan–Bangkok map, boarding pass, flight heart, scratch card and
heart slot machine.

Static HTML/CSS/JavaScript. Entry: `index.html`.
Run locally: `python3 -m http.server 8766 --bind 127.0.0.1`.
GitHub Pages can publish directly from the root of the `main` branch.

Childhood portraits, three film memories, three Bangkok photographs and a birthday card are included.
Photographs persist across reloads and open in a full-image viewer. The scratch card reveals three birthday wishes. Each slot-machine spin reveals one milk-tea, cake or dinner ticket in that fixed repeating order; previously revealed tickets stay on screen. The final gift card shows CNY 1,000 and an open-date Bangkok–China return ticket.

Audio recording credits and licenses: [scene audio](asset-scene-audio-credits.txt).

Map geography: Natural Earth public-domain data, https://www.naturalearthdata.com/.

Mobile media: `scripts/pack-mobile-media.cjs` (Node + sharp) packs small artwork and
800-pixel full-photo previews into scene HTML. Original photos remain zoom-only.
`fast-mobile.css` is the final mobile override for readable, original-style tickets.
The opening stays separate and light; music buffering starts after it is visible.
