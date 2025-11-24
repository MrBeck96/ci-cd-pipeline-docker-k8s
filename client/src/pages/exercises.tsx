import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dumbbell, Search, Trash2, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Exercise } from "@shared/schema";

export default function Exercises() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(null);

  const { data: exercises, isLoading } = useQuery<Exercise[]>({
    queryKey: ["/api/exercises"],
  });

  const deleteExerciseMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/exercises/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/exercises"] });
      setDeleteDialogOpen(false);
      setExerciseToDelete(null);
      toast({
        title: "Exercise deleted",
        description: "The exercise has been removed from your catalog.",
      });
    },
    onError: (error) => {
      console.error("Delete error:", error);
      toast({
        title: "Error",
        description: "Failed to delete exercise. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = (exercise: Exercise) => {
    setExerciseToDelete(exercise);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (exerciseToDelete) {
      deleteExerciseMutation.mutate(exerciseToDelete.id);
    }
  };

  const filteredExercises = exercises?.filter((exercise) => {
    const matchesSearch = exercise.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || exercise.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ["all", "strength", "cardio", "flexibility"];
  const getCategoryColor = (category: string) => {
    switch (category) {
      case "strength":
        return "bg-blue-500/10 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800";
      case "cardio":
        return "bg-red-500/10 dark:bg-red-500/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800";
      case "flexibility":
        return "bg-green-500/10 dark:bg-green-500/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800";
      default:
        return "";
    }
  };

  const exercisesByCategory = {
    strength: filteredExercises?.filter((e) => e.category === "strength") || [],
    cardio: filteredExercises?.filter((e) => e.category === "cardio") || [],
    flexibility: filteredExercises?.filter((e) => e.category === "flexibility") || [],
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-display font-bold">Exercise Catalog</h1>
        <p className="text-muted-foreground text-lg mt-2">
          Manage your exercise library
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search exercises..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-exercises"
          />
        </div>
        <div className="flex gap-2">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              data-testid={`button-filter-${cat}`}
            >
              <Filter className="w-3 h-3 mr-1" />
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">
          Loading exercises...
        </div>
      ) : filteredExercises && filteredExercises.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Dumbbell className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground text-lg">No exercises found</p>
            <p className="text-muted-foreground text-sm mt-1">
              {searchQuery
                ? "Try adjusting your search or filters"
                : "Start logging workouts to build your exercise catalog"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(exercisesByCategory).map(([category, categoryExercises]) => {
            if (categoryExercises.length === 0) return null;
            
            return (
              <div key={category}>
                <h2 className="text-2xl font-display font-semibold mb-4 capitalize">
                  {category}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {categoryExercises.map((exercise) => (
                    <Card key={exercise.id} className="hover-elevate" data-testid={`card-exercise-${exercise.id}`}>
                      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0 pb-3">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg truncate" data-testid={`text-exercise-name-${exercise.id}`}>
                            {exercise.name}
                          </CardTitle>
                          {exercise.muscleGroup && (
                            <CardDescription className="text-sm mt-1">
                              {exercise.muscleGroup}
                            </CardDescription>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteClick(exercise)}
                          className="shrink-0 text-destructive hover:text-destructive"
                          data-testid={`button-delete-${exercise.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </CardHeader>
                      <CardContent>
                        <Badge className={getCategoryColor(exercise.category)} data-testid={`badge-category-${exercise.id}`}>
                          {exercise.category}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent data-testid="dialog-delete-exercise">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Exercise</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{exerciseToDelete?.name}"? This will remove it from
              your exercise catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
