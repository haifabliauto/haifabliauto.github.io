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
const TRANSIT = makeScore({"day": [50, 20, 0.3], "eve": [60, 25, 0.15], "freq": [0, 10, 0.25], "shab": [110, 45, 0.25], "metro": [10, 5, 0.05]}, [0.0, 1.57, 1.63, 2.07, 2.58, 2.94, 2.99, 3.14, 3.22, 3.48, 3.69, 3.77, 3.81, 3.84, 3.89, 4.0, 4.03, 4.07, 4.15, 4.27, 4.31, 4.35, 4.41, 4.48, 4.63, 4.76, 4.83, 4.92, 4.97, 5.03, 5.11, 5.18, 5.29, 5.37, 5.45, 5.51, 5.56, 5.58, 5.61, 5.62, 5.66, 5.77, 5.8, 5.84, 5.89, 5.91, 5.99, 6.01, 6.05, 6.11, 6.17, 6.19, 6.22, 6.26, 6.29, 6.32, 6.36, 6.41, 6.43, 6.45, 6.48, 6.52, 6.56, 6.6, 6.61, 6.66, 6.69, 6.7, 6.75, 6.78, 6.8, 6.82, 6.86, 6.94, 6.97, 7.02, 7.05, 7.09, 7.18, 7.3, 7.39, 7.52, 7.57, 7.6, 7.65, 7.74, 7.82, 8.05, 8.15, 8.18, 8.25, 8.47, 8.65, 8.87, 8.92, 9.01, 9.11, 9.2, 9.29, 9.51, 9.8]);
// urbanity: life = square root of businesses on the street, not in malls; eat = square root of places to eat and drink, super/mini/green/bike = minutes (mini = grocery, or the supermarket if closer), climb = metres, svc = kinds of services
const URBANITY = makeScore({"life": [0, 6.32, 0.25], "super": [20, 3, 0.15], "mini": [12, 2, 0.05], "climb": [35, 4, 0.2], "eat": [0, 5.48, 0.1], "svc": [0, 6, 0.1], "green": [12, 2, 0.1], "bike": [25, 4, 0.05]}, [0.12, 1.3, 1.49, 1.63, 1.74, 1.82, 1.96, 2.06, 2.23, 2.35, 2.49, 2.58, 2.65, 2.7, 2.9, 3.04, 3.09, 3.18, 3.25, 3.31, 3.37, 3.42, 3.45, 3.52, 3.58, 3.65, 3.76, 3.84, 3.89, 3.98, 4.03, 4.12, 4.16, 4.21, 4.28, 4.34, 4.43, 4.53, 4.56, 4.6, 4.65, 4.67, 4.76, 4.81, 4.87, 4.93, 5.03, 5.07, 5.15, 5.24, 5.3, 5.32, 5.39, 5.46, 5.52, 5.58, 5.69, 5.8, 5.87, 5.9, 5.95, 5.96, 6.06, 6.1, 6.16, 6.21, 6.23, 6.29, 6.31, 6.35, 6.39, 6.42, 6.5, 6.53, 6.54, 6.6, 6.7, 6.74, 6.81, 6.89, 6.97, 7.01, 7.12, 7.2, 7.34, 7.54, 7.66, 7.82, 7.92, 8.08, 8.13, 8.16, 8.24, 8.42, 8.49, 8.6, 8.74, 8.79, 8.84, 8.98, 9.16]);
