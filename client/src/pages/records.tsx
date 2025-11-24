import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import type { WorkoutExercise } from "@shared/schema";

type PersonalRecord = {
  exerciseName: string;
  maxWeight: number;
  reps: number;
  date: string;
};

export default function Records() {
  const { data: allExercises, isLoading } = useQuery<WorkoutExercise[]>({
    queryKey: ["/api/workout-exercises"],
  });

  const personalRecords = calculatePersonalRecords(allExercises || []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Trophy className="w-12 h-12 mx-auto text-primary animate-pulse" />
          <p className="text-muted-foreground">Loading your achievements...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-4xl mb-2" data-testid="text-records-title">Personal Records</h1>
        <p className="text-muted-foreground">Your strength milestones and achievements</p>
      </div>

      {personalRecords.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {personalRecords.map((record, index) => (
            <Card 
              key={index} 
              className="hover-elevate border-primary/20 bg-gradient-to-br from-primary/5 to-transparent"
              data-testid={`card-pr-${index}`}
            >
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-lg">{record.exerciseName}</CardTitle>
                <Trophy className="w-6 h-6 text-primary" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="font-display font-bold text-5xl text-primary" data-testid={`text-pr-weight-${index}`}>
                    {record.maxWeight}
                    <span className="text-2xl ml-1 text-muted-foreground">lbs</span>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">
                      {record.reps} reps
                    </Badge>
                    <TrendingUp className="w-3 h-3 text-primary" />
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Achieved on {format(new Date(record.date), 'MMM d, yyyy')}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed" data-testid="card-no-records">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Trophy className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="font-display font-semibold text-xl mb-2">No personal records yet</h3>
            <p className="text-muted-foreground max-w-md">
              Keep logging your strength training workouts with weights to track your personal bests!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function calculatePersonalRecords(exercises: WorkoutExercise[]): PersonalRecord[] {
  const recordsByExercise = new Map<string, PersonalRecord>();

  exercises.forEach((exercise) => {
    exercise.sets.forEach((set) => {
      if (!set.weight || !set.reps) return;

      const existing = recordsByExercise.get(exercise.exerciseName);
      
      if (!existing || set.weight > existing.maxWeight) {
        recordsByExercise.set(exercise.exerciseName, {
          exerciseName: exercise.exerciseName,
          maxWeight: set.weight,
          reps: set.reps,
          date: new Date().toISOString(),
        });
      }
    });
  });

  return Array.from(recordsByExercise.values())
    .sort((a, b) => b.maxWeight - a.maxWeight);
}
