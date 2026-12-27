export const directions = [
  "Экономика и бухгалтерский учёт",
  "Финансы",
  "Коммерция",
  "Банковское дело",
  "Менеджмент",
] as const;
export type Role = "student" | "teacher" | "admin";
export type Access = "pending" | "approved" | "declined" | "revoked" | "none";
export type Profile = {
  id: string;
  name: string;
  direction: string;
  version: number;
  role: Role;
  access: Access;
};
export type Room = {
  id: string;
  label: string;
  teacher: string;
  code?: string | null;
  expires?: number;
  students?: { name: string; id: string }[];
};
export type RequestItem = {
  id: string;
  name: string;
  direction: string;
  state: Access;
  seq: number;
};
export type Draft = {
  task: number;
  answer: string;
  version: number;
  updated: number;
};
export type Campus = {
  lessons: import("./learning.ts").Lesson[];
  me: Profile | null;
  admin: boolean;
  rooms: Room[];
  drafts: Draft[];
  requests: RequestItem[];
};
export const roleName = {
  student: "Студент",
  teacher: "Преподаватель",
  admin: "Администратор",
};
