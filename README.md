# EDMO 360 Campaign Planner

A campaign planner for a fictional university. A marketing user fills in an event brief, and the app turns it into a campaign that is ready to launch. The launch is simulated, and all data is fictional.

![Choosing the channels for a campaign](docs/plan.jpg)

## Try it

The live app: https://edmo-360-campaign-planner-pi.vercel.app

You don't need an account. Click a demo user on the login page:

- **Maya, Marketing:** can plan, edit, approve and launch campaigns.
- **Sam, Admissions advisor:** has no access, in the app and in the API.

## Setup

You need Node.js 22.12 or newer. You don't need a database or an API key.

```bash
git clone https://github.com/anjaliSilawat/edmo-360-campaign-planner.git
cd edmo-360-campaign-planner
npm install
cp backend/.env.example backend/.env
npm run dev
```

Open http://localhost:5173. The 107 tests run with `npm test`.

The texts come from templates. If you want an AI to write them, put a free [Gemini key](https://aistudio.google.com/api-keys) after `LLM_API_KEY=` in `backend/.env`.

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
SQL queries                             backend/src/models
    |
    v
PostgreSQL
```

Online, the app runs on Vercel with a Neon database. On a laptop, it uses PGlite, a Postgres that runs inside Node.

## Data model

| Table              | What is in it                                      |
| ------------------ | -------------------------------------------------- |
| `users`            | name, email, password hash, role                   |
| `campaigns`        | the brief, the status and who created it           |
| `campaign_options` | the recommended channels with their budgets        |
| `assets`           | ads, landing page and form, with their approval    |
| `audit_logs`       | every approval, edit and launch with user and time |

A user has many campaigns. A campaign has many options, assets and log rows.

## Key decisions

- **All rules are on the server**, so nobody can skip a step with Postman.
- **Templates first, AI second.** An AI text has to pass the same checks as a text from a person. If the AI fails, the template is used.
- **The AI never sees or changes a budget.**
- **The numbers have a source.** The cost per registration is from the reference guide. The character limits are from the help pages of [Google Ads](https://support.google.com/google-ads/answer/7684791), [LinkedIn](https://www.linkedin.com/help/linkedin/answer/a426534), [Meta](https://www.facebook.com/business/ads-guide/update/image/facebook-feed/link-clicks), [Mailchimp](https://mailchimp.com/help/best-practices-for-email-subject-lines/) and [Instagram](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media/). Only the limit for the text of an email is my own.
- **No sign-up page.** This is an internal tool. If people could register themselves, they could give themselves the marketing role.

![A draft with a problem can't be approved](docs/checks.jpg)

## What I would build next

1. A chat panel that does the same steps from one sentence, with a confirm button before every approval and launch.
2. A page for an admin to invite users and choose their role.
3. The real registrations after a launch, to compare them with the estimate.

## How I used AI

I built this project with Claude Code, one step at a time. Claude wrote most of the code, the tests and the first version of this README. I decided what to build and what to leave out, asked for simple code that I can explain, and tested the steps myself with Postman and in the browser.
