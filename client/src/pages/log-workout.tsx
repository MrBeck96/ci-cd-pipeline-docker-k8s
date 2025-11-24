import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, X, Dumbbell, Heart, Sparkles, LayoutTemplate, Link2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Exercise, SetData, WorkoutTemplate } from "@shared/schema";

const workoutFormSchema = z.object({
  category: z.string(),
  notes: z.string().optional(),
  durationMinutes: z.preprocess(
    (val) => (typeof val === "number" && isNaN(val)) ? undefined : val,
    z.number().min(1, "Duration must be at least 1 minute").optional()
  ),
});

type WorkoutFormData = z.infer<typeof workoutFormSchema>;

type ExerciseEntry = {
  name: string;
  sets: SetData[];
  supersetGroup?: string;
};

const PRESET_EXERCISES = {
  strength: [
    "Bench Press", "Squat", "Deadlift", "Overhead Press", "Barbell Row",
    "Pull-ups", "Dips", "Lunges", "Bicep Curls", "Tricep Extensions"
  ],
  cardio: [
    "Running", "Cycling", "Swimming", "Rowing", "Jump Rope",
    "Elliptical", "Stair Climber", "HIIT", "Walking", "Dancing"
  ],
  flexibility: [
    "Yoga", "Stretching", "Pilates", "Foam Rolling", "Mobility Work"
  ]
};

