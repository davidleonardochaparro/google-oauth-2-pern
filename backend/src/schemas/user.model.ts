// Custom modules
import { db, DataTypes } from "../db.ts";

// Types
import { Model, type Optional } from "sequelize";

type UserAttributes = {
  id?: number;
  googleSub: string;
  firstName: string;
  lastName: string;
  email: string;
  photo: string | null;
};

type UserCreationAttributes = Optional<UserAttributes, "photo">;

interface UserInstance
  extends Model<UserAttributes, UserCreationAttributes>, UserAttributes {}

const User = db.define<UserInstance>(
  "user",
  {
    googleSub: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      field: "google_sub",
    },
    firstName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "first_name",
    },
    lastName: {
      type: DataTypes.STRING(100),
      allowNull: false,
      field: "last_name",
    },
    email: {
      type: DataTypes.STRING(254),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    photo: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "photo",
    },
  },
  {
    timestamps: true,
    tableName: "users",
  },
);

export { User };
