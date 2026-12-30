const test = require("node:test");
const assert = require("node:assert");
const request = require("supertest");

process.env.JWT_SECRET = "test-secret";
process.env.DATABASE_URL = "sqlite::memory:";

const app = require("../src/app");
const { sequelize } = require("../src/models");
const { seedDemo, employerAccount, roles } = require("../scripts/seed-demo");

test.before(async () => {
  await sequelize.sync({ force: true });
});

test.after(async () => {
  await sequelize.close();
});

test("health endpoint", async () => {
  const response = await request(app).get("/health");
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: "ok" });
});

test("demo seed creates a company and varied roles without duplicates", async () => {
  await seedDemo();
  await seedDemo();

  const jobs = await request(app).get("/api/jobs");
  assert.equal(jobs.status, 200);
  assert.equal(jobs.body.length, roles.length);
  assert.deepEqual(new Set(jobs.body.map(job => job.type)), new Set(["full-time", "internship", "contract", "part-time"]));
  assert.ok(jobs.body.every(job => job.Employer.name === "Northstar Digital"));

  const login = await request(app).post("/api/auth/login").send({
    email: employerAccount.email,
    password: employerAccount.password,
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, "employer");
});

test("candidate can register and login", async () => {
  const registered = await request(app).post("/api/auth/register").send({
    name: "Candidate",
    email: "candidate@example.com",
    password: "password123",
    role: "candidate",
  });
  assert.equal(registered.status, 201);

  const loggedIn = await request(app).post("/api/auth/login").send({
    email: "candidate@example.com",
    password: "password123",
  });
  assert.equal(loggedIn.status, 200);
  assert.ok(loggedIn.body.token);
});
