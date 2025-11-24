import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const workouts = pgTable("workouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull(),
  category: text("category").notNull(),
  notes: text("notes"),
  durationMinutes: integer("duration_minutes"),
});

export const workoutExercises = pgTable("workout_exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workoutId: varchar("workout_id").notNull(),
  exerciseName: text("exercise_name").notNull(),
  sets: jsonb("sets").notNull().$type<Array<{ reps?: number; weight?: number; duration?: number }>>(),
  supersetGroup: text("superset_group"),
});

export const exercises = pgTable("exercises", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  category: text("category").notNull(),
  muscleGroup: text("muscle_group"),
});

export const workoutTemplates = pgTable("workout_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  category: text("category").notNull(),
  exercises: jsonb("exercises").notNull().$type<Array<{
    name: string;
    sets: number;
    reps?: number;
    weight?: number;
    duration?: number;
  }>>(),
});

export const bodyMeasurements = pgTable("body_measurements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: timestamp("date").notNull(),
  weight: numeric("weight"),
  bodyFatPercentage: numeric("body_fat_percentage"),
  chest: numeric("chest"),
  waist: numeric("waist"),
  hips: numeric("hips"),
  arms: numeric("arms"),
  legs: numeric("legs"),
});

export const insertWorkoutSchema = createInsertSchema(workouts).omit({
  id: true,
}).extend({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const insertWorkoutExerciseSchema = createInsertSchema(workoutExercises).omit({
  id: true,
});

export const insertExerciseSchema = createInsertSchema(exercises).omit({
  id: true,
});

export const insertWorkoutTemplateSchema = createInsertSchema(workoutTemplates).omit({
  id: true,
});

export const insertBodyMeasurementSchema = createInsertSchema(bodyMeasurements).omit({
  id: true,
}).extend({
  date: z.coerce.date(),
});

export const updateBodyMeasurementSchema = insertBodyMeasurementSchema.partial();

export type InsertWorkout = z.infer<typeof insertWorkoutSchema>;
export type Workout = typeof workouts.$inferSelect;

export type InsertWorkoutExercise = z.infer<typeof insertWorkoutExerciseSchema>;
export type WorkoutExercise = typeof workoutExercises.$inferSelect;

export type InsertExercise = z.infer<typeof insertExerciseSchema>;
export type Exercise = typeof exercises.$inferSelect;

export type InsertWorkoutTemplate = z.infer<typeof insertWorkoutTemplateSchema>;
export type WorkoutTemplate = typeof workoutTemplates.$inferSelect;

export type InsertBodyMeasurement = z.infer<typeof insertBodyMeasurementSchema>;
export type BodyMeasurement = typeof bodyMeasurements.$inferSelect;

export type SetData = {
  reps?: number;
  weight?: number;
  duration?: number;
};

export type TemplateExercise = {
  name: string;
  sets: number;
  reps?: number;
  weight?: number;
  duration?: number;
};
