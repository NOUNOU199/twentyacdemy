import {
  AttendanceStatus,
  OnlineRegistrationStatus,
  PaymentMethod,
  PayrollStatus,
  PrismaClient,
  Role,
  SubscriptionStatus,
} from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { addDays, addMonths, subDays } from "date-fns";

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  }),
});

const firstNames = [
  "Amira",
  "Yacine",
  "Rania",
  "Ilyes",
  "Lina",
  "Adem",
  "Sara",
  "Anes",
  "Nour",
  "Yasmine",
  "Mehdi",
  "Ines",
  "Aymen",
  "Malak",
  "Wassim",
  "Rim",
  "Oussama",
  "Aya",
  "Karim",
  "Meriem",
  "Hiba",
  "Nassim",
  "Dina",
  "Walid",
  "Selma",
  "Farah",
  "Rayane",
  "Imane",
  "Sofiane",
  "Lamis",
];

const lastNames = [
  "Benali",
  "Kerroum",
  "Meziane",
  "Hadj",
  "Boukari",
  "Saidi",
  "Khaldi",
  "Rahal",
  "Bennacer",
  "Touati",
  "Ait Ali",
  "Bouzid",
  "Mokhtari",
  "Ferhat",
  "Mansouri",
  "Zeroual",
  "Belkadi",
  "Hamdi",
  "Dahmani",
  "Brahimi",
  "Chettah",
  "Gacem",
  "Kaci",
  "Mokrani",
  "Taleb",
  "Sahraoui",
  "Amrani",
  "Belaid",
  "Cherif",
  "Allal",
];

const parentFirstNames = [
  "Meriem",
  "Hakim",
  "Samia",
  "Nassim",
  "Nora",
  "Mourad",
  "Amina",
  "Walid",
  "Kamel",
  "Fatiha",
  "Said",
  "Nadia",
];

const levelDefinitions = [
  { name: "1AP", order: 1, birthYear: 2019 },
  { name: "2AP", order: 2, birthYear: 2018 },
  { name: "3AP", order: 3, birthYear: 2017 },
  { name: "4AP", order: 4, birthYear: 2016 },
  { name: "5AP", order: 5, birthYear: 2015 },
  { name: "1AM", order: 6, birthYear: 2014 },
  { name: "2AM", order: 7, birthYear: 2013 },
  { name: "3AM", order: 8, birthYear: 2012 },
  { name: "4AM", order: 9, birthYear: 2011 },
  { name: "1ere Lycee", order: 10, birthYear: 2010 },
  { name: "2eme Lycee", order: 11, birthYear: 2009 },
  { name: "3eme Lycee BAC", order: 12, birthYear: 2008 },
];

const moduleDefinitions = [
  { name: "Mathematiques", color: "#4A9FD4" },
  { name: "Physique - Chimie", color: "#F2A623" },
  { name: "Anglais", color: "#0F7A5F" },
  { name: "Arabe", color: "#6D5BD0" },
  { name: "Francais", color: "#C93F3F" },
  { name: "Sciences naturelles", color: "#2F855A" },
  { name: "Informatique", color: "#0D1F3C" },
  { name: "Soroban", color: "#E879F9" },
];

const teacherDefinitions = [
  ["Karim", "Minasri", "0555000001", "karim.minasri@twentyacademy.local"],
  ["Samir", "Dawdi", "0555000002", "samir.dawdi@twentyacademy.local"],
  ["Nadia", "Belkacem", "0555000003", "nadia.belkacem@twentyacademy.local"],
  ["Amel", "Saadi", "0555000004", "amel.saadi@twentyacademy.local"],
  ["Yanis", "Nour", "0555000005", "yanis.nour@twentyacademy.local"],
  ["Rachid", "Bensalem", "0555000006", "rachid.bensalem@twentyacademy.local"],
  ["Souhila", "Djebar", "0555000007", "souhila.djebar@twentyacademy.local"],
  ["Mourad", "Haddad", "0555000008", "mourad.haddad@twentyacademy.local"],
  ["Leila", "Bekkouche", "0555000009", "leila.bekkouche@twentyacademy.local"],
  ["Fares", "Ziani", "0555000010", "fares.ziani@twentyacademy.local"],
];

function money(value: number) {
  return value.toFixed(2);
}

function dayDate(dayOffset: number) {
  const date = new Date();
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + dayOffset);
  return date;
}

function monthRange(year: number, month: number) {
  return {
    monthStart: new Date(year, month - 1, 1),
    monthEnd: new Date(year, month, 0, 23, 59, 59),
  };
}

