/* Two scores, 1 to 10. Each part runs from worst (0) to best (10); the weights are a judgement call. */
const makeScore = (parts, city) => ({
  parts, // name: [value worth 0, value worth 10, weight]
  city,  // score percentiles 0..100 from 400 Haifa addresses
  of(m) {
    const got = {}; let raw = 0;
    for (const k in parts) { const [a, b, w] = parts[k]; got[k] = Math.max(0, Math.min(10, 10 * (m[k] - a) / (b - a))); raw += w * got[k]; }
    return { raw, n: Math.max(1, Math.round(raw)), parts: got, better: city.filter(c => c < raw).length };
  }
});
// public transport: minutes, except freq = frequent lines nearby; metro = walk to the nearest Metronit stop
const TRANSIT = makeScore({"day": [50, 20, 0.3], "eve": [60, 25, 0.15], "freq": [0, 10, 0.2], "shab": [110, 45, 0.25], "metro": [10, 5, 0.1]}, [0.0, 1.52, 1.63, 2.07, 2.58, 2.94, 3.0, 3.12, 3.27, 3.48, 3.62, 3.69, 3.73, 3.82, 3.85, 3.98, 4.03, 4.07, 4.15, 4.21, 4.27, 4.33, 4.38, 4.44, 4.48, 4.71, 4.77, 4.84, 4.93, 4.96, 5.01, 5.1, 5.17, 5.25, 5.31, 5.34, 5.37, 5.39, 5.43, 5.51, 5.54, 5.56, 5.62, 5.66, 5.68, 5.74, 5.76, 5.82, 5.86, 5.88, 5.92, 5.96, 5.99, 6.03, 6.1, 6.11, 6.12, 6.16, 6.17, 6.21, 6.26, 6.3, 6.31, 6.33, 6.37, 6.41, 6.44, 6.45, 6.48, 6.54, 6.59, 6.61, 6.69, 6.72, 6.74, 6.81, 6.84, 6.99, 7.05, 7.16, 7.35, 7.48, 7.58, 7.62, 7.74, 7.76, 7.88, 8.02, 8.16, 8.21, 8.31, 8.4, 8.63, 8.97, 9.03, 9.11, 9.15, 9.21, 9.29, 9.53, 9.8]);
// urbanity: life = square root of businesses on the street, not in malls; eat = square root of places to eat and drink, super/green/bike = minutes, climb = metres, svc = kinds of services
const URBANITY = makeScore({"life": [0, 6.32, 0.25], "super": [20, 3, 0.2], "climb": [35, 4, 0.2], "eat": [0, 5.48, 0.1], "svc": [0, 6, 0.1], "green": [12, 2, 0.1], "bike": [25, 4, 0.05]}, [0.12, 1.17, 1.44, 1.55, 1.76, 1.9, 2.06, 2.18, 2.29, 2.39, 2.58, 2.67, 2.75, 2.91, 3.08, 3.2, 3.29, 3.35, 3.39, 3.45, 3.49, 3.57, 3.65, 3.69, 3.81, 3.88, 3.97, 4.04, 4.14, 4.19, 4.26, 4.37, 4.42, 4.52, 4.57, 4.66, 4.72, 4.78, 4.83, 4.91, 5.02, 5.08, 5.11, 5.18, 5.28, 5.34, 5.39, 5.47, 5.54, 5.57, 5.58, 5.62, 5.68, 5.83, 5.88, 5.94, 5.99, 6.01, 6.06, 6.11, 6.17, 6.29, 6.3, 6.36, 6.4, 6.42, 6.46, 6.51, 6.59, 6.63, 6.67, 6.72, 6.78, 6.86, 6.92, 7.02, 7.04, 7.1, 7.15, 7.24, 7.41, 7.49, 7.54, 7.7, 7.76, 7.82, 7.89, 7.99, 8.13, 8.18, 8.24, 8.34, 8.5, 8.58, 8.64, 8.72, 8.85, 8.92, 8.98, 9.11, 9.24]);
