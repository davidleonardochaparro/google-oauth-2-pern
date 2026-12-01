// Node modules
import { Sequelize, DataTypes } from "sequelize";

// Custom modules
import { dbCreds } from "./config/index.ts";

const db = new Sequelize(dbCreds.DB_URL, {
  logging: true,
});

export { db, Sequelize, DataTypes };
