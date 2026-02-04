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

// Maintenance Task Model
const MaintenanceTask = sequelize.define(
  "MaintenanceTask",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },

    machine_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },

    task_type: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    priority: {
      type: DataTypes.ENUM("LOW", "MEDIUM", "HIGH"),
      defaultValue: "MEDIUM",
    },

    due_date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },

    status: {
      type: DataTypes.ENUM(
        "SCHEDULED",
        "IN_PROGRESS",
        "COMPLETED"
      ),
      defaultValue: "SCHEDULED",
    },

    completed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    remarks: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: "maintenance_tasks",
  }
);

module.exports = { sequelize, MaintenanceTask };
