import { useQuery, useMutation } from "@tanstack/react-query";
import { type WorkoutTemplate, type InsertWorkoutTemplate } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Play, Edit2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertWorkoutTemplateSchema } from "@shared/schema";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

const templateFormSchema = insertWorkoutTemplateSchema.extend({
  exercises: z.array(z.object({
    name: z.string().min(1, "Exercise name is required"),
    sets: z.number().min(1, "Must have at least 1 set"),
    reps: z.number().optional(),
    weight: z.number().optional(),
    duration: z.number().optional(),
  })).min(1, "Must have at least 1 exercise"),
});

type TemplateFormValues = z.infer<typeof templateFormSchema>;

export default function Templates() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(null);

  const { data: templates = [], isLoading } = useQuery<WorkoutTemplate[]>({
    queryKey: ["/api/workout-templates"],
  });

  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateFormSchema),
    defaultValues: {
      name: "",
      category: "strength",
      exercises: [{ name: "", sets: 3, reps: 10, weight: undefined, duration: undefined }],
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertWorkoutTemplate) =>
      apiRequest("POST", "/api/workout-templates", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workout-templates"] });
      toast({ title: "Template created successfully!" });
      setDialogOpen(false);
      form.reset();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertWorkoutTemplate> }) =>
      apiRequest("PATCH", `/api/workout-templates/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workout-templates"] });
      toast({ title: "Template updated successfully!" });
      setDialogOpen(false);
      setEditingTemplate(null);
      form.reset();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest("DELETE", `/api/workout-templates/${id}`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workout-templates"] });
      toast({ title: "Template deleted" });
    },
  });

  const handleSubmit = (values: TemplateFormValues) => {
    if (editingTemplate) {
      updateMutation.mutate({ id: editingTemplate.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  const handleEdit = (template: WorkoutTemplate) => {
    setEditingTemplate(template);
    form.reset({
      name: template.name,
      category: template.category,
      exercises: template.exercises,
    });
    setDialogOpen(true);
  };

  const handleNew = () => {
    setEditingTemplate(null);
    form.reset({
      name: "",
      category: "strength",
      exercises: [{ name: "", sets: 3, reps: 10, weight: undefined, duration: undefined }],
    });
    setDialogOpen(true);
  };

  const addExercise = () => {
    const currentExercises = form.getValues("exercises");
    form.setValue("exercises", [...currentExercises, { name: "", sets: 3, reps: 10, weight: undefined, duration: undefined }]);
  };

  const removeExercise = (index: number) => {
    const currentExercises = form.getValues("exercises");
    form.setValue("exercises", currentExercises.filter((_, i) => i !== index));
  };

  const startWorkoutFromTemplate = (template: WorkoutTemplate) => {
    localStorage.setItem("selectedTemplate", JSON.stringify(template));
    setLocation("/log");
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-3xl font-bold">Workout Templates</h1>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-24 bg-muted" />
              <CardContent className="h-32" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Workout Templates</h1>
          <p className="text-muted-foreground mt-2">Create and manage your workout routines</p>
        </div>
        <Button onClick={handleNew} data-testid="button-new-template">
          <Plus className="w-4 h-4 mr-2" />
          New Template
        </Button>
      </div>

      {templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-display font-semibold text-lg mb-2">No templates yet</h3>
            <p className="text-muted-foreground text-sm text-center mb-4">
              Create workout templates to quickly start your favorite routines
            </p>
            <Button onClick={handleNew} data-testid="button-create-first-template">
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Template
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <Card key={template.id} data-testid={`card-template-${template.id}`}>
              <CardHeader className="gap-1">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="font-display">{template.name}</CardTitle>
                    <CardDescription className="capitalize">{template.category}</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(template)}
                    data-testid={`button-edit-${template.id}`}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {template.exercises.length} {template.exercises.length === 1 ? "exercise" : "exercises"}
                  </p>
                  <ul className="space-y-1">
                    {template.exercises.slice(0, 3).map((exercise, idx) => (
                      <li key={idx} className="text-sm">
                        <span className="font-medium">{exercise.name}</span>
                        <span className="text-muted-foreground ml-2">
                          {exercise.sets} sets
                          {exercise.reps && ` × ${exercise.reps} reps`}
                          {exercise.weight && ` @ ${exercise.weight} lbs`}
                          {exercise.duration && ` • ${exercise.duration} min`}
                        </span>
                      </li>
                    ))}
                    {template.exercises.length > 3 && (
                      <li className="text-sm text-muted-foreground">
                        +{template.exercises.length - 3} more
                      </li>
                    )}
                  </ul>
                </div>
              </CardContent>
              <CardFooter className="flex gap-2 justify-between">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => startWorkoutFromTemplate(template)}
                  data-testid={`button-start-${template.id}`}
                  className="flex-1"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Workout
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => deleteMutation.mutate(template.id)}
                  data-testid={`button-delete-${template.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTemplate ? "Edit Template" : "Create New Template"}</DialogTitle>
            <DialogDescription>
              {editingTemplate ? "Update your workout template" : "Create a reusable workout template"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Push Day, Leg Day, etc."
                        {...field}
                        data-testid="input-template-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-template-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="strength">Strength</SelectItem>
                        <SelectItem value="cardio">Cardio</SelectItem>
                        <SelectItem value="flexibility">Flexibility</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <FormLabel>Exercises</FormLabel>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addExercise}
                    data-testid="button-add-exercise"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Exercise
                  </Button>
                </div>

                {form.watch("exercises").map((_, index) => (
                  <Card key={index}>
                    <CardContent className="pt-6 space-y-4">
                      <div className="flex items-start gap-4">
                        <div className="flex-1 grid gap-4 sm:grid-cols-2">
                          <FormField
                            control={form.control}
                            name={`exercises.${index}.name`}
                            render={({ field }) => (
                              <FormItem className="sm:col-span-2">
                                <FormLabel>Exercise Name</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="Bench Press, Squats, etc."
                                    {...field}
                                    data-testid={`input-exercise-name-${index}`}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`exercises.${index}.sets`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Sets</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    {...field}
                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                    data-testid={`input-exercise-sets-${index}`}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`exercises.${index}.reps`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Target Reps (optional)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    placeholder="10"
                                    {...field}
                                    value={field.value ?? ""}
                                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                    data-testid={`input-exercise-reps-${index}`}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`exercises.${index}.weight`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Target Weight (optional)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    placeholder="135"
                                    {...field}
                                    value={field.value ?? ""}
                                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                    data-testid={`input-exercise-weight-${index}`}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`exercises.${index}.duration`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Duration (min, optional)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    placeholder="30"
                                    {...field}
                                    value={field.value ?? ""}
                                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                    data-testid={`input-exercise-duration-${index}`}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        {form.watch("exercises").length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeExercise(index)}
                            data-testid={`button-remove-exercise-${index}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-template"
                >
                  {editingTemplate ? "Update Template" : "Create Template"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