function subscriptionStatus(expirationDate: Date, remainingSessions: number) {
  const today = new Date();
  const sevenDaysFromNow = addDays(today, 7);

  if (remainingSessions <= 0 || expirationDate < today) return SubscriptionStatus.EXPIRED;
  if (expirationDate <= sevenDaysFromNow || remainingSessions <= 2) {
    return SubscriptionStatus.EXPIRES_SOON;
  }

  return SubscriptionStatus.ACTIVE;
}

function birthDateForLevel(levelName: string, studentIndex: number) {
  const level = levelDefinitions.find((item) => item.name === levelName) ?? levelDefinitions[5];
  const month = studentIndex % 12;
  const day = (studentIndex % 24) + 1;
  return new Date(level.birthYear, month, day);
}

function classPriceForLevel(levelOrder: number, moduleName: string) {
  const basePrice = levelOrder <= 5 ? 1800 : levelOrder <= 9 ? 2400 : 3200;
  const moduleExtra = moduleName.includes("Physique") || moduleName.includes("Sciences") ? 400 : 0;
  const bacExtra = levelOrder >= 12 ? 500 : 0;
  return basePrice + moduleExtra + bacExtra;
}

function teacherRateForPrice(price: number) {
  return Math.round(price * 0.34);
}

async function clearDatabase() {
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
}

