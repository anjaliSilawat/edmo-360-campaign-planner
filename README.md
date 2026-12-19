# EDMO 360 Campaign Planner

A campaign planner for a fictional university, Connected University. A marketing user fills in an event brief, and the app turns it into a campaign that is ready to launch. A person approves every step, and the server checks every rule.

![Choosing the channels for a campaign](docs/plan.jpg)

The launch is simulated. Nothing is really sent or paid, and all data is fictional.

## Try it

The live app: https://edmo-360-campaign-planner-pi.vercel.app

You don't need an account. The login page has a button for each demo user:

| User | Role               | What happens                                                                |
| ---- | ------------------ | --------------------------------------------------------------------------- |
| Maya | Marketing          | Can plan, edit, approve and launch campaigns                                |
| Sam  | Admissions advisor | Sees a "no access" page, and the API answers every planner request with 403 |

On the page for a new campaign, the button "Use an example" fills in the form.

## Setup

You need Node.js 22.12 or newer. You don't need to install a database, and you don't need an API key.

```bash
git clone https://github.com/anjaliSilawat/edmo-360-campaign-planner.git
cd edmo-360-campaign-planner
npm install
cp backend/.env.example backend/.env
npm run dev
```

Open http://localhost:5173. The tests run with `npm test`.

Everything you do is saved in the folder `backend/data`. To see the tables, run `npm run show-db` in a second terminal, also while the app is running. You can also send your own SQL: `npm run show-db "SELECT * FROM campaigns"`.

