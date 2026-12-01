// Node modules
import crypto from "crypto";
import { Auth } from "googleapis";

// Custom modules
import { googleAuthCreds } from "../config/index.ts";
import { createOAuth2Client } from "../libs/oauth2Client.ts";
import { common } from "../config/index.ts";

// Services
import { createTokens } from "../services/tokens.ts";
import { verifyToken } from "../services/tokens.ts";
import { createAccessToken } from "../services/tokens.ts";
import { verifyRefreshToken } from "../services/tokens.ts";

// Models
import { User } from "../schemas/user.model.ts";

// Types
import type { Request, Response } from "express";

export const googleAuth = async (req: Request, res: Response) => {
  const state = crypto.randomBytes(32).toString("hex");
  req.session.state = state;

  const oauth2Client = createOAuth2Client();

  const { codeVerifier, codeChallenge } =
    await oauth2Client.generateCodeVerifierAsync();
  if (!codeChallenge) return res.sendStatus(500);
  req.session.codeVerifier = codeVerifier;

  const authorizationUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: googleAuthCreds.SCOPES,
    include_granted_scopes: true,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: Auth.CodeChallengeMethod.S256,
  });

  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  res.redirect(authorizationUrl);
};

export const googleAuthCallback = async (req: Request, res: Response) => {
  const query = req.query;

  // Handle case when state isn't match
  if (!req.session.state || query.state !== req.session.state) {
    return res
      .status(400)
      .send({ message: "State mismatch. Possible CSRF attack" });
  }

  const codeVerifier = req.session.codeVerifier;
  delete req.session.state;
  delete req.session.codeVerifier;

  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  if ("error" in query) {
    if (query.error === "access_denied") {
      return res.redirect(
        303,
        `${common.CLIENT_URL}/auth/login?notice=google-canceled`,
      );
    }

    return res.sendStatus(400);
  }

  const code = query.code;
  if (typeof code !== "string" || !code || !codeVerifier) {
    return res.status(400).send("Please start Google sign-in again.");
  }

  // Exchange the authorization code and fetch the user's profile
  // Any failure here (network error, invalid/expired code, revoked consent)
  // must be reported to the client instead of crashing the handler.
  let claims: Auth.TokenPayload | undefined;

  try {
    const oauth2Client = createOAuth2Client();
    const { tokens } = await oauth2Client.getToken({ code, codeVerifier });
    if (!tokens.id_token) return res.sendStatus(401);

    const ticket = await oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: googleAuthCreds.CLIENT_ID,
    });
    claims = ticket.getPayload();
  } catch (err) {
    console.error(
      "Google sign-in failed",
      err instanceof Error ? err.name : "Unknown error",
    );
    return res.sendStatus(502);
  }

  if (!claims?.sub) return res.sendStatus(401);

  const email = claims.email?.trim();
  if (!email || claims.email_verified !== true) {
    return res
      .status(403)
      .send("Google sign-in requires a verified email address.");
  }

  const googleSub = claims.sub;
  const firstName = claims.given_name?.trim();
  const lastName = claims.family_name?.trim();
  const photo = claims.picture?.trim();

  const profile = {
    email,
    ...(firstName ? { firstName } : {}),
    ...(lastName ? { lastName } : {}),
    ...(photo ? { photo } : {}),
  };

  const [user, created] = await User.findOrCreate({
    where: { googleSub },
    defaults: {
      googleSub,
      firstName: "",
      lastName: "",
      photo: null,
      ...profile,
    },
  });

  if (!created) {
    await user.update(profile);
  }

  const userId = user.id;

  // Guard against issuing tokens without a resolved user id.
  if (!userId) {
    console.error("Unable to resolve user id for token creation");
    return res.sendStatus(500);
  }

  await new Promise<void>((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  const tokens = createTokens({ userId });
  const refreshLifetimeMs = Number(common.REFRESH_TOKEN_MAX_AGE);

  req.session.renewal = {
    userId,
    refreshTokenHash: crypto
      .createHash("sha256")
      .update(tokens.refresh_token)
      .digest("hex"),
    expiresAt: Date.now() + refreshLifetimeMs,
  };

  req.session.cookie.maxAge = refreshLifetimeMs;

  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  res.cookie("access_token", tokens.access_token, {
    ...common.AUTH_COOKIE_OPTIONS,
    maxAge: Number(common.ACCESS_TOKEN_MAX_AGE),
  });

  res.cookie("refresh_token", tokens.refresh_token, {
    ...common.AUTH_COOKIE_OPTIONS,
    maxAge: refreshLifetimeMs,
  });

  res.redirect(`${common.CLIENT_URL}/home`);
};

export const getUser = async (req: Request, res: Response) => {
  const accessToken: unknown = req.cookies.access_token;

  if (typeof accessToken !== "string" || accessToken.length === 0) {
    res.status(401).json({
      code: "AccessTokenError",
      message: "Access token is required",
    });
    return;
  }

  // Verify the access token. An invalid or expired token is a client.
  // Error (401), so it must not be allowed to bubble up as a 500.

  let userId: number;

  try {
    ({ userId } = verifyToken(accessToken) as { userId: number });
  } catch (err) {
    res.status(401).json({
      code: "AccessToken",
      message: "Access token is invalid or expired",
    });
    return;
  }

  try {
    const me = await User.findByPk(userId);
    res.json(me);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error(`Error getting current user with id: ${userId} ${reason}`);
    res.sendStatus(500);
  }
};

export const refreshSession = (req: Request, res: Response) => {
  res.set("Cache-Control", "no-store");

  if (req.get("origin") !== common.CLIENT_URL) {
    return res.sendStatus(403);
  }

  const token: unknown = req.cookies.refresh_token;
  const renewal = req.session.renewal;
  if (typeof token !== "string" || !renewal) {
    return res.sendStatus(401);
  }

  const maxAge = Math.min(
    Number(common.ACCESS_TOKEN_MAX_AGE),
    renewal.expiresAt - Date.now(),
  );
  if (!Number.isFinite(maxAge) || maxAge < 1_000) {
    return res.sendStatus(401);
  }

  const actualHash = crypto.createHash("sha256").update(token).digest();
  const savedHash = Buffer.from(renewal.refreshTokenHash, "hex");
  if (
    actualHash.length !== savedHash.length ||
    !crypto.timingSafeEqual(actualHash, savedHash)
  ) {
    return res.sendStatus(401);
  }

  try {
    if (verifyRefreshToken(token).userId !== renewal.userId) {
      return res.sendStatus(401);
    }
  } catch {
    return res.sendStatus(401);
  }

  const accessToken = createAccessToken({ userId: renewal.userId }, maxAge);
  res.cookie("access_token", accessToken, {
    ...common.AUTH_COOKIE_OPTIONS,
    maxAge,
  });

  return res.status(204).end();
};

export const logout = (req: Request, res: Response) => {
  if (req.get("origin") !== common.CLIENT_URL) {
    res.sendStatus(403);
    return;
  }

  req.session.destroy((err) => {
    if (err) {
      console.error("Could not destroy session", err);
      res.status(500).send("Could not log out. Please try again.");
      return;
    }

    const options = common.AUTH_COOKIE_OPTIONS;
    res.clearCookie("access_token", options);
    res.clearCookie("refresh_token", options);
    res.clearCookie("connect.sid", options);

    res.status(204).end();
  });
};