async function seedPayrollHistory(year: number, month: number) {
  const { monthStart, monthEnd } = monthRange(year, month);
  const teachers = await prisma.teacher.findMany({
    where: { isActive: true },
    include: {
      classes: {
        where: { isActive: true },
        include: {
          subscriptions: {
            where: {
              student: { isActive: true },
              status: { not: SubscriptionStatus.CANCELLED },
              startDate: { lte: monthEnd },
              expirationDate: { gte: monthStart },
            },
          },
        },
      },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  for (const [teacherIndex, teacher] of teachers.entries()) {
    const payrollLines = teacher.classes
      .map((classItem) => {
        const activeStudents = classItem.subscriptions.length;
        const ratePerStudent = Number(classItem.teacherRatePerStudent);
        const subtotal = activeStudents * ratePerStudent;
        return { classId: classItem.id, activeStudents, ratePerStudent, subtotal };
      })
      .filter((line) => line.activeStudents > 0);

    const grossDue = payrollLines.reduce((sum, line) => sum + line.subtotal, 0);
    if (grossDue <= 0) continue;

    const paymentRatio = (teacherIndex + month) % 4 === 0 ? 1 : (teacherIndex + month) % 3 === 0 ? 0.55 : 0;
    const amountPaid = Math.round(grossDue * paymentRatio);
    const status =
      amountPaid >= grossDue ? PayrollStatus.PAID : amountPaid > 0 ? PayrollStatus.PARTIAL : PayrollStatus.DRAFT;

    const period = await prisma.teacherPayrollPeriod.create({
      data: {
        teacherId: teacher.id,
        year,
        month,
        grossDue: money(grossDue),
        amountPaid: money(amountPaid),
        status,
        lockedAt: status === PayrollStatus.PAID ? new Date(year, month - 1, 27) : null,
      },
    });

    await prisma.teacherPayrollLine.createMany({
      data: payrollLines.map((line) => ({
        payrollPeriodId: period.id,
        classId: line.classId,
        activeStudents: line.activeStudents,
        ratePerStudent: money(line.ratePerStudent),
        subtotal: money(line.subtotal),
      })),
    });

    if (amountPaid > 0) {
      await prisma.teacherPayment.create({
        data: {
          teacherId: teacher.id,
          payrollPeriodId: period.id,
          amount: money(amountPaid),
          method: teacherIndex % 2 === 0 ? PaymentMethod.TRANSFER : PaymentMethod.CASH,
          paidAt: new Date(year, month - 1, 27),
          notes: status === PayrollStatus.PARTIAL ? "Avance mensuelle" : "Reglement mensuel complet",
        },
      });
    }
  }
}

async function main() {
  await clearDatabase();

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

  const modules = [];
  for (const moduleItem of moduleDefinitions) {
    modules.push(
      await prisma.module.create({
        data: moduleItem,
      }),
    );
  }

  const levels = [];
  for (const level of levelDefinitions) {
    levels.push(
      await prisma.level.create({
        data: {
          name: level.name,
          order: level.order,
        },
      }),
    );
  }

  const teachers = [];
  for (const [firstName, lastName, phone, email] of teacherDefinitions) {
    teachers.push(
      await prisma.teacher.create({
        data: {
          firstName,
          lastName,
          phone,
          email,
        },
      }),
    );
  }

  const primaryModules = ["Mathematiques", "Francais", "Arabe", "Anglais", "Soroban"];
  const middleModules = ["Mathematiques", "Physique - Chimie", "Anglais", "Arabe", "Francais", "Sciences naturelles"];
  const highModules = ["Mathematiques", "Physique - Chimie", "Sciences naturelles", "Anglais", "Francais", "Informatique"];

  const classes = [];
  let teacherCursor = 0;

  for (const level of levels) {
    const sourceModules =
      level.order <= 5 ? primaryModules : level.order <= 9 ? middleModules : highModules;
    const moduleCount = level.order >= 10 ? 4 : 3;

    for (const moduleName of sourceModules.slice(0, moduleCount)) {
      const moduleItem = modules.find((item) => item.name === moduleName);
      if (!moduleItem) continue;

      const teacher = teachers[teacherCursor % teachers.length];
      teacherCursor += 1;
      const monthlyStudentPrice = classPriceForLevel(level.order, moduleItem.name);

      classes.push(
        await prisma.class.create({
          data: {
            moduleId: moduleItem.id,
            levelId: level.id,
            teacherId: teacher.id,
            monthlyStudentPrice: money(monthlyStudentPrice),
            teacherRatePerStudent: money(teacherRateForPrice(monthlyStudentPrice)),
            defaultSessionCount: level.order >= 10 ? 16 : 12,
          },
          include: {
            module: true,
            level: true,
            teacher: true,
          },
        }),
      );
    }
  }

  const rooms = ["Salle 1", "Salle 2", "Salle 3", "Salle 4", "Salle BAC"];
  const timeSlots = [
    ["09:00", "10:30"],
    ["10:45", "12:15"],
    ["14:00", "15:30"],
    ["15:45", "17:15"],
    ["17:30", "19:00"],
    ["19:15", "20:45"],
  ];

  await prisma.classSchedule.createMany({
    data: classes.map((classItem, classIndex) => {
      const slot = timeSlots[classIndex % timeSlots.length];
      return {
        classId: classItem.id,
        dayOfWeek: (classIndex % 6) + 1,
        startTime: slot[0],
        endTime: slot[1],
        room: rooms[(classIndex + Math.floor(classIndex / timeSlots.length)) % rooms.length],
        notes: classIndex % 9 === 0 ? "Groupe renforce" : null,
      };
    }),
  });

  const students = [];

  for (let studentIndex = 0; studentIndex < 300; studentIndex += 1) {
    const firstName = firstNames[studentIndex % firstNames.length];
    const lastName = lastNames[(studentIndex * 7) % lastNames.length];
    const level = levelDefinitions[studentIndex % levelDefinitions.length];
    const parentName = `${parentFirstNames[studentIndex % parentFirstNames.length]} ${lastName}`;
    const phoneSuffix = String(220000 + studentIndex).padStart(6, "0");

    students.push(
      await prisma.student.create({
        data: {
          firstName,
          lastName: `${lastName} ${studentIndex + 1}`,
          birthDate: birthDateForLevel(level.name, studentIndex),
          schoolLevel: level.name,
          parentName,
          parentPhone: `0555${phoneSuffix}`,
          parentEmail: studentIndex % 4 === 0 ? `parent${studentIndex + 1}@example.com` : null,
          notes: studentIndex % 17 === 0 ? "Besoin de suivi rapproche." : null,
          isActive: studentIndex % 47 !== 0,
        },
      }),
    );
  }

  for (const [studentIndex, student] of students.entries()) {
    const matchingClasses = classes.filter((classItem) => classItem.level.name === student.schoolLevel);
    const enrollmentCount = studentIndex % 6 === 0 ? 3 : studentIndex % 3 === 0 ? 2 : 1;

    for (let enrollmentIndex = 0; enrollmentIndex < enrollmentCount; enrollmentIndex += 1) {
      const classItem = matchingClasses[(studentIndex + enrollmentIndex * 2) % matchingClasses.length];
      const startDate = subDays(new Date(), (studentIndex * 7 + enrollmentIndex * 13) % 88);
      const durationMonths = studentIndex % 7 === 0 ? 3 : studentIndex % 3 === 0 ? 2 : 1;
      const expirationDate = addMonths(startDate, durationMonths);
      const totalSessions = classItem.defaultSessionCount;
      const completedSessions = Math.min(totalSessions, (studentIndex + enrollmentIndex * 3) % 9);
      const presentSessions = Math.max(0, completedSessions - (studentIndex % 4 === 0 ? 1 : 0));
      const remainingSessions = Math.max(0, totalSessions - presentSessions);
      const status = student.isActive
        ? subscriptionStatus(expirationDate, remainingSessions)
        : SubscriptionStatus.CANCELLED;

      const subscription = await prisma.subscription.create({
        data: {
          studentId: student.id,
          classId: classItem.id,
          startDate,
          expirationDate,
          durationMonths,
          totalSessions,
          remainingSessions: status === SubscriptionStatus.CANCELLED ? 0 : remainingSessions,
          amountPaid: money(Number(classItem.monthlyStudentPrice) * durationMonths),
          status,
        },
      });

      await prisma.studentPayment.create({
        data: {
          studentId: student.id,
          subscriptionId: subscription.id,
          amount: money(Number(classItem.monthlyStudentPrice) * durationMonths),
          method:
            studentIndex % 5 === 0
              ? PaymentMethod.TRANSFER
              : studentIndex % 7 === 0
                ? PaymentMethod.CHECK
                : PaymentMethod.CASH,
          paidAt: startDate,
          reference: `RC-${String(studentIndex + 1).padStart(4, "0")}-${enrollmentIndex + 1}`,
        },
      });

      await prisma.receipt.create({
        data: {
          studentId: student.id,
          subscriptionId: subscription.id,
          amount: money(Number(classItem.monthlyStudentPrice) * durationMonths),
          issuedAt: startDate,
          signedBy: "Secretaire",
        },
      });

      for (let sessionIndex = 0; sessionIndex < completedSessions; sessionIndex += 1) {
        const statusForSession =
          sessionIndex === completedSessions - 1 && studentIndex % 4 === 0
            ? AttendanceStatus.ABSENT
            : AttendanceStatus.PRESENT;

        await prisma.sessionAttendance.create({
          data: {
            studentId: student.id,
            subscriptionId: subscription.id,
            sessionDate: dayDate(-28 + sessionIndex * 4 + (studentIndex % 3)),
            attendedAt: dayDate(-28 + sessionIndex * 4 + (studentIndex % 3)),
            status: statusForSession,
            notes: statusForSession === AttendanceStatus.ABSENT ? "Absence signalee par le parent." : null,
          },
        });
      }
    }
  }

  const pendingModules = [
    [{ module: "Mathematiques" }, { module: "Anglais" }],
    [{ module: "Physique - Chimie" }],
    [{ module: "Soroban" }],
    [{ module: "Francais" }, { module: "Arabe" }],
  ];

  await prisma.onlineRegistration.createMany({
    data: Array.from({ length: 24 }, (_, registrationIndex) => {
      const level = levelDefinitions[(registrationIndex * 3) % levelDefinitions.length];
      const lastName = lastNames[(registrationIndex * 5) % lastNames.length];
      return {
        firstName: firstNames[(registrationIndex * 2) % firstNames.length],
        lastName: `${lastName} Web ${registrationIndex + 1}`,
        birthDate: birthDateForLevel(level.name, registrationIndex),
        schoolLevel: level.name,
        requestedModules: pendingModules[registrationIndex % pendingModules.length],
        parentName: `${parentFirstNames[registrationIndex % parentFirstNames.length]} ${lastName}`,
        parentPhone: `0555222${String(200 + registrationIndex).padStart(3, "0")}`,
        parentEmail: registrationIndex % 2 === 0 ? `online${registrationIndex + 1}@example.com` : null,
        message: registrationIndex % 4 === 0 ? "Disponible uniquement le soir." : null,
        status:
          registrationIndex % 9 === 0
            ? OnlineRegistrationStatus.REFUSEE
            : registrationIndex % 7 === 0
              ? OnlineRegistrationStatus.VALIDEE
              : OnlineRegistrationStatus.EN_ATTENTE,
      };
    }),
  });

  const now = new Date();
  const payrollMonths = [
    { year: now.getFullYear(), month: now.getMonth() + 1 },
    { year: now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(), month: now.getMonth() === 0 ? 12 : now.getMonth() },
    { year: now.getMonth() <= 1 ? now.getFullYear() - 1 : now.getFullYear(), month: now.getMonth() <= 1 ? 11 + now.getMonth() : now.getMonth() - 1 },
    { year: now.getMonth() <= 2 ? now.getFullYear() - 1 : now.getFullYear(), month: now.getMonth() <= 2 ? 10 + now.getMonth() : now.getMonth() - 2 },
  ];

  for (const payrollMonth of payrollMonths) {
    await seedPayrollHistory(payrollMonth.year, payrollMonth.month);
  }

  console.log("Seed complete: 300 eleves, 10 enseignants, classes, presences et paies.");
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
