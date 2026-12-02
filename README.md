# Mothlight

[![Mothlight](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/AndhyzVancukers/mothlight-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/AndhyzVancukers/mothlight-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Mothlight** — kamu seekor ngengat lentera di taman malam. Kumpulkan embun
cahaya, kejar kunang-kunang emas, dan hindari kelelawar serta laba-laba yang
berburu dalam gelap.

## Cara main

- **WASD / panah** — terbang (responsif di frame yang sama)
- **Klik mouse** — dash singkat ke arah kursor (cooldown pendek)
- **R** — restart instan
- **M** — bisu

Kumpulkan embun cahaya (+10 poin). Embun beruntun menaikkan pengali kombo
sampai x5. Kunang-kunang emas (+50 poin) bergerak cepat — hadiah besar,
risiko besar. Kelelawar terbang dengan pola sinus, laba-laba turun dari atas
dengan benangnya, dan jaring memperlambat gerakanmu. Tabrakan = kehilangan
1 nyawa, dan alasan kematianmu ditampilkan jelas
("Sayapmu tersenggol kelelawar!"). Kamu punya 3 nyawa (ikon lentera).
Tiap wave punya kuota embun: kumpulkan semuanya untuk naik ke wave
berikutnya, yang lebih ramai dan lebih cepat.

## Menjalankan

```sh
node serve.ts
```

Lalu buka http://localhost:8080. Game ini file statis murni (Canvas 2D +
WebAudio synth, tanpa aset eksternal, tanpa network request).

## Struktur

- `game/index.html` — halaman game
- `game/src/config.js` — semua angka tuning & palet taman malam
- `game/src/input.js` — keyboard & mouse
- `game/src/audio.js` — suara synth WebAudio
- `game/src/entities.js` — ngengat, embun, kunang-kunang, kelelawar, laba-laba, jaring, partikel
- `game/src/render.js` — semua gambar prosedural Canvas 2D + HUD
- `game/src/main.js` — loop game, state machine, skor, kombo, wave
- `game/src/shots.js` — staging screenshot lewat `?shot=...` (bukan untuk pemain)
- `main.ts` — program hand-in: menyalin `game/` + `screenshots/` ke `/output` dan menulis `dossier.json`
- `vendor/makefun-game.ts` — pustaka make.fun dari kit, tanpa diubah

Dibuat untuk bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).
