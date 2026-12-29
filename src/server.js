const fs = require("fs");
const path = require("path");
const app = require("./app");
const { sequelize } = require("./models");

const port = process.env.PORT || 3000;

async function start() {
  fs.mkdirSync(path.resolve("data"), { recursive: true });
  await sequelize.sync();
  app.listen(port, () => console.log(`Job Board API listening on port ${port}`));
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
