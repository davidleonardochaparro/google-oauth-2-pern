// Node modules
import { google } from "googleapis";

// Config
import { googleAuthCreds } from "../config/index.ts";

export function createOAuth2Client() {
  return new google.auth.OAuth2(
    googleAuthCreds.CLIENT_ID,
    googleAuthCreds.CLIENT_SECRET,
    googleAuthCreds.REDIRECT_URL,
  );
}