export default function LogWorkout() {
  const { toast } = useToast();
  const [category, setCategory] = useState<string>("strength");
  const [exercises, setExercises] = useState<ExerciseEntry[]>([]);
  const [currentExercise, setCurrentExercise] = useState<string>("");
  const [customExercise, setCustomExercise] = useState<string>("");
  const [templateName, setTemplateName] = useState<string>("");

  const { data: savedExercises } = useQuery<Exercise[]>({
    queryKey: ["/api/exercises"],
  });

  const form = useForm<WorkoutFormData>({
    resolver: zodResolver(workoutFormSchema),
    defaultValues: {
      category: "strength",
      notes: "",
      durationMinutes: undefined,
    },
  });

  useEffect(() => {
    const templateData = localStorage.getItem("selectedTemplate");
    if (templateData) {
      try {
        const template: WorkoutTemplate = JSON.parse(templateData);
        setCategory(template.category);
        setTemplateName(template.name);
        form.setValue("category", template.category);
        
        const loadedExercises: ExerciseEntry[] = template.exercises.map(ex => ({
          name: ex.name,
          sets: Array(ex.sets).fill(null).map(() => ({
            reps: ex.reps,
            weight: ex.weight,
            duration: ex.duration,
          }))
        }));
        
        setExercises(loadedExercises);
        localStorage.removeItem("selectedTemplate");
        
        toast({
          title: `Loaded template: ${template.name}`,
          description: "Ready to start your workout!",
        });
      } catch (error) {
        console.error("Failed to load template:", error);
      }
    }
  }, [toast, form]);

  const createWorkoutMutation = useMutation({
    mutationFn: async (data: WorkoutFormData & { exercises: ExerciseEntry[] }) => {
      const workoutResponse = await apiRequest("POST", "/api/workouts", {
        date: format(new Date(), 'yyyy-MM-dd'),
        category: data.category,
        notes: data.notes,
        durationMinutes: data.durationMinutes,
      });
      const workout = await workoutResponse.json();

      for (const exercise of data.exercises) {
        await apiRequest("POST", "/api/workout-exercises", {
          workoutId: workout.id,
          exerciseName: exercise.name,
          sets: exercise.sets,
          supersetGroup: exercise.supersetGroup,
        });
      }

      return workout;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workouts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/workout-exercises"] });
      toast({
        title: "Workout logged!",
        description: "Great job completing your workout!",
      });
      setExercises([]);
      setCurrentExercise("");
      form.reset();
    },
  });

  const addExercise = (exerciseName: string) => {
    if (!exerciseName) return;
    
    setExercises([...exercises, { name: exerciseName, sets: [{}] }]);
    setCurrentExercise("");
    setCustomExercise("");
  };

  const removeExercise = (index: number) => {
    const removedExercise = exercises[index];
    const updated = exercises.filter((_, i) => i !== index);
    
    if (removedExercise.supersetGroup) {
      const remainingInGroup = updated.filter(e => e.supersetGroup === removedExercise.supersetGroup);
      if (remainingInGroup.length === 1) {
        remainingInGroup[0].supersetGroup = undefined;
      }
    }
    
    setExercises(updated);
  };

  const addSet = (exerciseIndex: number) => {
    const updated = [...exercises];
    updated[exerciseIndex].sets.push({});
    setExercises(updated);
  };

  const updateSet = (exerciseIndex: number, setIndex: number, field: keyof SetData, value: number | undefined) => {
    const updated = [...exercises];
    updated[exerciseIndex].sets[setIndex] = {
      ...updated[exerciseIndex].sets[setIndex],
      [field]: value,
    };
    setExercises(updated);
  };

  const removeSet = (exerciseIndex: number, setIndex: number) => {
    const updated = [...exercises];
    updated[exerciseIndex].sets = updated[exerciseIndex].sets.filter((_, i) => i !== setIndex);
    setExercises(updated);
  };

  const toggleSuperset = (exerciseIndex: number) => {
    const updated = [...exercises];
    const currentExercise = updated[exerciseIndex];
    
    if (exerciseIndex === 0) return;
    
    if (currentExercise.supersetGroup) {
      const supersetGroupId = currentExercise.supersetGroup;
      currentExercise.supersetGroup = undefined;
      
      const remainingInGroup = updated.filter(e => e.supersetGroup === supersetGroupId);
      if (remainingInGroup.length === 1) {
        remainingInGroup[0].supersetGroup = undefined;
      }
    } else {
      const previousExercise = updated[exerciseIndex - 1];
      if (!previousExercise.supersetGroup) {
        const supersetId = `superset-${Date.now()}`;
        previousExercise.supersetGroup = supersetId;
        currentExercise.supersetGroup = supersetId;
      } else {
        currentExercise.supersetGroup = previousExercise.supersetGroup;
      }
    }
    
    setExercises(updated);
  };

  const onSubmit = (data: WorkoutFormData) => {
    if (exercises.length === 0) {
      toast({
        title: "No exercises added",
        description: "Please add at least one exercise to your workout.",
        variant: "destructive",
      });
      return;
    }

    createWorkoutMutation.mutate({ ...data, category, exercises });
  };

  const availableExercises = [
    ...PRESET_EXERCISES[category as keyof typeof PRESET_EXERCISES],
    ...(savedExercises?.filter(e => e.category === category).map(e => e.name) || [])
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-4xl mb-2" data-testid="text-log-title">
          Log Workout
          {templateName && (
            <Badge variant="secondary" className="ml-3 text-base font-normal">
              <LayoutTemplate className="w-4 h-4 mr-1" />
              {templateName}
            </Badge>
          )}
        </h1>
        <p className="text-muted-foreground">Record your training session</p>
      </div>

      <Card data-testid="card-exercise-selection">
        <CardHeader>
          <CardTitle className="font-display text-2xl">Select Exercises</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Tabs value={category} onValueChange={setCategory}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="strength" data-testid="tab-strength">
                <Dumbbell className="w-4 h-4 mr-2" />
                Strength
              </TabsTrigger>
              <TabsTrigger value="cardio" data-testid="tab-cardio">
                <Heart className="w-4 h-4 mr-2" />
                Cardio
              </TabsTrigger>
              <TabsTrigger value="flexibility" data-testid="tab-flexibility">
                <Sparkles className="w-4 h-4 mr-2" />
                Flexibility
              </TabsTrigger>
            </TabsList>

            <TabsContent value={category} className="space-y-4 mt-6">
              <div className="grid gap-2 grid-cols-2 md:grid-cols-3">
                {availableExercises.map((exercise) => (
                  <Button
                    key={exercise}
                    variant="outline"
                    className="justify-start h-auto py-3"
                    onClick={() => addExercise(exercise)}
                    data-testid={`button-exercise-${exercise.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {exercise}
                  </Button>
                ))}
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="Add custom exercise..."
                  value={customExercise}
                  onChange={(e) => setCustomExercise(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addExercise(customExercise)}
                  data-testid="input-custom-exercise"
                />
                <Button 
                  onClick={() => addExercise(customExercise)}
                  data-testid="button-add-custom"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {exercises.map((exercise, exerciseIndex) => (
        <Card 
          key={exerciseIndex} 
          data-testid={`card-exercise-${exerciseIndex}`}
          className={exercise.supersetGroup ? "border-primary" : ""}
        >
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <CardTitle className="text-xl truncate">{exercise.name}</CardTitle>
              {exercise.supersetGroup && (
                <Badge variant="secondary" className="shrink-0" data-testid={`badge-superset-${exerciseIndex}`}>
                  <Link2 className="w-3 h-3 mr-1" />
                  Superset
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              {exerciseIndex > 0 && (
                <Button
                  variant={exercise.supersetGroup ? "default" : "outline"}
                  size="sm"
                  onClick={() => toggleSuperset(exerciseIndex)}
                  data-testid={`button-toggle-superset-${exerciseIndex}`}
                >
                  <Link2 className="w-3 h-3 mr-1" />
                  {exercise.supersetGroup ? "Unlink" : "Link to Previous"}
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeExercise(exerciseIndex)}
                data-testid={`button-remove-exercise-${exerciseIndex}`}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {exercise.sets.map((set, setIndex) => (
              <div key={setIndex} className="flex gap-2 items-center">
                <Badge variant="outline" className="min-w-16 justify-center">
                  Set {setIndex + 1}
                </Badge>
                
                {category === "cardio" ? (
                  <div className="flex-1">
                    <Label className="text-xs text-muted-foreground">Duration (min)</Label>
                    <Input
                      type="number"
                      placeholder="30"
                      value={set.duration || ""}
                      onChange={(e) => updateSet(exerciseIndex, setIndex, "duration", e.target.value ? Number(e.target.value) : undefined)}
                      data-testid={`input-duration-${exerciseIndex}-${setIndex}`}
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex-1">
                      <Label className="text-xs text-muted-foreground">Reps</Label>
                      <Input
                        type="number"
                        placeholder="10"
                        value={set.reps || ""}
                        onChange={(e) => updateSet(exerciseIndex, setIndex, "reps", e.target.value ? Number(e.target.value) : undefined)}
                        data-testid={`input-reps-${exerciseIndex}-${setIndex}`}
                      />
                    </div>
                    <div className="flex-1">
                      <Label className="text-xs text-muted-foreground">Weight (lbs)</Label>
                      <Input
                        type="number"
                        placeholder="135"
                        value={set.weight || ""}
                        onChange={(e) => updateSet(exerciseIndex, setIndex, "weight", e.target.value ? Number(e.target.value) : undefined)}
                        data-testid={`input-weight-${exerciseIndex}-${setIndex}`}
                      />
                    </div>
                  </>
                )}
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeSet(exerciseIndex, setIndex)}
                  className="mt-5"
                  data-testid={`button-remove-set-${exerciseIndex}-${setIndex}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
            
            <Button
              variant="outline"
              onClick={() => addSet(exerciseIndex)}
              className="w-full"
              data-testid={`button-add-set-${exerciseIndex}`}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Set
            </Button>
          </CardContent>
        </Card>
      ))}

      {exercises.length > 0 && (
        <>
          <Card data-testid="card-workout-details">
            <CardHeader>
              <CardTitle>Workout Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  placeholder="e.g., 45"
                  {...form.register("durationMinutes", { valueAsNumber: true })}
                  data-testid="input-duration"
                />
              </div>
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="How did the workout feel? Any observations?"
                  {...form.register("notes")}
                  data-testid="input-notes"
                />
              </div>
            </CardContent>
          </Card>

          <Button
            onClick={form.handleSubmit(onSubmit)}
            className="w-full h-12"
            size="lg"
            disabled={createWorkoutMutation.isPending}
            data-testid="button-save-workout"
          >
            {createWorkoutMutation.isPending ? "Saving..." : "Complete Workout"}
          </Button>
        </>
      )}
    </div>
  );
}