The texts come from templates. If you want an AI to write them, put a free [Gemini key](https://aistudio.google.com/api-keys) after `LLM_API_KEY=` in `backend/.env` and start the app again.

## How it works

| Step               | What the user does                                   | What the server makes sure                           |
| ------------------ | ---------------------------------------------------- | ---------------------------------------------------- |
| 1. Brief           | Fills in the event, audience, goal and budget        | Every field is filled in correctly                   |
| 2. Recommendations | Selects channels, changes budgets, approves the plan | There is a channel, and the plan is not over budget  |
| 3. Drafts          | Edits, regenerates or approves every draft           | Every change removes the old approval                |
| 4. Checks          | Fixes the problems shown on a draft                  | A draft with a problem can't be approved             |
| 5. Launch          | Confirms the launch                                  | Everything is approved, and the checks run once more |

These problems block an approval:

- A text is empty or too long for its channel, for example over 30 characters in a Google headline.
- A text promises admission, a job or another result.
- The registration form has no required checkbox for email consent.

The activity log saves every approval, edit and launch with the user, the time and what changed.

![A draft with a problem can't be approved](docs/checks.jpg)

## Architecture

```
Browser, React                          frontend/src
    |
    |   /api requests with a login cookie
    v
Login check, then role check            backend/src/middleware
    |
    v
Routes for every step                   backend/src/routes
    |        |
    |        +--> budget and checks     backend/src/utils
    |        +--> texts                 backend/src/generators
    v
All SQL queries                         backend/src/models
    |
    v
PostgreSQL
```

The same code runs on a laptop and online:

|                    | On a laptop                          | Online                                            |
| ------------------ | ------------------------------------ | ------------------------------------------------- |
| Screens            | Vite on port 5173                    | Static files on Vercel                            |
| Backend            | `backend/src/server.js` on port 4000 | One Vercel function, `api/index.js`               |
| Database           | PGlite, saved in `backend/data`      | Neon Postgres                                     |
| Tables, demo users | Created when the backend starts      | Created on every deployment by `npm run setup-db` |

Online, the app needs the environment variables `DATABASE_URL` and `JWT_SECRET`. `LLM_API_KEY` is optional there too.

## Data model

| Table              | What is in it                                              | Good to know                                      |
| ------------------ | ---------------------------------------------------------- | ------------------------------------------------- |
| `users`            | name, email, password hash, role                           | The role is `marketing` or `advisor`              |
| `campaigns`        | the brief, status, who created it                          | Status: `plan`, then `drafts`, then `launched`    |
| `campaign_options` | channel, audience, reason, budget, selected                | One row for every recommended channel             |
| `assets`           | type, channel, text as JSON, version, status, who wrote it | Ads, landing page and form. `draft` or `approved` |
| `audit_logs`       | user, action, what changed, time                           | Only new rows, nothing is changed or deleted      |

A user has many campaigns. A campaign has many options, assets and log rows.

Estimated registrations, totals and problems are not in the database. The server calculates them for every answer, so they are never out of date.

## Key decisions

- **All rules are on the server.** The screens only show what the server answers, so nobody can skip a step with Postman. The login and role checks are added once, before all planner routes, so no route can be forgotten.
- **Nothing happens twice.** One SQL query moves a campaign to the next status, and it only works if the old status is still there. Three fast clicks on "Launch" still launch one time.
- **Templates first, AI second.** Both have the same two functions, and [generators/index.js](backend/src/generators/index.js) chooses. An AI text has to pass the same checks as a text from a person. If it is missing, late or breaks a rule, the template is used for that text. If the AI is too busy (status 503), the app waits a moment and asks again, three times at most.
- **The AI can't do everything.** It never sees or changes a budget, and the registration form always comes from a template, because it must have the consent checkbox. A campaign needs two AI requests, plus one for every regenerate, because free plans allow only a few.
- **A promise is two words together.** "Guaranteed" or "admission" alone is fine, "guaranteed admission" is not. "Admission is not guaranteed" is allowed.
- **PGlite on a laptop.** It is a real Postgres that runs inside Node, so the same SQL works online and nobody has to install a database.
- **No sign-up page.** This is an internal tool. If people could register themselves, they could give themselves the marketing role.
- **No OTP by email.** Maya and Sam have made-up `example.edu` addresses, so nobody could receive the code.

## Channels and their numbers

The cost per registration is from the reference guide. Estimated registrations are the budget divided by this cost, rounded down. The character limits are from the help pages of each platform.

| Channel              | Cost | Character limits                                    | Source                                                                                                            |
| -------------------- | ---- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Google Search Ads    | $45  | Headlines 30, descriptions 90                       | [Google Ads](https://support.google.com/google-ads/answer/7684791)                                                |
| LinkedIn Ads         | $55  | Headline 70, text 150                               | [LinkedIn](https://www.linkedin.com/help/linkedin/answer/a426534)                                                 |
| Meta Ads             | $28  | Headline 27, text 150                               | [Meta](https://www.facebook.com/business/ads-guide/update/image/facebook-feed/link-clicks)                        |
| Retargeting          | $18  | Short headline 30, long headline 90, description 90 | [Google Ads](https://support.google.com/google-ads/answer/17090561)                                               |
| Email Marketing      | $2   | Subject 60, body 2,000 (my own limit)               | [Mailchimp](https://mailchimp.com/help/best-practices-for-email-subject-lines/)                                   |
| Organic Social Media | $0   | Post 2,200, always 15 registrations                 | [Instagram](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media/) |

LinkedIn is only recommended for working professionals and master's programs. For everyone else its share of the budget goes to Meta.

## Tests

`npm test` runs 107 tests without internet. The most important ones are about:

- **Checks:** character limits, promises and email consent.
- **Gates:** no approval with a problem, no launch before everything is approved, no second launch.
- **Roles:** Sam gets 403 and a visitor without a login gets 401.
- **AI:** a busy AI is asked again, and wrong, late or missing answers are replaced by templates.

## Known limits

- The check for promises is a list of words. It misses sentences like "Admission is certain", and it blocks a few harmless ones like "Guarantee your spot at our admissions webinar".
- The automatic tests use a fake AI. The real Gemini was only tried by hand, with three different campaigns.
- The brief can't be changed after it is sent. With a typing mistake, the campaign has to be created again.
- If the server stops while it writes the drafts, that campaign stays without drafts. It can't be launched and has to be created again.
- There is no limit for wrong passwords.
- `npm audit` shows warnings from Jest, which is only used for the tests. `npm audit --omit=dev` shows none.

## What I would build next

1. A chat panel that does the same steps from one sentence, with a confirm button before every approval and launch.
2. A page for an admin to invite users and choose their role. With real addresses, OTP by email would make sense too.
3. An AI that looks for promises after the word list, because a list can't know every sentence.
4. The real registrations after a launch, to compare them with the estimate and correct the cost per registration.

## How I used AI

I built this project with Claude Code, one step at a time: rules and tests, database and login, campaign API, AI texts, screens, deployment.

- Claude wrote most of the code, the tests and the first version of this README.
- I gave it the assignment, decided what to build and what to leave out, and asked for simple code that I can read and explain.
- I tested the steps myself, with Postman and in the browser.
- Claude also tested broken requests, many clicks at once and wrong AI answers, and it looked up the character limits in the help pages.

The AI that writes campaign texts inside the app is a different one. It is optional and only used when there is a key.
