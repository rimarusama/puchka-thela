// The economy and the evenings at the thela. No drawing or page code in here, so test.js can run it on its own.
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// d counts the days of 2026: 0 is 1 January, 364 is 31 December. CAL gives [month, date, weekday].
const DAYS = 365, at = (m, n) => (Date.UTC(2026, m, n) - Date.UTC(2026, 0, 1)) / 864e5, CAL = Array.from({ length: DAYS + 1 }, (_, d) => { const t = new Date(Date.UTC(2026, 0, 1 + d)); return [t.getUTCMonth(), t.getUTCDate(), t.getUTCDay()]; });

// Kolkata's weather on each day of 2026: rain in mm, then the day's top temperature. Open-Meteo's record up to 23 December, a guess after it.
const MM = `0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 14 0 0 0 0 0 0 0 0 0 0 2 1 3 13 3 11 0 0 10 2 0 2 8 24 7 0 1 0 0 0 0 12 8 1 3 0 1 0 0 2 9 1 7 34 0 0 0 0 0 1 7 0 0 0 0 0 0 0 0 0 0 0 22 2 9 0 2 25 2 14 9 7 2 4 0 4 4 7 4 1 1 1 5 0 0 0 7 5 1 0 0 23 4 14 5 0 3 1 2 7 1 20 9 2 0 8 23 1 3 2 16 5 1 9 40 2 11 27 14 9 4 4 3 13 27 11 7 16 5 10 14 17 31 11 43 41 39 6 21 5 2 4 5 12 16 13 25 34 26 46 7 4 44 9 19 9 9 24 21 22 13 26 4 21 20 12 22 15 31 20 14 17 11 36 8 3 4 5 4 3 16 8 5 8 24 6 23 26 31 33 20 17 10 6 9 5 39 18 10 18 14 0 0 1 10 8 4 17 7 15 23 44 24 10 1 0 0 0 3 0 2 3 0 0 4 5 1 1 3 0 0 5 2 1 1 0 0 0 0 0 0 0 0 0 3 2 23 10 2 1 1 3 5 0 0 0 0 1 1 3 1 0 0 0 0 0 0 37 53 4 0 8 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 6 6 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0`.split(' ').map(Number);
const HEAT = `24 25 25 23 20 20 23 23 24 23 24 25 25 25 24 25 25 27 28 29 29 27 27 28 29 28 27 29 29 28 27 27 28 28 29 29 27 27 28 28 29 30 30 29 29 30 30 30 31 32 32 32 32 32 27 29 29 29 32 34 33 33 33 34 34 31 31 32 31 33 31 36 35 32 34 32 33 34 30 25 27 30 33 33 35 38 32 34 32 32 37 38 38 38 32 33 31 31 27 32 33 35 36 38 37 35 35 36 36 38 38 38 38 38 38 35 35 37 33 30 30 33 31 33 30 32 31 33 32 32 32 34 33 37 36 35 36 38 36 37 37 37 35 36 35 37 34 34 37 34 35 37 37 37 37 36 34 33 37 36 35 36 33 33 33 34 35 36 36 31 34 34 31 32 32 35 33 34 33 34 32 31 33 33 32 31 31 29 32 29 30 33 32 32 33 33 31 31 32 31 31 29 28 29 30 31 32 30 30 31 30 32 31 33 33 33 31 29 29 30 31 32 32 33 31 31 32 31 29 31 32 33 33 33 32 31 32 32 33 33 32 31 31 29 31 31 31 31 33 33 32 32 31 31 31 31 33 34 34 33 32 34 30 33 31 29 30 30 32 33 32 32 33 32 33 33 33 33 34 34 33 31 33 33 34 34 35 34 33 33 33 32 31 31 33 32 31 32 34 35 33 28 29 30 31 31 31 30 30 30 30 30 31 31 30 30 29 30 30 30 29 26 23 23 27 30 29 28 27 26 26 28 28 29 28 28 27 26 27 26 28 27 28 28 28 29 29 25 23 22 23 23 22 22 23 24 24 25 25 25 25 25 25 25 25`.split(' ').map(Number);
const wetOn = d => MM[d] >= 10;

// What Posta Bazar charged for a quintal of Jyoti potatoes, on the days a price was published. 130:900 is 30 January, 900 rupees.
const POSTA = `130:900 203:860 205:900 209:890 212:820 213:880 219:860 223:860 225:860 325:680 409:660 413:700 416:680 420:640 421:620 519:940 520:930 522:1000 525:970 527:1020 530:1050 601:1040 603:1060 604:1050 701:1040 702:1040 703:1060 707:1060 709:1060 710:1060 713:1080 724:1040 727:940 728:940 729:900 731:900 803:900 804:880 806:860 807:880 810:840 811:900 812:900 921:880 1003:900 1006:860 1007:870 1008:870 1012:880 1027:930 1029:940 1030:920 1102:920 1103:920 1105:920 1106:900 1109:900 1111:900 1113:920 1116:900 1117:900 1118:940 1119:950 1120:1000 1123:1120 1125:1360 1126:1400 1130:1380 1201:1360 1202:1325 1203:1320 1204:1320 1207:1340 1208:1320 1209:1340 1210:1360 1211:1360 1214:1360 1215:1360 1216:1320 1217:1300 1218:1280 1221:1260 1222:1220 1223:1250 1224:1280`.split(' ').map(x => { const [day, rs] = x.split(':'); return [at(Math.floor(day / 100) - 1, day % 100), rs / 100]; });

