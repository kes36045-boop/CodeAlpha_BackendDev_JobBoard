require("dotenv").config();

const bcrypt = require("bcryptjs");
const { sequelize, User, Employer, Job } = require("../src/models");

const employerAccount = {
  name: "Jordan Lee",
  email: "demo.employer@northstar.example",
  password: "demo-password-123",
};

const company = {
  name: "Northstar Digital",
  description: "A fictional product studio building practical software for growing teams.",
  website: "https://northstar.example",
};

const roles = [
  {
    title: "Backend Engineer",
    description: "Build and maintain reliable APIs and data services. Experience with Node.js, SQL, and automated testing is helpful.",
    location: "Remote (US)",
    type: "full-time",
    salaryMin: 105000,
    salaryMax: 145000,
  },
  {
    title: "Frontend Developer",
    description: "Create accessible, responsive product experiences and collaborate with design and backend teammates.",
    location: "Austin, TX",
    type: "full-time",
    salaryMin: 90000,
    salaryMax: 125000,
  },
  {
    title: "QA Automation Analyst",
    description: "Design test plans, improve automated regression coverage, and help teams ship dependable releases.",
    location: "Remote (US)",
    type: "full-time",
    salaryMin: 78000,
    salaryMax: 105000,
  },
  {
    title: "Product Design Intern",
    description: "Support user research, wireframes, and prototype testing while learning from the product design team.",
    location: "Chicago, IL",
    type: "internship",
    salaryMin: 22,
    salaryMax: 30,
  },
  {
    title: "Technical Content Writer",
    description: "Create clear product guides, API examples, and onboarding materials for technical and non-technical readers.",
    location: "Remote",
    type: "contract",
    salaryMin: 45,
    salaryMax: 70,
  },
  {
    title: "Customer Success Associate",
    description: "Help customers onboard, answer product questions, and share feedback with the product team.",
    location: "Denver, CO",
    type: "part-time",
    salaryMin: 28,
    salaryMax: 38,
  },
];

async function seedDemo() {
  const transaction = await sequelize.transaction();
  try {
    const [user] = await User.findOrCreate({
      where: { email: employerAccount.email },
      defaults: {
        name: employerAccount.name,
        email: employerAccount.email,
        passwordHash: await bcrypt.hash(employerAccount.password, 10),
        role: "employer",
      },
      transaction,
    });

    if (user.role !== "employer") {
      throw new Error(`The demo email ${employerAccount.email} is already used by a non-employer account.`);
    }

    const [employer] = await Employer.findOrCreate({
      where: { userId: user.id },
      defaults: company,
      transaction,
    });

    for (const role of roles) {
      const [job, created] = await Job.findOrCreate({
        where: { employerId: employer.id, title: role.title },
        defaults: { ...role, employerId: employer.id, status: "published" },
        transaction,
      });
      if (!created) {
        await job.update({ ...role, status: "published" }, { transaction });
      }
    }

    await transaction.commit();
    console.log(`Seeded ${company.name} with ${roles.length} simulated roles.`);
    console.log(`Demo employer login: ${employerAccount.email} / ${employerAccount.password}`);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

if (require.main === module) {
  seedDemo()
    .catch(error => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { seedDemo, employerAccount, company, roles };
