const path = require("path");
const { Sequelize } = require("sequelize");

const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: process.env.DATABASE_URL === "sqlite::memory:"
    ? ":memory:"
    : process.env.DATABASE_URL
      ? path.resolve(process.env.DATABASE_URL.replace(/^sqlite:/, ""))
      : path.resolve("data/job-board.sqlite"),
  logging: false,
});

module.exports = sequelize;
