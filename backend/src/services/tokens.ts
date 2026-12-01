// Node modules
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

// Custom modules
import { common } from "../config/index.ts";

export function createAccessToken(
  payload: { userId: number },
  maxAgeMs = Number(common.ACCESS_TOKEN_MAX_AGE),
) {
  return jwt.sign(payload, common.ACCESS_TOKEN_SECRET, {
    expiresIn: Math.floor(maxAgeMs / 1_000),
  });
}

export const createTokens = (payload: { userId: number }) => {
  const access_token = createAccessToken(payload);

  const refresh_token = jwt.sign(payload, common.REFRESH_TOKEN_SECRET, {
    jwtid: randomUUID(),
    expiresIn: Number(common.REFRESH_TOKEN_MAX_AGE) / 1_000,
  });

  return { access_token, refresh_token };
};

export const verifyToken = (token: string) => {
  return jwt.verify(token, common.ACCESS_TOKEN_SECRET);
};

export function verifyRefreshToken(token: string): { userId: number } {
  const claims = jwt.verify(token, common.REFRESH_TOKEN_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof claims === "string" ||
    typeof claims.exp !== "number" ||
    typeof claims.userId !== "number" ||
    !Number.isSafeInteger(claims.userId) ||
    claims.userId < 1
  ) {
    throw new Error("Invalid refresh token.");
  }

  return { userId: claims.userId };
}
