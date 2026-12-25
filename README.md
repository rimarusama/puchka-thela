# Puchka Thela

A 3D street food and money game for phones and laptops. You run a puchka (pani puri, golgappa) cart in Kolkata through all 365 days of 2026. You start with ₹6,000, and with ₹1,00,000 by 31 December the empty shop behind you is yours.

![Planning 1 January, and the evening at the thela](screenshot.jpg)

Each day you choose where to stand, how many puchkas go in a ₹20 plate, how many to fry and what to buy at the bazaar. Then you sit from 4:30 to 8:30 pm, which goes by in 45 seconds, and see the day's accounts.

## Run it

There is nothing to install or build. Download the folder and open `index.html`, or put it on any static host. It needs a browser with WebGL, and goes online only for its fonts.

Your year is saved in that browser as you play. Nothing leaves it unless you put your name on the leaderboard.

Keys: 1 to 4 serve, hold M to mash, T changes the pot.

## What is in here

| File | What it does |
|---|---|
| `sim.js` | Prices, weather, festivals and the rules: the numbers to tweak. No drawing |
| `scene.js` | The 3D street, the thela and the people |
| `game.js` | The planning pages, touch and keys, sound and saving |
| `index.html` | The page and its styles |
| `api/scores.js` | The leaderboard's server, which runs on Vercel with one private file as its storage |
| `test.js` | The test below |
| `three.min.js` | three.js r159 (MIT licence) |

## Test

Needs only Node and takes about 10 seconds:

```
node test.js
```

Robot players live whole years. The test fails if the money stops adding up, and prints how each kind of player ends the year, so you can see if a change makes the game too easy or too hard. It also checks the leaderboard's rules.

## The leaderboard

Players choose to join with a name. The server keeps that name, their highest savings with the date, and their longest run of puchkas on time. It refuses scores that cannot happen, but the game runs on the player's own device, so a determined cheat can still send a believable one. To take a name down, add its key to `HIDDEN` in `api/scores.js`. The free storage locks at 2,000 saves in 30 days, so the board stops taking new scores at 1,800 and carries on as older ones pass out of the 30 days.

Vercel deploys `api/` on every push to `main`. The game reads the address from `API` in `game.js`. One connection can save 30 times in ten minutes, but each running copy of the server counts for itself. If somebody floods the board, add a rate limit rule in the Vercel project's Firewall: method POST, 30 requests in 600 seconds, by IP address.

## What is real

- **Weather:** Kolkata's rain and top temperature for each day up to 23 December. After that it is a guess. The sun sets when it does in Kolkata that month.
- **Potatoes:** 86 dated prices from Posta Bazar since 30 January. The days between are filled in, and January before the 30th is a guess.
- **Gas:** Kolkata's price for a 19 kg commercial cylinder, changed on the 1st of each month.
- **Flour, palm oil, sugar and dal:** monthly averages for India, with the gaps filled in.
- **Holidays:** West Bengal's official list for 2026.
- **Made up:** the crowds, the recipe amounts, what each spot costs, the bills at home and everyone in it.

Every source is linked in the game under "What is real here".

Weather data by [Open-Meteo.com](https://open-meteo.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), rounded to whole millimetres and degrees.