// 2026 prices, month by month. A 1 in `pub` marks a month whose price was published; the others are filled in between published ones.
// gas: 19 kg commercial cylinder in Kolkata, taken to change on the 1st. The rest: all-India average retail, per kg, taken as the price in the middle of the month.
// use: kg in one puchka. shop: what the para shop charges against Posta. sack: what a sack costs, plus `add` a kg to carry it home.
const BAZAAR = {
  aloo: { name: 'Potatoes', pack: 'sack', kg: 50, use: 0.012, sold: 1, shop: 2, sack: 1, add: 2 },
  atta: { name: 'Flour', pack: 'sack', kg: 50, use: 0.0062, shop: 1, sack: 0.9, add: 0, v: [37.1, 37.1, 37, 36.8, 36.7, 36.9, 37.1, 37.3, 37.5, 37.7, 38, 38.3], pub: '100011000111' },
  oil: { name: 'Palm oil', pack: 'tin', kg: 15, use: 0.0015, shop: 1, sack: 0.93, add: 0, v: [134, 135, 137, 140, 142, 144, 146, 147.4, 153.6, 152.5, 151.4, 151.6], pub: '000000011011' },
  gas: { name: 'Gas', pack: 'cylinder', kg: 19, per: 19, use: 0.0011, shop: 1, sack: 1, add: 0, v: [1795, 1844.5, 1988.5, 2208.5, 3202.5, 3256, 3082, 2873, 2884.5, 2954.5, 2971, 2983], pub: '111111111111' },
  sugar: { name: 'Sugar', pack: 'bag', kg: 25, use: 0.0022, sold: 1, sweet: 1, shop: 1, sack: 0.93, add: 0, v: [46.5, 46.5, 46.6, 46.8, 46.9, 47, 49.5, 52.3, 58.6, 60, 61.1, 60.7], pub: '100001011011' },
};
const CHANA = [86.2, 86, 85.7, 85.4, 85.1, 85.7, 86.5, 87.5, 89, 90.9, 95, 96.7]; // gram dal, all-India retail
const line = pts => Array.from({ length: DAYS }, (_, d) => { const i = pts.findIndex(p => p[0] > d); if (i < 1) return pts.at(i)[1]; const [a, u] = pts[i - 1], [c, v] = pts[i]; return u + (v - u) * (d - a) / (c - a); }), mid = v => line(v.map((x, m) => [at(m, 15), x])), DAL = mid(CHANA);
for (const [k, b] of Object.entries(BAZAAR)) { // a price for every day, and the days that were published
  b.day = k === 'aloo' ? line([[0, 12], ...POSTA]) : k === 'gas' ? Array.from({ length: DAYS }, (_, d) => b.v[CAL[d][0]]) : mid(b.v);
  b.dots = k === 'aloo' ? POSTA.map(p => p[0]) : [...b.pub].flatMap((p, m) => p === '1' ? at(m, k === 'gas' ? 1 : 15) : []);
}
// You sit from 4:30 to 8:30 pm. Those four hours go by in 45 seconds, so each person you see stands for FOLD people.
const OPEN = 4.5, HOURS = 4, SHIFT = 45, FOLD = 10, PER = FOLD / HOURS, FRONT = 4, BACK = 4, BOWL = 24, EARLY = 0.3, QUICK = 1;
const clockOf = G => OPEN + HOURS * Math.min(1, G.t / SHIFT), SUNSET = mid([5.2, 5.55, 5.75, 5.95, 6.15, 6.35, 6.4, 6.15, 5.65, 5.2, 4.9, 4.9]); // hours after noon. The sunsets are Kolkata's, in the middle of each month
const PLATE = 20, LEAF = 0.55, WAGE = 406, GOAL = 100000, CASH0 = 6000, cpi = d => 1 + 0.0445 * d / 365;

// Home. Food goes every day, rent on the 1st and the rest on the 10th. The big ones are made up, like the family.
const food = d => Math.round(330 * cpi(d)), ONCE = { [at(3, 8)]: ["Shyama's admission fee", 5000], [at(6, 11)]: ['A wheel broke in the flooded lane', 2500], [at(7, 20)]: ["Dida's cataract operation", 7000], [at(9, 8)]: ['Puja clothes for the house', 4000] };
const bills = d => [d && CAL[d][1] === 1 && ['Rent', Math.round(650 * cpi(d)) * 10], CAL[d][1] === 10 && ['School, light and medicine', Math.round(300 * cpi(d)) * 10], ONCE[d]].filter(Boolean);
const homeOf = d => food(d) + bills(d).reduce((a, b) => a + b[1], 0);

