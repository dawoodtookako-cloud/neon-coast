# Neon Coast

A neon, Vice City-inspired map for iPhone. It is a static web app: no build step and no API key.

## Put it on your iPhone

1. Upload this whole `neon-map` folder to any static host with HTTPS (Netlify, Cloudflare Pages, GitHub Pages). iPhone location does not work without HTTPS.
2. Open the address in Safari on the iPhone.
3. Tap Share, then **Add to Home Screen**. Leave **Open as Web App** on if it is shown.
4. Open Neon Coast, tap the locate button, and allow location and motion.

## Use it

- **Search** at the top, tap an icon on the map, or **hold anywhere** to drop a waypoint.
- **Star** a waypoint to save it. Saved places appear when you tap the empty search box.
- **Radar button**: round, tilted map that turns with you and keeps the screen on.
- **Sun button**: switch between night and sunset colours.
- **Tap the speed** to switch mph and km/h.
- **Start** gives spoken turn-by-turn driving directions and reroutes if you leave the route. Keep the app open: iPhone pauses it when the screen locks or you switch apps.
- **Open in Google Maps** hands the destination over if you want live traffic.

## Change the look

Colours are in `THEMES` at the top of `style.js`; map icons are in `BLIPS` below that.

## Services and privacy

- Map: OpenFreeMap. Search and place names: Photon. Routes: the OSRM demo server. All are free public services with no uptime guarantee, meant for light personal use.
- Your location goes to OSRM when a route is drawn or redrawn. Photon receives your search text, the rough map position, and the exact spot of any pin you drop by holding the map.
- Saved places stay in the browser on your phone.
- Routes are for driving and do not include live traffic. Directions can be wrong or out of date: follow road signs.
