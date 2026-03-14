# 🎮 BOPL BATTLE — Online Multiplayer

## Bestands structuur
```
bopl-battle-online/
├── server.js          ← Node.js server (game logic + Socket.io)
├── package.json       ← Dependencies
└── public/
    └── index.html     ← Client (browser)
```

---

## 🖥️ Lokaal spelen (zelfde netwerk)

```bash
# 1. Installeer dependencies (1x)
npm install

# 2. Start de server
node server.js

# 3. Open in browser
http://localhost:3000
```

Speel je met iemand op hetzelfde wifi-netwerk?  
Vind je lokale IP via `ipconfig` (Windows) of `ifconfig` (Mac/Linux)  
Deel dan: `http://192.168.x.x:3000`

---

## 🌐 Online zetten via Railway (gratis, 5 minuten)

1. Maak een gratis account op **https://railway.app**

2. Klik **"New Project" → "Deploy from GitHub repo"**  
   Of gebruik de Railway CLI:
   ```bash
   npm install -g @railway/cli
   railway login
   railway init
   railway up
   ```

3. Railway geeft je een URL zoals:  
   `https://bopl-battle-online.up.railway.app`

4. Deel die URL met je vriend — klaar! 🎉

---

## 🌐 Online zetten via Render (ook gratis)

1. Maak account op **https://render.com**
2. "New Web Service" → verbind je GitHub repo
3. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Environment:** Node
4. Deploy → je krijgt een `https://...onrender.com` URL

---

## 🌐 Online zetten via Glitch (makkelijkst, geen account nodig)

1. Ga naar **https://glitch.com/new**
2. Klik "Import from GitHub" of sleep je bestanden erin
3. Glitch host het automatisch op een `.glitch.me` URL

---

## 🎮 Hoe spelen

1. Speler 1 klikt **"Maak Kamer"** → krijgt een 4-letter code (bijv. `XK7P`)
2. Speler 2 klikt **"Join Kamer"** → voert de code in
3. Beiden kiezen hun 3 abilities → **Bevestigen**
4. Het spel begint automatisch!

### Controls
| | Bewegen | Springen | Ability 1 | Ability 2 | Ability 3 |
|--|--|--|--|--|--|
| **Player 1** | A/D | W | E | Q | R |
| **Player 2** | ← / → | ↑ | 1 | 2 | 3 |

**Richten:** Hou bewegingstoets ingedrukt bij het gebruiken van een ability

---

## ⚙️ Technisch

- Server draait authoritative game loop op **60Hz**
- Clients sturen alleen inputs (toetsen), server berekent alles
- State wordt ~60x per seconde naar clients gestuurd
- Ping wordt elke 2 seconden gemeten (zichtbaar rechtsonder)