// hr: people an hour on a plain day. dow: Sunday to Saturday. m: the month. going: puchkas the stall next door gives for ₹20. fee: what the footpath costs a day.
const SPOTS = {
  para: { name: 'Your para', from: 0, hr: 20, going: 8, fee: 20, chew: 1.4, wet: 0.55, dow: [1.25, 1, 1, 1, 1, 1, 1.1], m: [1, 1, 1, 0.95, 0.9, 0.95, 0.95, 0.95, 1, 1.1, 1.05, 1.05] },
  college: { name: 'College Street', from: at(0, 12), hr: 28, going: 8, fee: 90, chew: 1.2, wet: 0.6, dow: [0.3, 1.05, 1.05, 1.05, 1.05, 1, 0.65], m: [1.1, 0.9, 1.15, 1, 0.45, 0.55, 1.05, 1.1, 1.15, 0.6, 1, 1] },
  victoria: { name: 'Victoria', from: at(0, 18), hr: 26, going: 5, fee: 250, chew: 1.6, wet: 0.85, dow: [1.6, 0.45, 0.45, 0.45, 0.45, 0.6, 1.25], m: [1.4, 1.2, 1, 0.75, 0.6, 0.6, 0.65, 0.75, 0.85, 1, 1.2, 1.5] },
  puja: { name: 'Pandal gate', from: at(9, 15), to: at(9, 21), hr: 80, going: 5, fee: 400, chew: 1.3, wet: 0.6, dow: [1, 1, 1, 1, 1, 1, 1], m: Array(12).fill(1) },
};
const openOn = (s, d) => d >= SPOTS[s].from && d <= (SPOTS[s].to ?? DAYS);
// from: the day it appears. cost: once. each: every day.
const UPS = {
  qr: { name: 'QR soundbox', from: at(0, 4), cost: 0, each: 4, text: 'Nobody hunts for change.' },
  mishti: { name: 'Mishti jol', from: at(0, 23), cost: 700, text: 'A sweet second pot. More people, more sugar.' },
  tarp: { name: 'Big umbrella', from: at(1, 1), cost: 1800, text: 'Rain costs you half as many people.' },
  montu: { name: 'Montu', from: at(1, 1), cost: 0, each: 203, text: 'Mashes the aloo and takes the money.' },
  second: { name: 'Second thela', from: at(2, 1), cost: 18000, text: 'Bishu runs it one lane over, on the minimum wage. He stays home when it would lose money.' },
  paper: { name: 'KMC certificate', from: at(6, 1), cost: 800, text: 'Cuts footpath payments by 70% and opens the bank loan.' },
};
const LOAN = { size: 15000, rate: 0.105 / 12, back: 0.07 / 12, emi: 1322, on: 5 }, MAHAJAN = { step: 5000, max: 25000, rate: 0.05 / 30 };

