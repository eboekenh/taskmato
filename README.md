# TaskMato

A Pomodoro timer that also breaks a big task into small steps with time estimates. Available in Turkish, English and German.

**Live demo:** https://taskmatoflow.netlify.app

## Why

A Pomodoro timer tells you how long to focus, but not where to start. TaskMato puts both on one page: enter a task that feels too big, get steps that fit into one session, and start the timer.

## Features

- Work sessions, short breaks and long breaks with adjustable lengths. Changing the work duration also adjusts the suggested breaks.
- The countdown is calculated from the end time, so it stays correct in a background tab and after a reload.
- Task breakdown with Gemini. Steps can be edited, checked off and exported as a text file.
- Daily report as a text file with completed sessions and steps.
- A short spoken message after a work session, which can be switched off.

## Use it with your own Gemini API key

The timer works without a key. The task breakdown and the spoken message need one:

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Paste it into the field above the to-do list and save it.

The key stays in your browser (`localStorage`) and is sent only to Google, in a request header. You can remove it at any time. Requests count towards your own Google account. Do not save a key on a shared computer.

## Limits

- Settings and the session count are stored in one browser. The task list is not kept after a reload.
- Time estimates come from a language model and are only a starting point.
- Push notifications at the end of a session work only in the mobile app version (Median and OneSignal), not in the browser.

## Run it locally

```bash
python3 -m http.server 4173
```

Then open http://127.0.0.1:4173. There is no build step.

## Tests

```bash
cd tests
npm install
npx playwright install chromium
npm test
```

The 11 browser tests cover the key handling, the task breakdown, error messages, the timer, translations, small screens and accessibility. Gemini is mocked, so no key is needed.

## Structure

| Path | Content |
|---|---|
| `index.html` | The whole app: markup, styles, translations and logic |
| `netlify/functions/` | Schedule and cancel push notifications for the mobile app |
| `tests/` | Playwright and axe-core tests |

Stack: HTML, JavaScript, Tailwind CSS, Gemini API (`gemini-3.6-flash`, `gemini-3.8-flash-tts`), Netlify Functions, Playwright.

## License

See [LICENSE](LICENSE).
