import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const prisma = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

async function main() {
  console.log("Seeding demo data...");

  const university = await prisma.university.upsert({
    where: { slug: "demo-university" },
    update: {},
    create: {
      name: "Demo University",
      slug: "demo-university",
      country: "Ethiopia",
      contactEmail: "support@demo-university.example",
    },
  });

  const department = await prisma.department.upsert({
    where: { universityId_name: { universityId: university.id, name: "Computer Science" } },
    update: {},
    create: { name: "Computer Science", universityId: university.id },
  });

  const passwordHash = await bcrypt.hash("Password123", 12);

  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@demo-university.example" },
    update: {},
    create: {
      name: "Sara Admin",
      email: "superadmin@demo-university.example",
      passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  await prisma.user.upsert({
    where: { email: "admin@demo-university.example" },
    update: {},
    create: {
      name: "Abel Registrar",
      email: "admin@demo-university.example",
      passwordHash,
      role: "ADMIN",
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@demo-university.example" },
    update: {},
    create: {
      name: "Hana Student",
      email: "student@demo-university.example",
      passwordHash,
      role: "STUDENT",
    },
  });

  await prisma.studentProfile.upsert({
    where: { userId: student.id },
    update: {},
    create: {
      userId: student.id,
      studentId: "DU-2026-0001",
      universityId: university.id,
      departmentId: department.id,
      program: "BSc Computer Science",
      yearLevel: 2,
    },
  });

  const existingConfig = await prisma.chatbotConfiguration.findFirst();
  if (!existingConfig) {
    await prisma.chatbotConfiguration.create({
      data: {
        welcomeMessage: "Hi! I'm UniAssist, your Demo University support assistant. How can I help?",
        contactEmail: university.contactEmail,
      },
    });
  }

  const categories = [
    { name: "Admissions & Registration", slug: "admissions" },
    { name: "Tuition & Financial Aid", slug: "tuition" },
    { name: "Academic Policies", slug: "academics" },
  ];

  const createdCategories = await Promise.all(
    categories.map((category, order) =>
      prisma.faqCategory.upsert({
        where: { slug: category.slug },
        update: {},
        create: { ...category, order },
      }),
    ),
  );

  const faqs = [
    {
      question: "How do I register for next semester's courses?",
      answer: "Log in to the student portal during the registration window listed on the academic calendar and select your courses. Contact your academic advisor if you need an override.",
      categoryId: createdCategories[0].id,
      keywords: ["registration", "courses", "semester"],
    },
    {
      question: "When are tuition payments due?",
      answer: "Tuition is due by the 15th of the first month of each semester. Late payments may incur a fee — check the Financial Aid Office for payment plans.",
      categoryId: createdCategories[1].id,
      keywords: ["tuition", "payment", "deadline"],
    },
    {
      question: "What GPA do I need to stay in good academic standing?",
      answer: "Students must maintain a cumulative GPA of 2.0 or higher. Falling below this threshold may result in academic probation.",
      categoryId: createdCategories[2].id,
      keywords: ["gpa", "probation", "academic standing"],
    },
  ];

  for (const faq of faqs) {
    const existing = await prisma.faq.findFirst({ where: { question: faq.question } });
    if (!existing) {
      await prisma.faq.create({
        data: { ...faq, status: "PUBLISHED", createdById: superAdmin.id, universityId: university.id },
      });
    }
  }

  const existingAnnouncement = await prisma.announcement.findFirst({ where: { title: "Welcome to UniAssist AI" } });
  if (!existingAnnouncement) {
    await prisma.announcement.create({
      data: {
        title: "Welcome to UniAssist AI",
        body: "Ask UniAssist anything about registration, tuition, or academic policies — available 24/7.",
        status: "PUBLISHED",
        createdById: superAdmin.id,
        universityId: university.id,
      },
    });
  }

  console.log("Seed complete. Demo accounts (password: Password123):");
  console.log("  Super admin: superadmin@demo-university.example");
  console.log("  Admin:       admin@demo-university.example");
  console.log("  Student:     student@demo-university.example");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