// The days that stand out. The dates, prices and rain are real; the crowds and the talk are the game's. [month, date, short tag, headline, what the paper says, times the plain crowd at the para, College Street and Victoria]
const BOOK = Object.fromEntries([
  [0, 1, 'New Yr', 'The first evening', 'Most stalls here give 4 for ₹10. Learn the rhythm first.', [1, 1, 1.6]],
  [0, 4, '', 'First Sunday', 'More people walk the para on Sundays, so there is more to fry. The soundbox man is here too: look under Money.'],
  [0, 12, '', 'College Street', 'You can take the thela there now. It is packed on weekdays and empty on Sundays.'],
  [0, 18, '', 'Winter sun at Victoria', 'You can stand outside the gate now. Weekends are huge, weekdays are quiet, and people there pay ₹20 for five.'],
  [0, 23, 'Puja', 'Saraswati Puja', 'Every student in the city is out in yellow. You can add a second pot of mishti jol.', [1.6, 1.5, 1.9]],
  [0, 26, '26 Jan', 'Republic Day', 'Offices and colleges are shut, and the maidan is full.', [1.2, 0.4, 1.8]],
  [1, 1, '', 'The first rent day', 'Gas is up ₹49.50 too. Montu is asking for work, and there are umbrellas to buy.'],
  [1, 14, '14 Feb', "Valentine's Day", 'Victoria will be full of couples sharing one plate.', [1.1, 1.1, 1.5]],
  [1, 15, 'Fast', 'Shivaratri', 'Half the para is fasting.', [0.7, 0.8, 0.8]],
  [1, 24, '', 'First rain of the year', 'It is only February, but shells go limp all the same.'],
  [2, 1, '', 'Gas up ₹144', 'A cylinder is now ₹1,988.50. A second thela is for sale two lanes away.'],
  [2, 3, 'Dol', 'Dol', 'Colour in the air, on the thela and in the tok jol.', [1.5, 0.3, 1.3]],
  [2, 4, 'Holi', 'Holi', 'Offices stay shut for one more day.', [1.2, 0.5, 1.3]],
  [2, 20, '', 'A big storm for March', 'Hold on to the canopy.'],
  [2, 21, 'Eid', 'Eid', 'New clothes, full pockets and hungry cousins.', [1.6, 0.8, 1.6]],
  [3, 1, '', 'Gas up another ₹220', 'The cylinder has gone up every month this year, and the dealer says May will be worse.'],
  [3, 9, '', 'Kalbaishakhi', 'The sky went black at four in the afternoon.'],
  [3, 15, 'Poila', 'Poila Boishakh', 'Bengali New Year. After all those sweets, everyone wants something jhal.', [1.6, 1.2, 1.6]],
  [3, 21, '', 'Potatoes at ₹6.20', 'Posta Bazar will not be this cheap again this year.'],
  [3, 30, '', 'The gas dealer is whispering', 'He says tomorrow will hurt. Today a cylinder still costs ₹2,208.50.'],
  [4, 1, '', 'Gas jumps ₹994 in one go', 'A cylinder is now ₹3,202.50. It is May Day, and the colleges are shutting for the summer.', [1.1, 0.3, 1.1]],
  [4, 9, 'Rabi', 'Rabindra Jayanti', 'Songs from every balcony, and people out to hear them.', [1.3, 0.6, 1.2]],
  [4, 27, 'Eid', 'Bakrid', 'A holiday, if the rain lets anyone out.', [1.2, 0.5, 1.4]],
  [5, 1, '', 'Gas at ₹3,256', 'It never gets dearer than this in 2026, but nobody knows that yet.'],
  [5, 19, '', 'The rains are here', 'Shells go limp overnight now, so fry what you can sell.'],
  [6, 1, '', 'KMC counts its hawkers', 'You are on the list, so you can buy the ₹800 certificate. It also opens the bank loan. Gas is down ₹174.'],
  [6, 11, '', 'Three days of flood', `${MM[at(6, 9)] + MM[at(6, 10)] + MM[at(6, 11)]} mm since Thursday, and a wheel has gone into a hole nobody could see.`],
  [6, 16, 'Rath', 'Rath Yatra', 'There is a fair on every other corner.', [1.5, 1, 1.1]],
  [6, 27, '', 'Potatoes slip', '₹9.40 a kilo at Posta, down a rupee in three days.'],
  [7, 1, '', 'Gas down ₹209', 'A cylinder is ₹2,873. Sugar has started to climb instead.'],
  [7, 15, '15 Aug', 'Independence Day', 'Flags, kites and wet shoes.', [1.2, 0.4, 1.6]],
  [7, 20, '', "Dida's eyes", 'The operation is today. She wants to know who will count the galla.'],
  [7, 28, 'Rakhi', 'Rakhi', 'Brothers are paying tonight.', [1.25, 1, 1.2]],
  [8, 1, '', 'Oil and sugar climb', 'Palm oil is on its way to its highest price of the year.'],
  [8, 4, 'Janma', 'Janmashtami', 'A holiday, and the end of a long wet week.', [1.15, 0.5, 1.2]],
  [8, 17, 'Kites', 'Vishwakarma Puja', 'Every roof has a kite and a loudspeaker.', [1.4, 1, 1.1]],
  [9, 1, '', 'Puja is two weeks away', 'The lanes are filling with shoppers, and Shyama wants new shoes.'],
  [9, 10, 'Devi', 'Mahalaya', 'The radio woke the whole lane at four this morning.', [1.3, 0.8, 1.2]],
  [9, 15, 'Puja', 'Chaturthi', `The pandal gate is open to you until Dashami, for ₹${SPOTS.puja.fee.toLocaleString('en-IN')} a night. The crowd there never stops.`, [1.4, 0.5, 1]],
  [9, 16, 'Puja', 'Panchami', 'The lights are on, and nobody is going home.', [1.6, 0.4, 1]],
  [9, 17, 'Puja', 'Shashthi', 'The first of the big nights.', [1.8, 0.2, 1]],
  [9, 18, 'Puja', 'Saptami', 'New shoes, sore feet, long lines.', [1.8, 0.2, 1]],
  [9, 19, 'Puja', 'Ashtami', 'The whole city is walking tonight.', [2.4, 0.2, 1.2]],
  [9, 20, 'Puja', 'Nabami', 'The last big night. Nobody wants it to end.', [2.4, 0.2, 1.2]],
  [9, 21, 'Puja', 'Dashami', 'Sindoor, tears and one more plate. Shubho Bijoya.', [1.6, 0.2, 1]],
  [9, 25, 'Lokkhi', 'Lakshmi Puja', 'She visits clean houses first, says Dida.', [1.1, 0.3, 1]],
  [10, 8, 'Kali', 'Kali Puja', 'Lamps on every ledge, and crackers until midnight.', [1.5, 0.3, 1.2]],
  [10, 11, 'Phonta', 'Bhai Phonta', 'Sisters cook all day, then everyone comes out for puchka.', [1.4, 0.4, 1.3]],
  [10, 19, '', 'A storm in November', 'Nobody dressed for this.'],
  [10, 20, '', 'The wettest day of 2026', 'In November, of all months. Everyone at Posta is talking about the potato fields.'],
  [10, 25, '', 'Potatoes jump at Posta', '₹13.60 a kilo. Six days ago it was ₹9.50.'],
  [11, 1, '', 'The last month', 'The shop is still empty. You looked.'],
  [11, 20, 'Cold', 'Monkey cap weather', '22 degrees, so naturally the city is dressed for snow.'],
  [11, 24, 'Eve', 'Christmas Eve', 'Fairy lights, plum cake, and people who want something jhal after it.', [1.2, 0.8, 1.8]],
  [11, 25, 'Xmas', 'Christmas', 'Victoria will not be this full again until next year.', [1.3, 0.3, 2.4]],
  [11, 31, 'Last', 'The last evening', 'Count the galla tonight, all of it.', [1.3, 0.6, 2.2]],
].map(([m, n, tag, head, text, x = [1, 1, 1]]) => [at(m, n), { tag, head, text, x: { para: x[0], college: x[1], victoria: x[2] } }]));

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sum = a => a.reduce((x, y) => x + y, 0);
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// d: today. m: its month. shells: what is still crisp from last night. lag, joy and knack: how slow, how well and how smoothly you have been serving.
const newYear = () => ({ v: 2, d: 0, m: 0, cash: CASH0, spot: 'para', n: 8, fry: 0, shells: 0, lag: 0.6, joy: 0.8, knack: 1, own: 0, took: 0, naam: { para: 2.5 }, rival: { para: 8, college: 8, victoria: 5, puja: 5 }, up: {}, store: {}, buy: {}, owe: 0, bank: 0, log: [], did: {} });
const naamAt = (S, s = S.spot) => S.naam[s] ?? 2 + 0.45 * (Math.max(...Object.values(S.naam)) - 2.5);
const kgPrice = (k, d, how) => { const b = BAZAAR[k]; return b.day[d] / (b.per || 1) * b[how] + b.add * (how === 'sack'); };
const packPrice = (k, d) => kgPrice(k, d, 'sack') * BAZAAR[k].kg;
const masala = d => 0.0014 * DAL[d] + 0.24 * cpi(d); // boiled chana, tamarind, roasted masala, lime and chilli
const uses = (S, k) => !BAZAAR[k].sweet || S.up.mishti;
const feeOf = (S, s = S.spot) => SPOTS[s].fee * (S.up.paper && !SPOTS[s].to ? 0.3 : 1); // the certificate covers footpaths, not the pandal

