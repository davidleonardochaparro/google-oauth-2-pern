import "express-session";

declare module "express-session" {
  interface SessionData {
    state?: string;
    codeVerifier?: string;
    renewal?: {
      userId: number;
      refreshTokenHash: string;
      expiresAt: number;
    };
  }
}
