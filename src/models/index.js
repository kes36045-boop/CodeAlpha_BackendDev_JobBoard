const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const User = sequelize.define("User", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM("candidate", "employer", "admin"), allowNull: false },
});

const Employer = sequelize.define("Employer", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  description: DataTypes.TEXT,
  website: DataTypes.STRING,
});

const Candidate = sequelize.define("Candidate", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  headline: DataTypes.STRING,
  skills: DataTypes.TEXT,
});

const Job = sequelize.define("Job", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  location: DataTypes.STRING,
  type: { type: DataTypes.ENUM("full-time", "part-time", "contract", "internship"), defaultValue: "full-time" },
  salaryMin: DataTypes.INTEGER,
  salaryMax: DataTypes.INTEGER,
  status: { type: DataTypes.ENUM("draft", "published", "closed"), defaultValue: "published" },
});

const Resume = sequelize.define("Resume", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  originalName: { type: DataTypes.STRING, allowNull: false },
  fileName: { type: DataTypes.STRING, allowNull: false },
  mimeType: { type: DataTypes.STRING, allowNull: false },
  size: { type: DataTypes.INTEGER, allowNull: false },
});

const Application = sequelize.define("Application", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  status: { type: DataTypes.ENUM("submitted", "reviewed", "interview", "offered", "rejected"), defaultValue: "submitted" },
  coverLetter: DataTypes.TEXT,
});

const Notification = sequelize.define("Notification", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  message: { type: DataTypes.STRING, allowNull: false },
  read: { type: DataTypes.BOOLEAN, defaultValue: false },
});

User.hasOne(Employer, { foreignKey: "userId", onDelete: "CASCADE" });
Employer.belongsTo(User, { foreignKey: "userId" });
User.hasOne(Candidate, { foreignKey: "userId", onDelete: "CASCADE" });
Candidate.belongsTo(User, { foreignKey: "userId" });
Employer.hasMany(Job, { foreignKey: "employerId", onDelete: "CASCADE" });
Job.belongsTo(Employer, { foreignKey: "employerId" });
Candidate.hasMany(Resume, { foreignKey: "candidateId", onDelete: "CASCADE" });
Resume.belongsTo(Candidate, { foreignKey: "candidateId" });
Candidate.hasMany(Application, { foreignKey: "candidateId", onDelete: "CASCADE" });
Application.belongsTo(Candidate, { foreignKey: "candidateId" });
Job.hasMany(Application, { foreignKey: "jobId", onDelete: "CASCADE" });
Application.belongsTo(Job, { foreignKey: "jobId" });
User.hasMany(Notification, { foreignKey: "userId", onDelete: "CASCADE" });
Notification.belongsTo(User, { foreignKey: "userId" });

module.exports = { sequelize, User, Employer, Candidate, Job, Resume, Application, Notification };