// Rupees a kilo today: the sacks you hold or are buying first, then the para shop for whatever is left to buy.
function perKg(S, k) {
  const b = BAZAAR[k], shop = kgPrice(k, S.d, 'shop'), n = S.buy[k] || 0, have = (S.store[k]?.q || 0) + n * b.kg, need = b.use * (b.sold ? wantedOf(S) : S.fry), t = Math.min(need, have);
  return t > 0 ? (((S.store[k]?.v || 0) + n * packPrice(k, S.d)) * t / have + (need - t) * shop) / need : shop;
}
const parts = S => [...Object.keys(BAZAAR).filter(k => uses(S, k)).map(k => [k, BAZAAR[k].use * perKg(S, k)]), ['masala', masala(S.d)]]; // what one puchka costs, item by item
const sacksCost = S => sum(Object.keys(S.buy).map(k => S.buy[k] * packPrice(k, S.d)));
const pull = (going, n, naam) => 2 / (1 + Math.exp((going / n - 1 - 0.1 * (naam - 2.5)) / 0.25)); // 1 means the usual crowd
const mood = (S, s) => { const [m, , w] = CAL[S.d], p = SPOTS[s]; return p.m[m] * p.dow[w] * (BOOK[S.d]?.x[s] ?? 1) * (wetOn(S.d) ? 1 - p.wet * (S.up.tarp ? 0.5 : 1) : 1); }; // the day's crowd against a plain one
const perHour = (S, s = S.spot, n = S.n) => SPOTS[s].hr * mood(S, s) * pull(S.rival[s], n, naamAt(S, s)) * (S.up.mishti ? 1.12 : 1);
const keeps = d => wetOn(d) ? 0.35 : d > at(5, 10) && d < at(9, 10) ? 0.6 : 0.85; // share of unsold shells still crisp the next evening
// How many an hour you can serve, going by how fast your hands have been lately.
const payTime = S => S.up.montu ? 0.25 : S.up.qr ? 0.5 : 1.3, FREE = d => d > 6 ? 0.45 : 0; // after the first week, people ask for a free one
const canServe = (S, n = S.n) => S.knack * PER * FRONT * (SHIFT + 2) / ((n + FREE(S.d)) * (SPOTS[S.spot].chew + S.lag) + 2 + payTime(S) + (S.up.montu ? 0 : 0.85 * n / BOWL * 3));
const served = S => Math.min(canServe(S), perHour(S) * Math.min(1, S.knack)); // people an hour, going by your last evenings: a few walk off even when you are quick
const wantedOf = S => Math.min(perHour(S), canServe(S) * 1.1) * HOURS * (S.n + FREE(S.d)); // shells that would sell tonight
const selling = S => Math.min(served(S) * HOURS, (S.fry + S.shells) / (S.n + FREE(S.d))); // plates tonight, if you keep up
const mine = S => PLATE - (S.n + FREE(S.d)) * sum(parts(S).map(p => p[1])) - LEAF; // what a plate leaves you
const helpers = S => sum(Object.keys(UPS).filter(k => S.up[k] && UPS[k].each).map(k => UPS[k].each));
const fixed = S => feeOf(S) + helpers(S) + (S.bank ? LOAN.emi / 30 : 0) + S.owe * MAHAJAN.rate + food(S.d) + 312 * cpi(S.d); // a day's share of everything, rent too

