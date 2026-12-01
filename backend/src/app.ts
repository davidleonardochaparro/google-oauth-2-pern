// Node modules
import express from "express";
import cors from "cors";
import session from "express-session";
import connectSessionSequelize from "connect-session-sequelize";
import cookieParser from "cookie-parser";

// Custom modules
import { router } from "./routes/server.routes.ts";
import { common } from "./config/index.ts";
import { errorHandler } from "./middlewares/errorHandler.ts";
import { db } from "./db.ts";

const app = express();

const SequelizeStore = connectSessionSequelize(session.Store);
const sessionStore = new SequelizeStore({
  db,
  tableName: "auth_sessions",
});

const corsOptions = {
  origin: [common.CLIENT_URL],
  credentials: true,
};

app.disable("x-powered-by");

// Middlewares
app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());
app.use(
  session({
    store: sessionStore,
    secret: common.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: common.AUTH_COOKIE_OPTIONS,
  }),
);
app.use("/api/v1", router);
app.use(errorHandler);

export { app, db };
