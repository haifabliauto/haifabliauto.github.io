# חיפה בלי אוטו

בודקים כתובת בחיפה ורואים איך נראה שם היום-יום בלי אוטו: זמני נסיעה, קווים קרובים, שבת, סופר, בתי קפה ושיפועים. לכל כתובת יש **ציון תחב״צ** ו**ציון אורבניות** מ-1 עד 10.

*Haifa without a car: check any address for door-to-door transit times, nearby lines, Shabbat service and walkability. Everything is calculated in the browser; addresses are never sent anywhere.*

## How it works

- **Trip times:** the planned timetable of an ordinary Tuesday, Friday and Saturday, searched with a connection scan over a real street and stairs network. Each figure is the median of 13 departures across an hour.
- **Transit score:** [PTAL](https://content.tfl.gov.uk/connectivity-assessment-guide.pdf), Transport for London's measure, for weekdays 08:15 to 09:15. The Metronit counts as a bus, as bus rapid transit does in the UN's SDG 11.2.1. Trains, Carmelit and cable car are separate modes. One change: PTAL's walking limits (8 minutes to a bus, 12 to a train) are cliffs, so here a stop counts in full up to 6 (9) minutes and fades to nothing at 10 (15). Evening and Shabbat are shown but not scored.
- **Urbanity score:** the Walk Score method, with the 2011 weights as [reproduced by Kim & Jin (2023)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10001684/) and the distance curve of [Huang & Khalil (2022)](https://arxiv.org/html/2212.05192). Two changes: a small grocery is worth up to half a supermarket, and the better of the two counts; and bank, school and library get half their original weight, because the site is aimed at young adults. Weights: supermarket 22%, restaurants and bars 22%, cafes 15%, shops 15%, park and culture 7% each, and bank, school, and library or bookshop about 4% each. Nearly full points up to 5 minutes' walk, none after 30. Not an official Walk Score. Its road network penalty is left out: it would be 0 or 1% almost everywhere in Haifa.
- **Scale:** both scores are relative to Haifa, not to London or to Walk Score's 0 to 100. Of 400 sampled addresses, the one at the 5th percentile gets 2, the one at the 95th gets 10, and the rest fall on a straight line between them.
- **Slopes:** walking times in both scores follow Tobler's hiking function, averaged over both directions and scaled to PTAL's 4.8 km/h on the flat. Stairs are never faster than 35 m a minute.

## Limits

- Only known chains and shops of 400 m² or more count as supermarkets. Everything else sold as one on the map counts as a grocery.
- Planned times only: no delays or cancellations.
- Trip times ignore slopes. The two scores do include them.
- Only trips within Haifa, Nesher, Tirat Carmel and the nearby Krayot are calculated. Shared taxis are not always in the data, and weekend nights may have extra night lines.
- Heights are accurate to about 30 metres on the ground.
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
- `scripts/places.py`, `calib.js`, `rank.py`: places, heights and the comparison with 400 addresses, run by hand when the map data changes
- `scripts/verify*.py`, `dump.js`: compare the site's results with a separate calculation
- `data/fixes.json`: places missing from the map, added by hand
- `data/osm/`: OpenStreetMap extracts from December 2026

## Data

- Timetables: Israel Ministry of Transport, GTFS
- Streets, addresses and places: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- Heights: SRTM (NASA/USGS)

Not an official site.