const goTo = (S, s) => { S.spot = s; S.n = S.rival[s]; }; // a new place starts at its going rate
const flip = (S, k) => { if (!(k in S.up)) S.cash -= UPS[k].cost; S.up[k] = S.up[k] ? 0 : 1; if (!uses(S, 'sugar')) delete S.buy.sugar; }; // adds a thing or puts it away. A 0 in S.up is already paid for, so it comes back free

// What the second thela brings in today: a para lane, a plain name, the going plate, at shop prices. No work, no wage.
function bishu(S) { const T = { ...S, n: S.rival.para, spot: 'para', store: {}, buy: {} }; return Math.max(0, Math.round(SPOTS.para.hr * mood(S, 'para') * HOURS * 0.74 * mine(T) - WAGE - SPOTS.para.fee)); }

// ---- the evening you play
function openShift(S, seed) {
  const sp = SPOTS[S.spot], r = rng(seed), due = [], A = perHour(S) / PER, n = Math.floor(A) + (r() < A % 1 ? 1 : 0), last = SHIFT - 9, had = Math.floor((S.fry + S.shells) / FOLD);
  for (let i = 0; i < n; i++) { // a steady trickle that bunches into waves
    const even = (i + r()) / n, wave = Math.round(even * 3) / 3;
    due.push({ t: i < 2 ? 0.6 + i * 1.4 : 1 + (even * 0.6 + wave * 0.4) * last, n: S.n, chew: sp.chew * (0.82 + r() * 0.36), sweet: !!S.up.mishti && r() < 0.36, fau: r() < FREE(S.d) });
  }
  due.sort((a, b) => a.t - b.t);
  return { S, d: S.d, r, due, t: 0, id: 0, stock: had, had, bowl: BOWL, mash: 0, pot: 0, front: Array(FRONT).fill(null), back: [], ev: [], chain: 0, best: 0, hand: 0, gave: 0, idle: 0, sold: 0, left: 0, long: 0, out: 0, joy: 0, came: n };
}
const say = (G, k, o) => G.ev.push({ k, ...o });

function give(G, i) {
  const c = G.front[i];
  if (!c || G.over || c.st === 'pay' || c.late || !c.n && c.st !== 'fau' || c.n === G.S.n && c.eat > 0) return false; // the plate is done, or not begun
  if (G.hand > 0) { G.next = i; return false; } // the hand is still busy, so remember the tap
  if (!G.stock) { say(G, 'none'); return false; }
  if (!G.bowl) { say(G, 'empty'); return false; }
  const early = c.eat > EARLY, wrong = !early && c.st !== 'fau' && c.sweet !== !!G.pot;
  G.hand = 0.15; G.stock--; G.bowl--; G.S.did.give = 1;
  if (early || wrong) { G.chain = 0; c.joy -= early ? 0.12 : 0.2; c.p -= 0.12; say(G, early ? 'early' : 'wrong', { c, i }); return true; }
  const quick = c.idle < QUICK; G.chain = quick ? G.chain + 1 : 0; G.best = Math.max(G.best, G.chain);
  G.gave++; G.idle += c.idle;
  c.joy = clamp(c.joy + (quick ? 0.05 : -0.03), 0, 1); c.p = Math.min(1, c.p + 0.3); c.eat = Math.max(0, c.eat) + c.chew; c.idle = 0;
  if (c.st === 'fau') { c.joy = Math.min(1, c.joy + 0.2); c.late = 1; G.S.did.fau = 1; } else c.n--;
  say(G, 'give', { c, i, quick, fau: c.st === 'fau' });
  return true;
}
function mash(G, dt) { // hold the bowl to mash more aloo
  if (G.over || G.bowl >= BOWL) { G.mash = 0; return; }
  if ((G.mash += dt) >= 0.85) { G.mash = 0; G.bowl = BOWL; G.S.did.mash = 1; say(G, 'mashed'); }
}
const swap = (G, p) => { if (G.S.up.mishti && !G.over && G.pot !== p) { G.pot = p; G.S.did.pot = 1; say(G, 'pot', { p }); } };

