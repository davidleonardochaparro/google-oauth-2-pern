// Node modules
import express from "express";

// Controllers
import {
  googleAuth,
  googleAuthCallback,
  getUser,
  logout,
  refreshSession,
} from "../controllers/server.controllers.ts";

// Types
import type { Router } from "express";

const router: Router = express.Router();

router.get("/health", (req, res) => {
  res.status(200).json({
    message: "The server is up and running",
  });
});

router.get("/auth/google", googleAuth);

router.get("/auth/google/callback", googleAuthCallback);

router.get("/me", getUser);

router.post("/auth/logout", logout);

router.post("/auth/refresh", refreshSession);

export { router };
