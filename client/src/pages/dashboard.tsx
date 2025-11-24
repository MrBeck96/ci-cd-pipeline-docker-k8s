import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, TrendingUp, Trophy, Calendar } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, subDays, startOfDay, isWithinInterval } from "date-fns";
import type { Workout } from "@shared/schema";

export default function Dashboard() {
  const { data: workouts, isLoading } = useQuery<Workout[]>({
    queryKey: ["/api/workouts"],
  });

  const stats = {
    totalWorkouts: workouts?.length || 0,
    thisWeek: workouts?.filter(w => 
      isWithinInterval(new Date(w.date), {
        start: startOfDay(subDays(new Date(), 7)),
        end: new Date()
      })
    ).length || 0,
    currentStreak: calculateStreak(workouts || []),
    personalRecords: 0,
  };

  const workoutFrequencyData = generateWorkoutFrequencyData(workouts || []);
  const categoryData = generateCategoryData(workouts || []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <Activity className="w-12 h-12 mx-auto text-primary animate-pulse" />
          <p className="text-muted-foreground">Loading your fitness data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-bold text-4xl mb-2" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground">Track your progress and stay motivated</p>
      </div>

      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <Card className="hover-elevate" data-testid="card-stat-workouts">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Workouts</CardTitle>
            <Activity className="w-5 h-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display font-bold text-4xl" data-testid="text-total-workouts">{stats.totalWorkouts}</div>
            <p className="text-xs text-muted-foreground mt-1">All time</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate" data-testid="card-stat-week">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <Calendar className="w-5 h-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display font-bold text-4xl" data-testid="text-week-workouts">{stats.thisWeek}</div>
            <p className="text-xs text-muted-foreground mt-1">Last 7 days</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate" data-testid="card-stat-streak">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <TrendingUp className="w-5 h-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display font-bold text-4xl" data-testid="text-streak">{stats.currentStreak}</div>
            <p className="text-xs text-muted-foreground mt-1">Days in a row</p>
          </CardContent>
        </Card>

        <Card className="hover-elevate" data-testid="card-stat-records">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Personal Records</CardTitle>
            <Trophy className="w-5 h-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="font-display font-bold text-4xl" data-testid="text-records">{stats.personalRecords}</div>
            <p className="text-xs text-muted-foreground mt-1">Achievements</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card data-testid="card-frequency-chart">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Workout Frequency</CardTitle>
            <p className="text-sm text-muted-foreground">Last 30 days activity</p>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={workoutFrequencyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    dataKey="date" 
                    className="text-xs"
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis 
                    className="text-xs"
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px',
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="count" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    dot={{ fill: 'hsl(var(--primary))' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-category-chart">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Training Split</CardTitle>
            <p className="text-sm text-muted-foreground">Workouts by category</p>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    dataKey="category" 
                    className="text-xs"
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <YAxis 
                    className="text-xs"
                    tick={{ fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px',
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {workouts && workouts.length === 0 && (
        <Card className="border-dashed" data-testid="card-empty-state">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Activity className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="font-display font-semibold text-xl mb-2">No workouts yet</h3>
            <p className="text-muted-foreground max-w-md">
              Start your fitness journey by logging your first workout. Track your progress and watch yourself improve!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function calculateStreak(workouts: Workout[]): number {
  if (workouts.length === 0) return 0;
  
  const sortedDates = workouts
    .map(w => startOfDay(new Date(w.date)).getTime())
    .sort((a, b) => b - a);
  
  const uniqueDates = Array.from(new Set(sortedDates));
  
  let streak = 0;
  const today = startOfDay(new Date()).getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;
  
  for (let i = 0; i < uniqueDates.length; i++) {
    const expectedDate = today - (streak * oneDayMs);
    if (uniqueDates[i] === expectedDate) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}

function generateWorkoutFrequencyData(workouts: Workout[]) {
  const data = [];
  for (let i = 29; i >= 0; i--) {
    const date = subDays(new Date(), i);
    const dateStr = format(date, 'MM/dd');
    const count = workouts.filter(w => 
      format(new Date(w.date), 'MM/dd/yyyy') === format(date, 'MM/dd/yyyy')
    ).length;
    data.push({ date: dateStr, count });
  }
  return data;
}

function generateCategoryData(workouts: Workout[]) {
  const categories = ['Strength', 'Cardio', 'Flexibility'];
  return categories.map(cat => ({
    category: cat,
    count: workouts.filter(w => w.category.toLowerCase() === cat.toLowerCase()).length
  }));
}
