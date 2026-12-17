const { readdirSync, readFileSync, writeFileSync } = require('node:fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const s = readFileSync(inDir + '/' + name, 'latin1');
const n = s.length;

// Character-class flags: 1 = key body, 2 = email local, 4 = email domain, 8 = letter.
const cls = new Uint8Array(128);
for (let c = 48; c <= 57; c++) cls[c] = 7;
for (let c = 65; c <= 90; c++) cls[c] = 15;
for (let c = 97; c <= 122; c++) cls[c] = 15;
cls[95] = 3; // _
cls[45] = 7; // -
cls[46] = 6; // .
cls[37] = 2; // %
cls[43] = 2; // +

// Pass 1: API keys. Find each "k_" and check the prefix before it.
const kStart = [];
const kEnd = [];
let pos = 0;
for (;;) {
  const k = s.indexOf('k_', pos);
  if (k < 0) break;
  let start = -1;
  const prev = k > 0 ? s.charCodeAt(k - 1) : 0;
  if (prev === 115 || prev === 112) start = k - 1; // sk_ / pk_
  else if (prev === 102 && k > 1 && s.charCodeAt(k - 2) === 109) start = k - 2; // mfk_
  if (start < 0) { pos = k + 2; continue; }
  let end = k + 2;
  while (end < n) {
    const c = s.charCodeAt(end);
    if (c > 127 || !(cls[c] & 1)) break;
    end++;
  }
  if (end - (k + 2) >= 12) {
    kStart.push(start);
    kEnd.push(end);
    pos = end;
  } else {
    pos = k + 2;
  }
}

// Pass 2: emails on the original text, with key intervals as barriers
// (a "[KEY]" replacement breaks both the local part and the domain).
const eStart = [];
const eEnd = [];
let ki = 0; // first key that may still matter
let prevEnd = 0; // end of the previous email match
pos = 0;
for (;;) {
  const at = s.indexOf('@', pos);
  if (at < 0) break;
  while (ki < kStart.length && kEnd[ki] <= at) ki++;
  const limit = ki < kStart.length ? kStart[ki] : n;
  // Domain run after '@', stopping before the next key.
  let dEnd = at + 1;
  while (dEnd < limit) {
    const c = s.charCodeAt(dEnd);
    if (c > 127 || !(cls[c] & 4)) break;
    dEnd++;
  }
  // Rightmost dot with at least one domain char before it and at
  // least two letters after it; the match ends after those letters.
  let matchEnd = -1;
  let letters = 0;
  for (let i = dEnd - 1; i > at + 1; i--) {
    const c = s.charCodeAt(i);
    if (cls[c] & 8) letters++;
    else if (c === 46) {
      if (letters >= 2) { matchEnd = i + 1 + letters; break; }
      letters = 0;
    } else letters = 0;
  }
  if (matchEnd < 0) { pos = at + 1; continue; }
  // Local part: run of local chars left of '@', bounded by the
  // previous email match and the previous key.
  let bound = prevEnd;
  if (ki > 0 && kEnd[ki - 1] > bound) bound = kEnd[ki - 1];
  let start = at;
  while (start > bound) {
    const c = s.charCodeAt(start - 1);
    if (c > 127 || !(cls[c] & 2)) break;
    start--;
  }
  if (start === at) { pos = at + 1; continue; }
  eStart.push(start);
  eEnd.push(matchEnd);
  prevEnd = matchEnd;
  pos = matchEnd;
}

// Merge the disjoint, start-sorted key and email intervals.
let out = s;
if (kStart.length || eStart.length) {
  const parts = [];
  let a = 0, b = 0, last = 0;
  while (a < kStart.length || b < eStart.length) {
    if (b >= eStart.length || (a < kStart.length && kStart[a] < eStart[b])) {
      parts.push(s.slice(last, kStart[a]), '[KEY]');
      last = kEnd[a++];
    } else {
      parts.push(s.slice(last, eStart[b]), '[EMAIL]');
      last = eEnd[b++];
    }
  }
  parts.push(s.slice(last));
  out = parts.join('');
}

// Pass 3: card numbers.
out = out.replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');

writeFileSync(outDir + '/' + name.slice(0, name.length - 3) + '.out', out, 'latin1');
process.exit(0);