function step(G, dt) {
  if (G.over) return;
  const { S } = G; G.t += dt; G.hand -= dt;
  if (G.hand <= 0 && G.next != null) { const i = G.next; G.next = null; give(G, i); }
  if (S.up.montu && G.bowl < 7) { G.bowl = BOWL; say(G, 'mashed', { montu: 1 }); }
  while (G.due[0]?.t <= G.t) {
    const c = G.due.shift(); Object.assign(c, { id: ++G.id, p: 1, eat: 2, idle: 0, joy: 0.7, st: 'eat', born: G.t });
    if (G.back.length >= BACK) { G.long++; say(G, 'long', { c }); } else { G.back.push(c); say(G, 'come', { c }); }
  }
  for (const i of [1, 2, 0, 3]) if (!G.front[i] && G.back.length) { const c = G.front[i] = G.back.shift(); c.eat = Math.max(0.8, 2 - G.t + c.born); } // time to walk up
  const pay = payTime(S);
  G.back.forEach(c => { c.p -= dt / 24; });
  G.front.forEach((c, i) => {
    if (!c) return;
    if (c.eat > 0) { c.eat -= dt; if (c.eat > 0) return; }
    if (c.st === 'pay') { G.front[i] = null; G.sold++; G.joy += c.joy; S.did.sold = 1; say(G, 'sold', { c, i }); return; }
    c.idle += dt;
    if (c.late || !c.n && !c.fau || c.st === 'fau' && c.idle > 1.6) { c.st = 'pay'; c.eat = pay; say(G, 'pay', { c, i }); return; }
    if (!c.n) { if (c.st !== 'fau') { c.st = 'fau'; c.idle = 0; say(G, 'ask', { c, i }); } return; }
    if ((c.p -= dt / 9) <= 0) { G.front[i] = null; G.left++; G.chain = 0; say(G, 'left', { c, i }); }
  });
  if (!G.stock && !G.front.some(c => c && c.eat > 0) || G.t >= SHIFT) { // sold out, or closing time
    for (const c of G.front) if (c) { const more = Math.min(c.n, G.stock); if (c.n <= S.n / 2 || c.n < S.n && more === c.n) { G.sold++; G.joy += c.joy; G.stock -= more; } else if (!G.stock) G.out++; } // he finishes the plates he has begun
    if (!G.stock) G.out += G.back.length + G.due.length;
    G.over = 1; say(G, 'over');
  }
}

// A day you skip: the day's crowd, met with your usual hands. No dice.
function usual(S) {
  const each = S.n + FREE(S.d), had = (S.fry + S.shells) / FOLD, came = perHour(S) / PER, able = served(S) / PER, sold = Math.min(able, had / each);
  return { sold, came, out: able - sold, left: came - able, long: 0, best: 0, gave: 0, had, stock: had - sold * each, joy: sold * S.joy };
}

