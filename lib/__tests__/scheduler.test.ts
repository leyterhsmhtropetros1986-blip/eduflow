import { describe, it, expect } from "vitest";
import {
  getDayHours,
  isValidTimeSlot,
  isSlotAvailable,
  hasHardConstraintViolations,
  optimizeSchedule,
  sectionKey,
  type Session,
  type Student,
  type Teacher,
} from "../schema";

const student1: Student = {
  id: "stu_1",
  firstName: "Γιάννης",
  lastName: "Παπαδόπουλος",
  parentFirstName: "Νίκος",
  parentLastName: "Παπαδόπουλος",
  parentPhone: "6912345678",
  grade: "Α Λυκείου",
  availability: [
    { day: "Δευτέρα", start: "14", end: "22" },
    { day: "Τετάρτη", start: "14", end: "22" },
  ],
};

const teacher1: Teacher = {
  id: "tch_1",
  firstName: "Ελένη",
  lastName: "Δημητρίου",
  phone: "2101234567",
  email: "eleni@test.gr",
  subjects: ["Μαθηματικά"],
  availability: [
    { day: "Δευτέρα", start: "14", end: "22" },
    { day: "Τετάρτη", start: "14", end: "22" },
  ],
};

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    id: "sess_1",
    groupName: "Α1",
    subject: "Μαθηματικά",
    teacher: "Δημητρίου Ελένη",
    day: "Δευτέρα",
    time: "14:00-16:00",
    students: ["stu_1"],
    ...overrides,
  };
}

describe("operating hours", () => {
  it("weekday hours are 14-22", () => {
    expect(getDayHours("Δευτέρα")).toEqual([14, 15, 16, 17, 18, 19, 20, 21, 22]);
  });

  it("saturday hours are 9-16", () => {
    expect(getDayHours("Σάββατο")).toEqual([9, 10, 11, 12, 13, 14, 15, 16]);
  });

  it("rejects weekday morning slots", () => {
    expect(isValidTimeSlot("Δευτέρα", 9, 10)).toBe(false);
  });

  it("accepts valid 2h weekday block", () => {
    expect(isValidTimeSlot("Δευτέρα", 14, 16)).toBe(true);
  });

  it("rejects block extending past closing", () => {
    expect(isValidTimeSlot("Δευτέρα", 22, 24)).toBe(false);
  });
});

describe("availability", () => {
  it("allows slot inside availability window", () => {
    expect(isSlotAvailable(student1.availability, [], "Δευτέρα", "15:00")).toBe(true);
  });

  it("blocks slot outside availability window", () => {
    expect(isSlotAvailable(student1.availability, [], "Δευτέρα", "22:00")).toBe(false);
  });

  it("empty availability means always free", () => {
    expect(isSlotAvailable([], [], "Δευτέρα", "15:00")).toBe(true);
  });
});

describe("sectionKey", () => {
  it("uses subject__className format", () => {
    expect(sectionKey("Α1", "Μαθηματικά")).toBe("Μαθηματικά__Α1");
  });
});

describe("migrateTeacherPreferredSections", () => {
  it("migrates legacy preferredClasses to subject-specific sections", async () => {
    const { migrateTeacherPreferredSections } = await import("../schema");
    const result = migrateTeacherPreferredSections(
      { preferredClasses: ["Α1"] },
      [
        { name: "Α1", subject: "Φυσική" },
        { name: "Α1", subject: "Χημεία" },
      ]
    );
    expect(result).toEqual([
      { className: "Α1", subject: "Φυσική" },
      { className: "Α1", subject: "Χημεία" },
    ]);
  });
});

describe("hasHardConstraintViolations", () => {
  const context = {
    students: [student1],
    teachers: [teacher1],
    lessons: [{ name: "Μαθηματικά", minGapDays: 2 }],
  };

  it("detects student double booking", () => {
    const schedule = [
      makeSession({ id: "a", time: "14:00-15:00" }),
      makeSession({ id: "b", time: "14:00-15:00" }),
    ];
    expect(hasHardConstraintViolations(schedule, context)).toBe(true);
  });

  it("detects teacher double booking", () => {
    const schedule = [
      makeSession({ id: "a", time: "14:00-15:00", students: ["stu_1"] }),
      makeSession({
        id: "b",
        time: "14:00-15:00",
        students: [],
        groupName: "Β1",
      }),
    ];
    expect(hasHardConstraintViolations(schedule, context)).toBe(true);
  });

  it("detects availability violation", () => {
    const schedule = [makeSession({ time: "22:00-23:00" })];
    expect(hasHardConstraintViolations(schedule, context)).toBe(true);
  });

  it("detects minGapDays violation", () => {
    const schedule = [
      makeSession({ id: "a", day: "Δευτέρα", time: "14:00-15:00" }),
      makeSession({ id: "b", day: "Τρίτη", time: "14:00-15:00" }),
    ];
    expect(hasHardConstraintViolations(schedule, context)).toBe(true);
  });

  it("accepts valid non-overlapping schedule", () => {
    const schedule = [
      makeSession({ id: "a", day: "Δευτέρα", time: "14:00-16:00" }),
      makeSession({ id: "b", day: "Τετάρτη", time: "14:00-16:00" }),
    ];
    expect(hasHardConstraintViolations(schedule, context)).toBe(false);
  });
});

describe("optimizeSchedule", () => {
  it("never breaks hard constraints after optimization", () => {
    const students: Student[] = [student1];
    const teachers: Teacher[] = [teacher1];
    const initial: Session[] = [
      makeSession({ id: "s1", day: "Δευτέρα", time: "14:00-15:00" }),
      makeSession({ id: "s2", day: "Τετάρτη", time: "16:00-17:00" }),
    ];

    const { schedule } = optimizeSchedule(initial, students, teachers, {
      maxIterationsPerRun: 30,
      numRestarts: 2,
      lessons: [{ name: "Μαθηματικά", minGapDays: 1 }],
    });

    expect(hasHardConstraintViolations(schedule, {
      students,
      teachers,
      lessons: [{ name: "Μαθηματικά", minGapDays: 1 }],
    })).toBe(false);
  });
});
