import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertWorkoutSchema, insertWorkoutExerciseSchema, insertExerciseSchema, insertWorkoutTemplateSchema, insertBodyMeasurementSchema, updateBodyMeasurementSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/workouts", async (_req, res) => {
    try {
      const workouts = await storage.getWorkouts();
      res.json(workouts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch workouts" });
    }
  });

  app.get("/api/workouts/:id", async (req, res) => {
    try {
      const workout = await storage.getWorkout(req.params.id);
      if (!workout) {
        return res.status(404).json({ error: "Workout not found" });
      }
      res.json(workout);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch workout" });
    }
  });

  app.post("/api/workouts", async (req, res) => {
    try {
      const validatedData = insertWorkoutSchema.parse(req.body);
      const workout = await storage.createWorkout(validatedData);
      res.status(201).json(workout);
    } catch (error) {
      res.status(400).json({ error: "Invalid workout data" });
    }
  });

  app.patch("/api/workouts/:id", async (req, res) => {
    try {
      const validatedData = insertWorkoutSchema.partial().parse(req.body);
      const workout = await storage.updateWorkout(req.params.id, validatedData);
      if (!workout) {
        return res.status(404).json({ error: "Workout not found" });
      }
      res.json(workout);
    } catch (error) {
      res.status(400).json({ error: "Invalid workout data" });
    }
  });

  app.delete("/api/workouts/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteWorkout(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Workout not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete workout" });
    }
  });

  app.get("/api/workout-exercises", async (_req, res) => {
    try {
      const exercises = await storage.getWorkoutExercises();
      res.json(exercises);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch workout exercises" });
    }
  });

  app.get("/api/workout-exercises/workout/:workoutId", async (req, res) => {
    try {
      const exercises = await storage.getWorkoutExercisesByWorkoutId(req.params.workoutId);
      res.json(exercises);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch workout exercises" });
    }
  });

  app.post("/api/workout-exercises", async (req, res) => {
    try {
      const validatedData = insertWorkoutExerciseSchema.parse(req.body);
      const exercise = await storage.createWorkoutExercise(validatedData);
      res.status(201).json(exercise);
    } catch (error) {
      res.status(400).json({ error: "Invalid exercise data" });
    }
  });

  app.get("/api/exercises", async (_req, res) => {
    try {
      const exercises = await storage.getExercises();
      res.json(exercises);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch exercises" });
    }
  });

  app.post("/api/exercises", async (req, res) => {
    try {
      const validatedData = insertExerciseSchema.parse(req.body);
      const exercise = await storage.createExercise(validatedData);
      res.status(201).json(exercise);
    } catch (error) {
      res.status(400).json({ error: "Invalid exercise data" });
    }
  });

  app.delete("/api/exercises/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteExercise(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Exercise not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete exercise" });
    }
  });

  app.get("/api/workout-templates", async (_req, res) => {
    try {
      const templates = await storage.getWorkoutTemplates();
      res.json(templates);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch templates" });
    }
  });

  app.get("/api/workout-templates/:id", async (req, res) => {
    try {
      const template = await storage.getWorkoutTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch template" });
    }
  });

  app.post("/api/workout-templates", async (req, res) => {
    try {
      const validatedData = insertWorkoutTemplateSchema.parse(req.body);
      const template = await storage.createWorkoutTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      res.status(400).json({ error: "Invalid template data" });
    }
  });

  app.patch("/api/workout-templates/:id", async (req, res) => {
    try {
      const validatedData = insertWorkoutTemplateSchema.partial().parse(req.body);
      const template = await storage.updateWorkoutTemplate(req.params.id, validatedData);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.json(template);
    } catch (error) {
      res.status(400).json({ error: "Invalid template data" });
    }
  });

  app.delete("/api/workout-templates/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteWorkoutTemplate(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete template" });
    }
  });

  app.get("/api/body-measurements", async (_req, res) => {
    try {
      const measurements = await storage.getBodyMeasurements();
      res.json(measurements);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch body measurements" });
    }
  });

  app.get("/api/body-measurements/:id", async (req, res) => {
    try {
      const measurement = await storage.getBodyMeasurement(req.params.id);
      if (!measurement) {
        return res.status(404).json({ error: "Measurement not found" });
      }
      res.json(measurement);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch measurement" });
    }
  });

  app.post("/api/body-measurements", async (req, res) => {
    try {
      const validatedData = insertBodyMeasurementSchema.parse(req.body);
      const measurement = await storage.createBodyMeasurement(validatedData);
      res.status(201).json(measurement);
    } catch (error) {
      console.error("Body measurement validation error:", error);
      res.status(400).json({ error: "Invalid measurement data", details: error });
    }
  });

  app.patch("/api/body-measurements/:id", async (req, res) => {
    try {
      const validatedData = updateBodyMeasurementSchema.parse(req.body);
      const measurement = await storage.updateBodyMeasurement(req.params.id, validatedData);
      if (!measurement) {
        return res.status(404).json({ error: "Measurement not found" });
      }
      res.json(measurement);
    } catch (error) {
      res.status(400).json({ error: "Invalid measurement data" });
    }
  });

  app.delete("/api/body-measurements/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteBodyMeasurement(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Measurement not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete measurement" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
