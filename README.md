# Google Sign-In with the PERN Stack

Register or sign in with Google and see your verified email, name, and profile photo on a React profile card. This TypeScript app uses PostgreSQL, Express, React, and Node.js (PERN).

- **Account identity.** Express exchanges the authorization code using PKCE, verifies Google's OpenID Connect ID token, and matches returning users by their stable Google account ID (`sub`).
- **Browser sessions.** PostgreSQL stores the session, and HttpOnly cookies let the app renew access when a token expires. Users can sign in even when Google omits their name or photo.

## Run locally

The steps below use Node.js 24 with npm, a running PostgreSQL server, and a Google Cloud project.

### 1. Clone and install

```sh
git clone https://github.com/davidleonardochaparro/google-oauth-2-pern.git
cd google-oauth-2-pern
npm --prefix backend ci
npm --prefix frontend ci
```

### 2. Set up PostgreSQL and Google

- **PostgreSQL.** In `psql` or pgAdmin, run `CREATE DATABASE oauth_portal;` as the database user you plan to use for the app. The API creates the `users` and `auth_sessions` tables on first startup.
- **Google Cloud.** Configure the consent screen and audience in Google Auth Platform. Under **Clients**, create a **Web application** client. Add `http://localhost:4000/api/v1/auth/google/callback` under **Authorized redirect URIs** and copy the client ID and client secret. [Google's setup guide](https://developers.google.com/identity/protocols/oauth2/web-server#creatingcred)

### 3. Configure the backend

Create `backend/.env` and replace the PostgreSQL and Google placeholders with your own values. The token lifetimes below are in milliseconds and give you 15 minutes of access and 7 days of renewal.

```dotenv
NODE_ENV=development
PORT=4000
CLIENT_URL=http://localhost:5173
DB_URL=postgresql://DB_USER:DB_PASSWORD@localhost:5432/oauth_portal

GOOGLE_CLIENT_ID=YOUR_GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET=YOUR_GOOGLE_CLIENT_SECRET
GOOGLE_CLIENT_REDIRECT_URL=http://localhost:4000/api/v1/auth/google/callback

ACCESS_TOKEN_MAX_AGE=900000
REFRESH_TOKEN_MAX_AGE=604800000
```

Generate the three signing secrets once and paste the three output lines into the same `backend/.env` file. Git ignores this file.

```sh
node -e "for (const key of ['SESSION_SECRET', 'ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET']) console.log(key + '=' + require('node:crypto').randomBytes(32).toString('hex'))"
```

### 4. Start the app

From the repository root, run each command in a separate terminal.

| Service | Command | Local link |
| --- | --- | --- |
| Express API | `npm --prefix backend run dev` | [API health check](http://localhost:4000/api/v1/health) |
| React frontend | `npm --prefix frontend run dev -- --port 5173 --strictPort` | [Sign-in page](http://localhost:5173/auth/login) |

On the sign-in page, select **Sign up with Google** for both new and returning accounts. After you choose a Google account with a verified email, the app opens your profile at `/home`. Select **Log Out** on the card to return to the sign-in page.
