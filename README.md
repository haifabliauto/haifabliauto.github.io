# חיפה בלי אוטו

בודקים כתובת בחיפה ורואים איך נראה שם היום-יום בלי אוטו: זמני נסיעה, קווים קרובים, שבת, סופר, בתי קפה ושיפועים. לכל כתובת יש **ציון תחב״צ** ו**ציון אורבניות** מ-1 עד 10.

*Haifa without a car: check any address for door-to-door transit times, nearby lines, Shabbat service and walkability. Everything is calculated in the browser; addresses are never sent anywhere.*

## How it works

- **Trip times:** the planned timetable of an ordinary Tuesday, Friday and Saturday, searched with a connection scan over a real street and stairs network. Each figure is the median of 13 departures across an hour.
- **Transit score:** weekday trips 30%, Shabbat 25%, frequent lines nearby 25%, evening 15%, a Metronit stop nearby 5%. Trips are measured to seven fixed places. A 10 is rare: about 1% of sampled addresses.
- **Urbanity score:** businesses on the street (not in malls) 25%, supermarket 15%, small grocery 5%, slope 20%, food and drink 10%, everyday services 10%, park, promenade or beach 10%, cycleway 5%.
- The weights are a judgement call, not an official index. They live in `site/score.js`.

## Limits

- Only known chains and shops of 400 m² or more count as supermarkets. Everything else sold as one on the map counts as a grocery.
- A small neighbourhood centre whose shops are not on the map counts as five businesses. That is an estimate.
- Planned times only: no delays or cancellations.
- Trip times ignore slopes. Only the urbanity score uses them.
- Places come from OpenStreetMap, so some are missing or out of date.
- The "higher than X% of addresses" figure comes from 400 sampled addresses measured in December 2026.

## Run it

```bash
python3 -m http.server 8000 --directory site
```

Refresh the timetable (GitHub does this every Monday):

```bash
python3 scripts/refresh.py
```

If the new timetable looks wrong, the refresh stops and the old one stays online.

## Files

- `site/`: the website, plain HTML and JavaScript with no build step
- `scripts/refresh.py`: weekly timetable update; `filter.py` and `build.py` do the work
- `scripts/urban.py`, `score.py`, `calib*.js`: places, heights and score scales, run by hand when the map data changes
- `scripts/verify*.py`, `dump.js`: compare the site's results with a separate calculation
- `data/fixes.json`: places missing from the map, added by hand
- `data/osm/`: OpenStreetMap extracts from December 2026

## Data

- Timetables: Israel Ministry of Transport, GTFS
- Streets, addresses and places: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- Heights: SRTM (NASA/USGS)

Not an official site.
