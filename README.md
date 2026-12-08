# Rose SkyCast - Weather Forecast App

A weather app where you search for a city and see the current weather plus a 5-day forecast. Built with HTML, Tailwind CSS (CDN), custom CSS and vanilla JavaScript.

## Features

- Search any city
- "Use my location" button (browser permission needed)
- Temperature, feels like, humidity, wind, UV index, sunrise and sunset
- 5-day forecast with date, high/low temperature, wind and humidity, each shown with an icon
- °C / °F toggle (only for today's temperature)
- Recent searches saved in localStorage
- Background and icon change with the weather
- Alerts for extreme heat (above 40°C) and freezing temperatures (below 0°C)
- Error messages for empty or unknown cities
- Works on desktop, tablet and mobile

## APIs used

- [Open-Meteo Forecast API](https://open-meteo.com/) for weather
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) to convert a city name into coordinates

Neither needs an API key.

## How to run

1. Clone the repo
2. Open the folder in VS Code and use the Live Server extension, or run `python -m http.server 5500` and open `http://localhost:5500`

There's no `npm install` step. Location only works on localhost or HTTPS.

## Files

```
index.html   - page structure
styles.css   - glass look, weather themes, responsive styles
script.js    - API calls, rendering, events
```

## What I learned

- Using `fetch` with `async/await` and handling failed requests.
- Two chained API calls (city name -> coordinates -> weather)
- Saving and reading data with localStorage
- Using the Geolocation API and its error cases.

## Known limitations

- The forecast cards are always in Celsius; the toggle only changes today's temperature
- Search takes the first matching city, so common names (e.g. "Springfield") may pick the wrong one.

## Ideas to add later

- Hourly forecast
- Pick from several matching cities
- Remember the last unit chosen


## Author

**Roshani Singh** — Software Developer, Nagpur, India.

## Support

For questions or opportunities, email [roshanisingh2005@gmail.com](mailto:roshanisingh2005@gmail.com).