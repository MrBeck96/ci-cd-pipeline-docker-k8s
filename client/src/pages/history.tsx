import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Search, ChevronDown, Dumbbell, Heart, Sparkles, Calendar, Link2 } from "lucide-react";
import { format } from "date-fns";
import type { Workout, WorkoutExercise } from "@shared/schema";

export default function History() {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const { data: workouts, isLoading } = useQuery<Workout[]>({
    queryKey: ["/api/workouts"],
  });

  const { data: allExercises } = useQuery<WorkoutExercise[]>({
    queryKey: ["/api/workout-exercises"],
  });

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case "strength": return <Dumbbell className="w-4 h-4" />;
      case "cardio": return <Heart className="w-4 h-4" />;
      case "flexibility": return <Sparkles className="w-4 h-4" />;
      default: return <Calendar className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category.toLowerCase()) {
      case "strength": return "bg-chart-1/10 text-chart-1 border-chart-1/20";
      case "cardio": return "bg-chart-2/10 text-chart-2 border-chart-2/20";
      case "flexibility": return "bg-chart-3/10 text-chart-3 border-chart-3/20";
      default: return "";
    }
  };

  const filteredWorkouts = workouts?.filter(workout => {
    if (categoryFilter && workout.category !== categoryFilter) return false;
    if (searchQuery) {
      const exercises = allExercises?.filter(e => e.workoutId === workout.id) || [];
      const matchesExercise = exercises.some(e => 
        e.exerciseName.toLowerCase().includes(searchQuery.toLowerCase())
      );
      const matchesNotes = workout.notes?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesExercise || matchesNotes;
    }
    return true;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Calendar className="w-12 h-12 mx-auto text-primary animate-pulse" />
          <p className="text-muted-foreground">Loading workout history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-4xl mb-2" data-testid="text-history-title">Workout History</h1>
        <p className="text-muted-foreground">Review your past training sessions</p>
      </div>

      <Card data-testid="card-filters">
        <CardContent className="pt-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search exercises or notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button
              variant={categoryFilter === null ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter(null)}
              data-testid="button-filter-all"
            >
              All
            </Button>
            <Button
              variant={categoryFilter === "strength" ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter("strength")}
              data-testid="button-filter-strength"
            >
              <Dumbbell className="w-4 h-4 mr-2" />
              Strength
            </Button>
            <Button
              variant={categoryFilter === "cardio" ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter("cardio")}
              data-testid="button-filter-cardio"
            >
              <Heart className="w-4 h-4 mr-2" />
              Cardio
            </Button>
            <Button
              variant={categoryFilter === "flexibility" ? "default" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter("flexibility")}
              data-testid="button-filter-flexibility"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Flexibility
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {filteredWorkouts && filteredWorkouts.length > 0 ? (
          filteredWorkouts.map((workout) => (
            <WorkoutCard 
              key={workout.id} 
              workout={workout} 
              exercises={allExercises?.filter(e => e.workoutId === workout.id) || []}
              getCategoryIcon={getCategoryIcon}
              getCategoryColor={getCategoryColor}
            />
          ))
        ) : (
          <Card className="border-dashed" data-testid="card-no-results">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Calendar className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="font-display font-semibold text-xl mb-2">No workouts found</h3>
              <p className="text-muted-foreground max-w-md">
                {searchQuery || categoryFilter 
                  ? "Try adjusting your filters to see more results."
                  : "Start logging your workouts to build your history!"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function WorkoutCard({ 
  workout, 
  exercises,
  getCategoryIcon,
  getCategoryColor
}: { 
  workout: Workout; 
  exercises: WorkoutExercise[];
  getCategoryIcon: (category: string) => JSX.Element;
  getCategoryColor: (category: string) => string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card className="hover-elevate" data-testid={`card-workout-${workout.id}`}>
        <CollapsibleTrigger className="w-full">
          <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
            <div className="flex-1 text-left">
              <div className="flex items-center gap-2 mb-2">
                <CardTitle className="text-xl">
                  {format(new Date(workout.date), 'EEEE, MMMM d, yyyy')}
                </CardTitle>
                <Badge className={getCategoryColor(workout.category)}>
                  {getCategoryIcon(workout.category)}
                  <span className="ml-1">{workout.category}</span>
                </Badge>
              </div>
              <div className="flex gap-3 text-sm text-muted-foreground">
                <span data-testid={`text-exercise-count-${workout.id}`}>
                  {exercises.length} exercise{exercises.length !== 1 ? 's' : ''}
                </span>
                {workout.durationMinutes && (
                  <>
                    <span>•</span>
                    <span data-testid={`text-duration-${workout.id}`}>
                      {workout.durationMinutes} min
                    </span>
                  </>
                )}
              </div>
            </div>
            <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </CardHeader>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="space-y-4 pt-0">
            {(() => {
              const grouped: { superset?: string; exercises: WorkoutExercise[] }[] = [];
              const processed = new Set<string>();
              
              exercises.forEach((exercise) => {
                if (processed.has(exercise.id)) return;
                
                if (exercise.supersetGroup) {
                  const supersetExercises = exercises.filter(e => 
                    e.supersetGroup === exercise.supersetGroup && !processed.has(e.id)
                  );
                  supersetExercises.forEach(e => processed.add(e.id));
                  grouped.push({ superset: exercise.supersetGroup, exercises: supersetExercises });
                } else {
                  processed.add(exercise.id);
                  grouped.push({ exercises: [exercise] });
                }
              });
              
              return grouped.map((group, groupIdx) => (
                <div key={groupIdx} className="border-t pt-4 first:border-0 first:pt-0">
                  {group.superset && (
                    <div className="flex items-center gap-2 mb-3">
                      <Badge variant="secondary" className="text-sm">
                        <Link2 className="w-3 h-3 mr-1" />
                        Superset
                      </Badge>
                    </div>
                  )}
                  <div className={group.superset ? "space-y-4 border-l-2 border-primary pl-4" : "space-y-4"}>
                    {group.exercises.map((exercise) => (
                      <div key={exercise.id}>
                        <h4 className="font-semibold mb-2">{exercise.exerciseName}</h4>
                        <div className="space-y-1">
                          {exercise.sets.map((set, setIdx) => (
                            <div key={setIdx} className="flex gap-4 text-sm">
                              <span className="text-muted-foreground w-16">Set {setIdx + 1}:</span>
                              {set.reps && <span>{set.reps} reps</span>}
                              {set.weight && <span className="text-muted-foreground">@ {set.weight} lbs</span>}
                              {set.duration && <span>{set.duration} min</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ));
            })()}
            
            {workout.notes && (
              <div className="border-t pt-4">
                <h4 className="font-semibold mb-1 text-sm">Notes</h4>
                <p className="text-sm text-muted-foreground">{workout.notes}</p>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