// ---- the day's accounts
// Closes one day and moves S on to the next. Returns the ledger, which test.js checks against the change in cash.
function closeDay(S, G) {
  const d = S.d, going = S.rival[S.spot], cash0 = S.cash, stock0 = sum(Object.values(S.store).map(s => s.v));
  const met = G.sold + G.left + G.long, share = met ? G.sold / met : 1;
  const L = { d, spot: S.spot, n: S.n, going, naam: naamAt(S), share, best: G.best, plates: Math.round(G.sold * FOLD), short: Math.round(G.out * share * FOLD), crowd: G.came * FOLD, can: canServe(S) * HOURS };
  const eaten = (G.had - G.stock) * FOLD, left = S.fry + S.shells - eaten; S.shells = Math.floor(left * keeps(d)); L.kept = S.shells; L.stale = Math.round(left - S.shells); L.fried = S.fry;
  // sacks bought today go into the store first, at the price paid for them
  L.sacks = 0; // L.extra is what the para shop took over Posta, and L.jan is the same goods at 1 January's prices
  for (const k in S.buy) if (S.buy[k] && uses(S, k)) { const p = packPrice(k, d) * S.buy[k], s = S.store[k] ??= { q: 0, v: 0 }; s.q += S.buy[k] * BAZAAR[k].kg; s.v += p; L.sacks += p; }
  S.buy = {}; L.goods = {}; L.jan = 0; L.shop = 0; L.extra = 0;
  for (const k in BAZAAR) if (uses(S, k)) {
    const b = BAZAAR[k], need = b.use * (b.sold ? eaten : S.fry), s = S.store[k] ??= { q: 0, v: 0 }, t = Math.min(need, s.q), all = s.q - t < 0.01, from = all ? s.v : s.v * t / s.q, shop = (need - t) * kgPrice(k, d, 'shop');
    s.q = all ? 0 : s.q - t; s.v -= from; if (k === 'aloo') s.q *= d > at(3, 1) && d < at(9, 1) ? 0.995 : 0.997; // potatoes sprout and rot
    L.goods[k] = from + shop; L.shop += shop; L.extra += (need - t) * (kgPrice(k, d, 'shop') - kgPrice(k, d, 'sack')); L.jan += (from + shop) * kgPrice(k, 0, 'shop') / kgPrice(k, d, 'shop');
  }
  L.goods.masala = eaten * masala(d); L.goods.leaf = L.plates * LEAF * cpi(d); L.shop += L.goods.masala + L.goods.leaf; L.jan += eaten * masala(0) + L.plates * LEAF;
  L.sales = L.plates * PLATE; L.cost = sum(Object.values(L.goods)); L.fee = feeOf(S); L.help = S.up.montu ? UPS.montu.each : 0; L.qr = S.up.qr ? UPS.qr.each - (S.bank ? 3 : 0) : 0; // the loan scheme pays back up to ₹100 a month on digital payments
  L.two = S.up.second ? bishu(S) : 0; L.food = food(d); L.home = homeOf(d);
  const emi = S.bank && CAL[d][1] === LOAN.on, paid = emi ? Math.min(S.bank, LOAN.emi - S.bank * LOAN.rate) : 0; L.interest = S.owe * MAHAJAN.rate + (emi ? S.bank * (LOAN.rate - LOAN.back) : 0); S.bank -= paid; if (S.bank < 1) S.bank = 0; L.repaid = paid;
  L.earned = L.sales - L.cost - L.fee - L.help - L.qr + L.two - L.interest; L.net = L.earned - L.home;
  S.cash += L.sales - L.sacks - L.shop - L.fee - L.help - L.qr + L.two - L.interest - paid - L.home; L.cash = S.cash - cash0; L.stock = sum(Object.values(S.store).map(s => s.v)) - stock0; L.lent = 0;
  while (S.cash < 0 && S.owe < MAHAJAN.max) { S.cash += MAHAJAN.step; S.owe += MAHAJAN.step; L.lent += MAHAJAN.step; }
  // your name, and what the stall next door does about you every Sunday night
  const joy = G.sold ? G.joy / G.sold : 0.5; const up = clamp((joy - 0.62) * 1.2 - (1 - share) * 0.4, -0.5, 0.45); S.naam[S.spot] = clamp(L.naam + up * (up > 0 ? 0.05 * (5.4 - L.naam) : 0.12), 1, 5); L.now = S.naam[S.spot]; // the last stars come slowly
  if (CAL[d][2] === 0) for (const s of ['para', 'college', 'victoria']) { const usual = s === 'victoria' ? 5 : d < at(4, 1) ? 8 : 7, aim = s === S.spot && S.n > usual ? S.n : usual; S.rival[s] += clamp(aim - S.rival[s], -1, 1); } // he matches you if you give more
  if (G.gave) { const can = canServe(S) / S.knack / PER; if (!G.out) S.knack = clamp(S.knack + 0.4 * Math.min(1, G.came / can) * (G.sold / Math.min(G.came, can) - S.knack), 0.4, 1.1); S.lag = clamp(S.lag * 0.6 + G.idle / G.gave * 0.4, 0.1, 2.5); S.joy = S.joy * 0.6 + joy * 0.4; } // your hands, for the planning page and the days you skip
  S.log.push({ d, spot: S.spot, plates: L.plates, earned: Math.round(L.earned), net: Math.round(L.net), cost: Math.round(L.cost), jan: Math.round(L.jan) }); S.d++; S.m = CAL[Math.min(S.d, DAYS - 1)][0]; S.own = 0;
  if (S.cash < 0) S.over = 'bust'; else if (S.d === DAYS) S.over = S.cash - S.owe - S.bank >= GOAL ? 'shop' : 'short'; else if (!openOn(S.spot, S.d)) goTo(S, 'para');
  return L;
}
const nextStop = d => { do d++; while (d < DAYS && CAL[d][2] && !BOOK[d]); return Math.min(d, DAYS); }; // where a skip ends: the next Sunday or a day that stands out
