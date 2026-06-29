# My Bank Model

AI-powered customer churn prediction frontend. Static HTML/CSS/JS that calls a FastAPI backend serving a trained logistic regression model, and renders the result as a probability and confidence score.

**Live API endpoint used by this frontend:**
```
POST https://ml-model-api-creation.onrender.com/predict
```

## Project structure

```
my-bank-model/
├── index.html      # Markup, SEO meta, JSON-LD structured data
├── style.css       # Design system + components + responsive layout
├── script.js       # Form validation, fetch logic, UI interactions
├── assets/
│   └── favicon.svg
└── README.md
```

No build step, no dependencies, no frameworks. Open `index.html` in a browser, or deploy the folder as-is to GitHub Pages / Netlify / Vercel.

## Tech stack

- HTML5 (semantic, accessible)
- CSS3 (custom properties, Grid, Flexbox, fluid type)
- Vanilla JavaScript (ES6+, no libraries)

## Running locally

Any static file server works, for example:

```bash
npx serve .
```

or simply open `index.html` directly in a browser.

## API contract

The frontend sends a `POST` request to `/predict` with this JSON body:

```json
{
  "CreditScore": 650,
  "Geography": "France",
  "Gender": "Male",
  "Age": 35,
  "Tenure": 4,
  "Balance": 75000,
  "NumOfProducts": 2,
  "HasCrCard": 1,
  "IsActiveMember": 1,
  "EstimatedSalary": 58000
}
```

It expects a JSON response containing a churn probability between `0` and `1`. The frontend looks for the value under any of these keys, in order: `probability`, `churn_probability`, `Probability`, or `prediction`. An optional `confidence` field (also `0`–`1`) is used for the confidence bar; if omitted, the probability value is reused.

Example expected response:

```json
{
  "probability": 0.82,
  "confidence": 0.91
}
```

If your backend returns a different shape, update the `normalizePredictionResponse()` function in `script.js`.

## Error handling

The form handles, and gives the user a clear path forward for, each of:

- **Client-side validation** — required fields, numeric ranges, friendly inline messages.
- **Loading** — submit button shows a spinner and disables itself mid-request.
- **Network failure** — shown when `fetch` itself fails (offline, DNS, CORS).
- **Timeout** — requests are aborted after 15 seconds.
- **Non-2xx response** — surfaced with the HTTP status in the error message.
- **Unexpected response shape** — caught and surfaced rather than rendering `NaN%`.

A **Try again** button resubmits the last form values without retyping anything.

## Customizing

- **Colors / type / spacing** — all defined as CSS custom properties at the top of `style.css` under `:root`.
- **API endpoint** — `API_URL` constant at the top of `script.js`.
- **Timeout duration** — `REQUEST_TIMEOUT_MS` constant in `script.js`.

## Notes on data privacy

Form data is sent directly to the prediction endpoint for a single inference call. It is not stored, logged, or persisted by this frontend.

## License

MIT — use freely for your own ML demo or production deployment.
