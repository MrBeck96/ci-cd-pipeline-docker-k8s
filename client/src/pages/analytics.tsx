import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, Dumbbell, Activity, Target } from "lucide-react";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { useState } from "react";
import type { Workout, WorkoutExercise, Exercise } from "@shared/schema";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(var(--secondary))",
  "hsl(var(--muted))",
];

export default function Analytics() {
  const [timeRange, setTimeRange] = useState("3");

  const { data: workouts = [], isLoading: workoutsLoading } = useQuery<Workout[]>({
    queryKey: ["/api/workouts"],
  });

  const { data: workoutExercises = [], isLoading: exercisesLoading } = useQuery<WorkoutExercise[]>({
    queryKey: ["/api/workout-exercises"],
  });

  const { data: exercises = [] } = useQuery<Exercise[]>({
    queryKey: ["/api/exercises"],
  });

  if (workoutsLoading || exercisesLoading) {
    return (
      <div className="flex items-center justify-center h-full" data-testid="loading-analytics">
        <div className="text-lg">Loading analytics...</div>
      </div>
    );
  }

  const monthsAgo = parseInt(timeRange);
  const startDate = startOfMonth(subMonths(new Date(), monthsAgo - 1));
  const endDate = endOfMonth(new Date());

  const filteredWorkouts = workouts.filter(w => {
    const workoutDate = new Date(w.date);
    return workoutDate >= startDate && workoutDate <= endDate;
  });

  const filteredWorkoutIds = new Set(filteredWorkouts.map(w => w.id));
  const filteredExercises = workoutExercises.filter(e => filteredWorkoutIds.has(e.workoutId));

  const exerciseMap = new Map(exercises.map(e => [e.name, e]));

  const muscleGroupCounts = filteredExercises.reduce((acc, we) => {
    const exercise = exerciseMap.get(we.exerciseName);
    const muscleGroup = exercise?.muscleGroup || "Uncategorized";
    acc[muscleGroup] = (acc[muscleGroup] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const muscleGroupData = Object.entries(muscleGroupCounts)
    .map(([name, value], index) => ({
      name,
      value,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }))
    .sort((a, b) => b.value - a.value);

  const volumeByWeek = filteredWorkouts.reduce((acc, workout) => {
    const weekKey = format(new Date(workout.date), "MMM d");
    if (!acc[weekKey]) {
      acc[weekKey] = 0;
    }

    const workoutExercisesForWorkout = filteredExercises.filter(we => we.workoutId === workout.id);
    workoutExercisesForWorkout.forEach(we => {
      const sets = we.sets as Array<{ reps?: number; weight?: number; duration?: number }>;
      sets.forEach(set => {
        if (set.reps && set.weight) {
          acc[weekKey] += set.reps * set.weight;
        }
      });
    });

    return acc;
  }, {} as Record<string, number>);

  const volumeChartData = Object.entries(volumeByWeek)
    .map(([date, volume]) => ({
      date,
      volume: Math.round(volume),
    }))
    .slice(-12);

  const exerciseFrequency = filteredExercises.reduce((acc, we) => {
    acc[we.exerciseName] = (acc[we.exerciseName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topExercises = Object.entries(exerciseFrequency)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([name, count]) => ({
      name,
      count,
    }));

  const totalVolume = Object.values(volumeByWeek).reduce((sum, v) => sum + v, 0);
  const avgWorkoutsPerWeek = (filteredWorkouts.length / monthsAgo / 4).toFixed(1);
  const totalExercises = filteredExercises.length;
  const uniqueExercises = new Set(filteredExercises.map(e => e.exerciseName)).size;

  return (
    <div className="container mx-auto max-w-7xl p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-heading" data-testid="heading-analytics">Analytics</h1>
          <p className="text-muted-foreground">Track your progress and performance metrics</p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-[180px]" data-testid="select-time-range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1" data-testid="option-1-month">Last Month</SelectItem>
            <SelectItem value="3" data-testid="option-3-months">Last 3 Months</SelectItem>
            <SelectItem value="6" data-testid="option-6-months">Last 6 Months</SelectItem>
            <SelectItem value="12" data-testid="option-12-months">Last Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card data-testid="card-total-volume">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Volume</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-heading" data-testid="text-total-volume">
              {Math.round(totalVolume).toLocaleString()} lbs
            </div>
            <p className="text-xs text-muted-foreground">
              Weight × reps across all exercises
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-avg-workouts">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Workouts/Week</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-heading" data-testid="text-avg-workouts">
              {avgWorkoutsPerWeek}
            </div>
            <p className="text-xs text-muted-foreground">
              Based on {filteredWorkouts.length} total workouts
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-total-exercises">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Exercises</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-heading" data-testid="text-total-exercises">
              {totalExercises}
            </div>
            <p className="text-xs text-muted-foreground">
              Across all workouts
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-unique-exercises">
          <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Exercises</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-heading" data-testid="text-unique-exercises">
              {uniqueExercises}
            </div>
            <p className="text-xs text-muted-foreground">
              Different exercise types
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="muscle-groups" className="space-y-4">
        <TabsList data-testid="tabs-analytics">
          <TabsTrigger value="muscle-groups" data-testid="tab-muscle-groups">Muscle Groups</TabsTrigger>
          <TabsTrigger value="volume" data-testid="tab-volume">Volume Trends</TabsTrigger>
          <TabsTrigger value="exercises" data-testid="tab-exercises">Exercise Frequency</TabsTrigger>
        </TabsList>

        <TabsContent value="muscle-groups" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Muscle Group Distribution</CardTitle>
              <CardDescription>
                Breakdown of exercises by muscle group
              </CardDescription>
            </CardHeader>
            <CardContent>
              {muscleGroupData.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-6">
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={muscleGroupData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {muscleGroupData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="space-y-2">
                    {muscleGroupData.map((group) => (
                      <div
                        key={group.name}
                        className="flex items-center justify-between p-3 rounded-lg bg-muted"
                        data-testid={`muscle-group-${group.name.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: group.color }}
                          />
                          <span className="font-medium">{group.name}</span>
                        </div>
                        <span className="text-lg font-bold font-heading">{group.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground" data-testid="text-no-muscle-data">
                  No muscle group data available for this period
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="volume" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Training Volume Over Time</CardTitle>
              <CardDescription>
                Total weight lifted (lbs × reps) over the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              {volumeChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={350}>
                  <LineChart data={volumeChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="volume"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      name="Volume (lbs)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-muted-foreground" data-testid="text-no-volume-data">
                  No volume data available for this period
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="exercises" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Exercises by Frequency</CardTitle>
              <CardDescription>
                Most performed exercises in the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              {topExercises.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={topExercises} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={150} />
                    <Tooltip />
                    <Bar dataKey="count" fill="hsl(var(--primary))" name="Times Performed" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-muted-foreground" data-testid="text-no-exercise-data">
                  No exercise data available for this period
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
