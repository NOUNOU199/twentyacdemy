import { PrismaClient, Role, SubscriptionStatus } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { addDays, addMonths, subDays } from "date-fns";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.receipt.deleteMany();
  await prisma.teacherPayment.deleteMany();
  await prisma.teacherPayrollLine.deleteMany();
  await prisma.teacherPayrollPeriod.deleteMany();
  await prisma.sessionAttendance.deleteMany();
  await prisma.studentPayment.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.onlineRegistration.deleteMany();
  await prisma.classSchedule.deleteMany();
  await prisma.class.deleteMany();
  await prisma.module.deleteMany();
  await prisma.level.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.student.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("twentyacademy2026", 12);

  await prisma.user.createMany({
    data: [
      {
        name: "Administrateur",
        email: "admin@twentyacademy.local",
        passwordHash,
        role: Role.ADMIN,
      },
      {
        name: "Secretaire",
        email: "secretaire@twentyacademy.local",
        passwordHash,
        role: Role.SECRETAIRE,
      },
    ],
  });

  const [math, physics, english, arabic] = await Promise.all([
    prisma.module.create({ data: { name: "Mathematiques", color: "#4A9FD4" } }),
    prisma.module.create({ data: { name: "Physique - Chimie", color: "#F2A623" } }),
    prisma.module.create({ data: { name: "Anglais", color: "#0F7A5F" } }),
    prisma.module.create({ data: { name: "Arabe", color: "#6D5BD0" } }),
  ]);

  const [cem1, cem2, bac3] = await Promise.all([
    prisma.level.create({ data: { name: "1ere annee CEM", order: 1 } }),
    prisma.level.create({ data: { name: "2eme annee CEM", order: 2 } }),
    prisma.level.create({ data: { name: "3eme annee BAC", order: 12 } }),
  ]);

  const [minasri, dawdi, belkacem, saadi, nour] = await Promise.all([
    prisma.teacher.create({ data: { firstName: "Karim", lastName: "Minasri", phone: "0555000001" } }),
    prisma.teacher.create({ data: { firstName: "Samir", lastName: "Dawdi", phone: "0555000002" } }),
    prisma.teacher.create({ data: { firstName: "Nadia", lastName: "Belkacem", phone: "0555000003" } }),
    prisma.teacher.create({ data: { firstName: "Amel", lastName: "Saadi", phone: "0555000004" } }),
    prisma.teacher.create({ data: { firstName: "Yanis", lastName: "Nour", phone: "0555000005" } }),
  ]);

  const classes = await Promise.all([
    prisma.class.create({
      data: {
        moduleId: math.id,
        levelId: cem1.id,
        teacherId: minasri.id,
        monthlyStudentPrice: "2500",
        teacherRatePerStudent: "800",
      },
    }),
    prisma.class.create({
      data: {
        moduleId: math.id,
        levelId: cem1.id,
        teacherId: dawdi.id,
        monthlyStudentPrice: "2500",
        teacherRatePerStudent: "800",
      },
    }),
    prisma.class.create({
      data: {
        moduleId: math.id,
        levelId: bac3.id,
        teacherId: minasri.id,
        monthlyStudentPrice: "3500",
        teacherRatePerStudent: "1000",
        defaultSessionCount: 16,
      },
    }),
    prisma.class.create({
      data: {
        moduleId: physics.id,
        levelId: bac3.id,
        teacherId: belkacem.id,
        monthlyStudentPrice: "3500",
        teacherRatePerStudent: "1000",
        defaultSessionCount: 16,
      },
    }),
    prisma.class.create({
      data: {
        moduleId: english.id,
        levelId: cem2.id,
        teacherId: saadi.id,
        monthlyStudentPrice: "2200",
        teacherRatePerStudent: "700",
      },
    }),
    prisma.class.create({
      data: {
        moduleId: arabic.id,
        levelId: cem1.id,
        teacherId: nour.id,
        monthlyStudentPrice: "2000",
        teacherRatePerStudent: "650",
      },
    }),
  ]);

  const studentsData = [
    ["Amira", "Benali", "2010-03-12", "1ere annee CEM", "Meriem Benali", "0555111101"],
    ["Yacine", "Kerroum", "2009-07-05", "3eme annee BAC", "Hakim Kerroum", "0555111102"],
    ["Rania", "Meziane", "2011-11-22", "2eme annee CEM", "Samia Meziane", "0555111103"],
    ["Ilyes", "Hadj", "2010-02-18", "1ere annee CEM", "Nassim Hadj", "0555111104"],
    ["Lina", "Boukari", "2008-06-09", "3eme annee BAC", "Nora Boukari", "0555111105"],
    ["Adem", "Saidi", "2012-01-15", "1ere annee CEM", "Mourad Saidi", "0555111106"],
  ];

  const students = await Promise.all(
    studentsData.map(([firstName, lastName, birthDate, schoolLevel, parentName, parentPhone]) =>
      prisma.student.create({
        data: {
          firstName,
          lastName,
          birthDate: new Date(birthDate),
          schoolLevel,
          parentName,
          parentPhone,
        },
      }),
    ),
  );

  const today = new Date();
  const subscriptionSeeds = [
    { student: students[0], classItem: classes[0], start: subDays(today, 10), end: addDays(today, 20), remaining: 9, total: 12, status: SubscriptionStatus.ACTIVE, amount: "2500" },
    { student: students[1], classItem: classes[3], start: subDays(today, 25), end: addDays(today, 3), remaining: 3, total: 16, status: SubscriptionStatus.EXPIRES_SOON, amount: "3500" },
    { student: students[2], classItem: classes[4], start: subDays(today, 45), end: subDays(today, 4), remaining: 0, total: 12, status: SubscriptionStatus.EXPIRED, amount: "2200" },
    { student: students[3], classItem: classes[1], start: today, end: addMonths(today, 1), remaining: 12, total: 12, status: SubscriptionStatus.ACTIVE, amount: "2500" },
    { student: students[4], classItem: classes[2], start: subDays(today, 5), end: addDays(today, 25), remaining: 14, total: 16, status: SubscriptionStatus.ACTIVE, amount: "3500" },
    { student: students[5], classItem: classes[5], start: subDays(today, 12), end: addDays(today, 18), remaining: 8, total: 12, status: SubscriptionStatus.ACTIVE, amount: "2000" },
  ];

  for (const seed of subscriptionSeeds) {
    const subscription = await prisma.subscription.create({
      data: {
        studentId: seed.student.id,
        classId: seed.classItem.id,
        startDate: seed.start,
        expirationDate: seed.end,
        totalSessions: seed.total,
        remainingSessions: seed.remaining,
        amountPaid: seed.amount,
        status: seed.status,
      },
    });

    await prisma.studentPayment.create({
      data: {
        studentId: seed.student.id,
        subscriptionId: subscription.id,
        amount: seed.amount,
      },
    });
  }

  await prisma.classSchedule.createMany({
    data: [
      {
        classId: classes[0].id,
        dayOfWeek: 1,
        startTime: "17:00",
        endTime: "18:30",
        room: "Salle 1",
      },
      {
        classId: classes[3].id,
        dayOfWeek: 2,
        startTime: "18:30",
        endTime: "20:00",
        room: "Salle 2",
      },
      {
        classId: classes[4].id,
        dayOfWeek: 4,
        startTime: "16:00",
        endTime: "17:30",
        room: "Salle 1",
      },
    ],
  });

  await prisma.onlineRegistration.createMany({
    data: [
      {
        firstName: "Sara",
        lastName: "Khaldi",
        birthDate: new Date("2011-04-19"),
        schoolLevel: "2eme annee CEM",
        requestedModules: [{ module: "Mathematiques" }, { module: "Anglais" }],
        parentName: "Amina Khaldi",
        parentPhone: "0555222201",
        parentEmail: "parent1@example.com",
      },
      {
        firstName: "Anes",
        lastName: "Rahal",
        birthDate: new Date("2008-12-01"),
        schoolLevel: "3eme annee BAC",
        requestedModules: [{ module: "Physique - Chimie" }],
        parentName: "Walid Rahal",
        parentPhone: "0555222202",
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
