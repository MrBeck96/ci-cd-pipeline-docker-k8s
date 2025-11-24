import { 
  type Workout, 
  type InsertWorkout, 
  type WorkoutExercise, 
  type InsertWorkoutExercise,
  type Exercise,
  type InsertExercise,
  type WorkoutTemplate,
  type InsertWorkoutTemplate,
  type BodyMeasurement,
  type InsertBodyMeasurement,
  workouts,
  workoutExercises,
  exercises,
  workoutTemplates,
  bodyMeasurements
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getWorkouts(): Promise<Workout[]>;
  getWorkout(id: string): Promise<Workout | undefined>;
  createWorkout(workout: InsertWorkout): Promise<Workout>;
  updateWorkout(id: string, workout: Partial<InsertWorkout>): Promise<Workout | undefined>;
  deleteWorkout(id: string): Promise<boolean>;
  
  getWorkoutExercises(): Promise<WorkoutExercise[]>;
  getWorkoutExercisesByWorkoutId(workoutId: string): Promise<WorkoutExercise[]>;
  createWorkoutExercise(exercise: InsertWorkoutExercise): Promise<WorkoutExercise>;
  deleteWorkoutExercisesByWorkoutId(workoutId: string): Promise<void>;
  
  getExercises(): Promise<Exercise[]>;
  getExercise(id: string): Promise<Exercise | undefined>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  deleteExercise(id: string): Promise<boolean>;
  
  getWorkoutTemplates(): Promise<WorkoutTemplate[]>;
  getWorkoutTemplate(id: string): Promise<WorkoutTemplate | undefined>;
  createWorkoutTemplate(template: InsertWorkoutTemplate): Promise<WorkoutTemplate>;
  updateWorkoutTemplate(id: string, template: Partial<InsertWorkoutTemplate>): Promise<WorkoutTemplate | undefined>;
  deleteWorkoutTemplate(id: string): Promise<boolean>;
  
  getBodyMeasurements(): Promise<BodyMeasurement[]>;
  getBodyMeasurement(id: string): Promise<BodyMeasurement | undefined>;
  createBodyMeasurement(measurement: InsertBodyMeasurement): Promise<BodyMeasurement>;
  updateBodyMeasurement(id: string, measurement: Partial<InsertBodyMeasurement>): Promise<BodyMeasurement | undefined>;
  deleteBodyMeasurement(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private workouts: Map<string, Workout>;
  private workoutExercises: Map<string, WorkoutExercise>;
  private exercises: Map<string, Exercise>;
  private workoutTemplates: Map<string, WorkoutTemplate>;

  constructor() {
    this.workouts = new Map();
    this.workoutExercises = new Map();
    this.exercises = new Map();
    this.workoutTemplates = new Map();
  }

  async getWorkouts(): Promise<Workout[]> {
    return Array.from(this.workouts.values());
  }

  async getWorkout(id: string): Promise<Workout | undefined> {
    return this.workouts.get(id);
  }

  async createWorkout(insertWorkout: InsertWorkout): Promise<Workout> {
    const id = randomUUID();
    const workout: Workout = { 
      ...insertWorkout, 
      id,
      notes: insertWorkout.notes ?? null,
      durationMinutes: insertWorkout.durationMinutes ?? null
    };
    this.workouts.set(id, workout);
    return workout;
  }

  async updateWorkout(id: string, updates: Partial<InsertWorkout>): Promise<Workout | undefined> {
    const workout = this.workouts.get(id);
    if (!workout) return undefined;
    
    const updated = { ...workout, ...updates };
    this.workouts.set(id, updated);
    return updated;
  }

  async deleteWorkout(id: string): Promise<boolean> {
    const deleted = this.workouts.delete(id);
    if (deleted) {
      await this.deleteWorkoutExercisesByWorkoutId(id);
    }
    return deleted;
  }

  async getWorkoutExercises(): Promise<WorkoutExercise[]> {
    return Array.from(this.workoutExercises.values());
  }

  async getWorkoutExercisesByWorkoutId(workoutId: string): Promise<WorkoutExercise[]> {
    return Array.from(this.workoutExercises.values()).filter(
      (exercise) => exercise.workoutId === workoutId,
    );
  }

  async createWorkoutExercise(insertExercise: InsertWorkoutExercise): Promise<WorkoutExercise> {
    const id = randomUUID();
    const exercise: WorkoutExercise = { 
      ...insertExercise, 
      id,
      sets: insertExercise.sets as Array<{ reps?: number; weight?: number; duration?: number }>,
      supersetGroup: insertExercise.supersetGroup ?? null,
    };
    this.workoutExercises.set(id, exercise);
    return exercise;
  }

  async deleteWorkoutExercisesByWorkoutId(workoutId: string): Promise<void> {
    const toDelete = Array.from(this.workoutExercises.entries())
      .filter(([_, exercise]) => exercise.workoutId === workoutId)
      .map(([id]) => id);
    
    toDelete.forEach(id => this.workoutExercises.delete(id));
  }

  async getExercises(): Promise<Exercise[]> {
    return Array.from(this.exercises.values());
  }

  async getExercise(id: string): Promise<Exercise | undefined> {
    return this.exercises.get(id);
  }

  async createExercise(insertExercise: InsertExercise): Promise<Exercise> {
    const id = randomUUID();
    const exercise: Exercise = { 
      ...insertExercise, 
      id,
      muscleGroup: insertExercise.muscleGroup ?? null
    };
    this.exercises.set(id, exercise);
    return exercise;
  }

  async deleteExercise(id: string): Promise<boolean> {
    return this.exercises.delete(id);
  }

  async getWorkoutTemplates(): Promise<WorkoutTemplate[]> {
    return Array.from(this.workoutTemplates.values());
  }

  async getWorkoutTemplate(id: string): Promise<WorkoutTemplate | undefined> {
    return this.workoutTemplates.get(id);
  }

  async createWorkoutTemplate(insertTemplate: InsertWorkoutTemplate): Promise<WorkoutTemplate> {
    const id = randomUUID();
    const template: WorkoutTemplate = { 
      id,
      name: insertTemplate.name,
      category: insertTemplate.category,
      exercises: insertTemplate.exercises as Array<{ name: string; sets: number; reps?: number; weight?: number; duration?: number }>
    };
    this.workoutTemplates.set(id, template);
    return template;
  }

  async updateWorkoutTemplate(id: string, updates: Partial<InsertWorkoutTemplate>): Promise<WorkoutTemplate | undefined> {
    const template = this.workoutTemplates.get(id);
    if (!template) return undefined;
    
    const updated: WorkoutTemplate = { 
      ...template, 
      ...updates,
      exercises: (updates.exercises as Array<{ name: string; sets: number; reps?: number; weight?: number; duration?: number }>) ?? template.exercises
    };
    this.workoutTemplates.set(id, updated);
    return updated;
  }

  async deleteWorkoutTemplate(id: string): Promise<boolean> {
    return this.workoutTemplates.delete(id);
  }

  async getBodyMeasurements(): Promise<BodyMeasurement[]> {
    return [];
  }

  async getBodyMeasurement(id: string): Promise<BodyMeasurement | undefined> {
    return undefined;
  }

  async createBodyMeasurement(measurement: InsertBodyMeasurement): Promise<BodyMeasurement> {
    throw new Error("MemStorage does not support body measurements");
  }

  async updateBodyMeasurement(id: string, measurement: Partial<InsertBodyMeasurement>): Promise<BodyMeasurement | undefined> {
    return undefined;
  }

  async deleteBodyMeasurement(id: string): Promise<boolean> {
    return false;
  }
}

export class DatabaseStorage implements IStorage {
  async getWorkouts(): Promise<Workout[]> {
    return await db.select().from(workouts);
  }

  async getWorkout(id: string): Promise<Workout | undefined> {
    const [workout] = await db.select().from(workouts).where(eq(workouts.id, id));
    return workout || undefined;
  }

  async createWorkout(insertWorkout: InsertWorkout): Promise<Workout> {
    const [workout] = await db
      .insert(workouts)
      .values({
        date: insertWorkout.date,
        category: insertWorkout.category,
        notes: insertWorkout.notes ?? null,
        durationMinutes: insertWorkout.durationMinutes ?? null,
      })
      .returning();
    return workout;
  }

  async updateWorkout(id: string, updates: Partial<InsertWorkout>): Promise<Workout | undefined> {
    const updateData: any = {};
    if (updates.date !== undefined) updateData.date = updates.date;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.notes !== undefined) updateData.notes = updates.notes ?? null;
    if (updates.durationMinutes !== undefined) updateData.durationMinutes = updates.durationMinutes ?? null;
    
    const [workout] = await db
      .update(workouts)
      .set(updateData)
      .where(eq(workouts.id, id))
      .returning();
    return workout || undefined;
  }

  async deleteWorkout(id: string): Promise<boolean> {
    await this.deleteWorkoutExercisesByWorkoutId(id);
    const result = await db.delete(workouts).where(eq(workouts.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getWorkoutExercises(): Promise<WorkoutExercise[]> {
    return await db.select().from(workoutExercises);
  }

  async getWorkoutExercisesByWorkoutId(workoutId: string): Promise<WorkoutExercise[]> {
    return await db
      .select()
      .from(workoutExercises)
      .where(eq(workoutExercises.workoutId, workoutId));
  }

  async createWorkoutExercise(insertExercise: InsertWorkoutExercise): Promise<WorkoutExercise> {
    const [exercise] = await db
      .insert(workoutExercises)
      .values({
        workoutId: insertExercise.workoutId,
        exerciseName: insertExercise.exerciseName,
        sets: insertExercise.sets as Array<{ reps?: number; weight?: number; duration?: number }>,
        supersetGroup: insertExercise.supersetGroup ?? null,
      })
      .returning();
    return exercise;
  }

  async deleteWorkoutExercisesByWorkoutId(workoutId: string): Promise<void> {
    await db.delete(workoutExercises).where(eq(workoutExercises.workoutId, workoutId));
  }

  async getExercises(): Promise<Exercise[]> {
    return await db.select().from(exercises);
  }

  async getExercise(id: string): Promise<Exercise | undefined> {
    const [exercise] = await db.select().from(exercises).where(eq(exercises.id, id));
    return exercise || undefined;
  }

  async createExercise(insertExercise: InsertExercise): Promise<Exercise> {
    const [exercise] = await db
      .insert(exercises)
      .values(insertExercise)
      .returning();
    return exercise;
  }

  async deleteExercise(id: string): Promise<boolean> {
    const result = await db.delete(exercises).where(eq(exercises.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getWorkoutTemplates(): Promise<WorkoutTemplate[]> {
    return await db.select().from(workoutTemplates);
  }

  async getWorkoutTemplate(id: string): Promise<WorkoutTemplate | undefined> {
    const [template] = await db.select().from(workoutTemplates).where(eq(workoutTemplates.id, id));
    return template || undefined;
  }

  async createWorkoutTemplate(insertTemplate: InsertWorkoutTemplate): Promise<WorkoutTemplate> {
    const [template] = await db
      .insert(workoutTemplates)
      .values({
        name: insertTemplate.name,
        category: insertTemplate.category,
        exercises: insertTemplate.exercises as Array<{ name: string; sets: number; reps?: number; weight?: number; duration?: number }>
      })
      .returning();
    return template;
  }

  async updateWorkoutTemplate(id: string, updates: Partial<InsertWorkoutTemplate>): Promise<WorkoutTemplate | undefined> {
    const updateData: any = {};
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.exercises !== undefined) {
      updateData.exercises = updates.exercises as Array<{ name: string; sets: number; reps?: number; weight?: number; duration?: number }>;
    }
    
    const [template] = await db
      .update(workoutTemplates)
      .set(updateData)
      .where(eq(workoutTemplates.id, id))
      .returning();
    return template || undefined;
  }

  async deleteWorkoutTemplate(id: string): Promise<boolean> {
    const result = await db.delete(workoutTemplates).where(eq(workoutTemplates.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getBodyMeasurements(): Promise<BodyMeasurement[]> {
    return await db.select().from(bodyMeasurements);
  }

  async getBodyMeasurement(id: string): Promise<BodyMeasurement | undefined> {
    const [measurement] = await db.select().from(bodyMeasurements).where(eq(bodyMeasurements.id, id));
    return measurement || undefined;
  }

  async createBodyMeasurement(insertMeasurement: InsertBodyMeasurement): Promise<BodyMeasurement> {
    const [measurement] = await db
      .insert(bodyMeasurements)
      .values(insertMeasurement)
      .returning();
    return measurement;
  }

  async updateBodyMeasurement(id: string, updates: Partial<InsertBodyMeasurement>): Promise<BodyMeasurement | undefined> {
    const [measurement] = await db
      .update(bodyMeasurements)
      .set(updates)
      .where(eq(bodyMeasurements.id, id))
      .returning();
    return measurement || undefined;
  }

  async deleteBodyMeasurement(id: string): Promise<boolean> {
    const result = await db.delete(bodyMeasurements).where(eq(bodyMeasurements.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
