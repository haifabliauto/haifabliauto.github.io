/* Two scores, 1 to 10. Each part runs from worst (0) to best (10); the weights are a judgement call. */
const makeScore = (parts, city) => ({
  parts, // name: [value worth 0, value worth 10, weight]
  city,  // score percentiles 0..100 from 400 Haifa addresses
  of(m) {
    const got = {}; let raw = 0;
    for (const k in parts) { const [a, b, w] = parts[k]; got[k] = Math.max(0, Math.min(10, 10 * (m[k] - a) / (b - a))); raw += w * got[k]; }
    raw = Math.min(10, raw);
    return { raw, n: Math.max(1, Math.round(raw)), parts: got, better: city.filter(c => c < raw).length };
  }
});
// public transport: minutes, except freq = frequent lines nearby; metro is a bonus of up to 1 point
const TRANSIT = makeScore({"day": [50, 20, 0.35], "eve": [60, 25, 0.15], "freq": [0, 8, 0.25], "shab": [110, 45, 0.25], "metro": [10, 5, 0.1]}, [0.0, 1.72, 1.86, 2.31, 2.84, 3.21, 3.45, 3.54, 3.81, 3.89, 4.03, 4.09, 4.12, 4.28, 4.33, 4.36, 4.38, 4.4, 4.51, 4.6, 4.68, 4.76, 4.84, 4.92, 5.05, 5.22, 5.25, 5.32, 5.41, 5.46, 5.57, 5.65, 5.77, 5.91, 5.98, 6.04, 6.14, 6.15, 6.2, 6.23, 6.3, 6.35, 6.49, 6.53, 6.54, 6.6, 6.64, 6.72, 6.77, 6.83, 6.85, 6.87, 6.92, 6.95, 7.0, 7.02, 7.05, 7.09, 7.18, 7.21, 7.24, 7.29, 7.34, 7.39, 7.42, 7.43, 7.46, 7.49, 7.52, 7.55, 7.58, 7.6, 7.65, 7.75, 7.81, 7.88, 7.9, 8.03, 8.1, 8.27, 8.48, 8.67, 8.72, 8.84, 8.9, 8.99, 9.01, 9.08, 9.26, 9.32, 9.45, 9.59, 9.93, 10, 10, 10, 10, 10, 10, 10, 10]);
// urbanity: life = square root of businesses on the street, not in malls; eat = square root of places to eat and drink, super/green/bike = minutes, climb = metres, svc = kinds of services
const URBANITY = makeScore({"life": [0, 6.32, 0.25], "super": [20, 3, 0.2], "climb": [35, 4, 0.2], "eat": [0, 5.48, 0.1], "svc": [0, 6, 0.1], "green": [12, 2, 0.1], "bike": [25, 4, 0.05]}, [0.12, 1.17, 1.44, 1.55, 1.76, 1.9, 2.06, 2.18, 2.29, 2.39, 2.58, 2.67, 2.75, 2.91, 3.08, 3.2, 3.29, 3.35, 3.39, 3.45, 3.49, 3.57, 3.65, 3.69, 3.81, 3.88, 3.97, 4.04, 4.14, 4.19, 4.26, 4.37, 4.42, 4.52, 4.57, 4.66, 4.72, 4.78, 4.83, 4.91, 5.02, 5.08, 5.11, 5.18, 5.28, 5.34, 5.39, 5.47, 5.54, 5.57, 5.58, 5.62, 5.68, 5.83, 5.88, 5.94, 5.99, 6.01, 6.06, 6.11, 6.17, 6.29, 6.3, 6.36, 6.4, 6.42, 6.46, 6.51, 6.59, 6.63, 6.67, 6.72, 6.78, 6.86, 6.92, 7.02, 7.04, 7.1, 7.15, 7.24, 7.41, 7.49, 7.54, 7.7, 7.76, 7.82, 7.89, 7.99, 8.13, 8.18, 8.24, 8.34, 8.5, 8.58, 8.64, 8.72, 8.85, 8.92, 8.98, 9.11, 9.24]);
