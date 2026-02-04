const { Sequelize, DataTypes } = require("sequelize");
const path = require("path");


const storage =
  process.env.SQLITE_STORAGE ||
  path.join(__dirname, "database.sqlite");

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage,
  logging: false,
});

// Machine Model
const Machine = sequelize.define(
  "Machine",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    location: {
      type: DataTypes.STRING,
    },

    status: {
      type: DataTypes.ENUM(
        "ACTIVE",
        "UNDER_MAINTENANCE",
        "DOWN"
      ),
      defaultValue: "ACTIVE",
    },
  },
  {
    tableName: "machines",
  }
);

module.exports = { sequelize, Machine };
