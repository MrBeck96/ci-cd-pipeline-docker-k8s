import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon, Trophy, TrendingUp, Flame } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, parseISO, differenceInDays, startOfWeek, endOfWeek, addMonths, subMonths } from "date-fns";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import type { Workout } from "@shared/schema";

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const { data: workouts = [], isLoading } = useQuery<Workout[]>({
    queryKey: ["/api/workouts"],
  });

  const workoutDates = workouts.map(w => parseISO(w.date));
  
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const workoutsOnDate = (date: Date) => {
    return workouts.filter(w => {
      const workoutDate = parseISO(w.date);
      return isSameDay(workoutDate, date);
    });
  };

  const hasWorkout = (date: Date) => {
    return workoutDates.some(d => isSameDay(d, date));
  };

  const calculateStreaks = () => {
    if (workoutDates.length === 0) return { current: 0, longest: 0 };

    const sortedDates = [...workoutDates].sort((a, b) => b.getTime() - a.getTime());
    const today = new Date();
    
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let lastDate: Date | null = null;

    const hasWorkoutToday = sortedDates.some(d => isSameDay(d, today));
    const hasWorkoutYesterday = sortedDates.some(d => differenceInDays(today, d) === 1);
    
    if (hasWorkoutToday || hasWorkoutYesterday) {
      for (const date of sortedDates) {
        if (lastDate === null) {
          tempStreak = 1;
          currentStreak = 1;
        } else {
          const dayDiff = differenceInDays(lastDate, date);
          if (dayDiff === 1) {
            tempStreak++;
            currentStreak = tempStreak;
          } else {
            break;
          }
        }
        lastDate = date;
      }
    }

    lastDate = null;
    tempStreak = 0;
    for (const date of sortedDates) {
      if (lastDate === null) {
        tempStreak = 1;
      } else {
        const dayDiff = differenceInDays(lastDate, date);
        if (dayDiff === 1) {
          tempStreak++;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
      lastDate = date;
    }
    longestStreak = Math.max(longestStreak, tempStreak);

    return { current: currentStreak, longest: longestStreak };
  };

  const calculateConsistency = () => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const workoutsThisMonth = workouts.filter(w => {
      const date = parseISO(w.date);
      return date >= monthStart && date <= now;
    }).length;

    const daysSinceStart = Math.ceil(differenceInDays(now, monthStart)) + 1;
    const weeksThisMonth = daysSinceStart / 7;
    const avgPerWeek = weeksThisMonth > 0 ? (workoutsThisMonth / weeksThisMonth).toFixed(1) : "0.0";

    return {
      total: workouts.length,
      thisMonth: workoutsThisMonth,
      avgPerWeek,
    };
  };

  const streaks = calculateStreaks();
  const consistency = calculateConsistency();

  const selectedWorkouts = selectedDate ? workoutsOnDate(selectedDate) : [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading calendar...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl p-4 md:p-6 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl md:text-4xl font-bold font-heading">Workout Calendar</h1>
        <p className="text-base text-muted-foreground">Track your consistency and streaks</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card data-testid="card-current-streak">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Flame className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-current-streak">{streaks.current} days</div>
            <p className="text-xs text-muted-foreground mt-1">Keep it going!</p>
          </CardContent>
        </Card>

        <Card data-testid="card-longest-streak">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Longest Streak</CardTitle>
            <Trophy className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-longest-streak">{streaks.longest} days</div>
            <p className="text-xs text-muted-foreground mt-1">Personal best</p>
          </CardContent>
        </Card>

        <Card data-testid="card-this-month">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-workouts-this-month">{consistency.thisMonth} workouts</div>
            <p className="text-xs text-muted-foreground mt-1">{consistency.avgPerWeek}/week average</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5" />
                {format(currentMonth, "MMMM yyyy")}
              </CardTitle>
              <CardDescription className="mt-1">
                {consistency.total} total workouts
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                data-testid="button-previous-month"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(new Date())}
                data-testid="button-today"
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                data-testid="button-next-month"
              >
                Next
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
              <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                {day}
              </div>
            ))}

            {calendarDays.map((day, index) => {
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isToday = isSameDay(day, new Date());
              const hasWorkoutDay = hasWorkout(day);
              const isSelected = selectedDate && isSameDay(day, selectedDate);

              return (
                <button
                  key={index}
                  onClick={() => setSelectedDate(day)}
                  disabled={!hasWorkoutDay}
                  data-testid={`calendar-day-${format(day, "yyyy-MM-dd")}`}
                  className={`
                    aspect-square p-2 rounded-md text-sm transition-colors relative
                    ${!isCurrentMonth ? "text-muted-foreground/40" : ""}
                    ${isToday ? "ring-2 ring-primary" : ""}
                    ${hasWorkoutDay ? "bg-primary/10 hover-elevate cursor-pointer font-medium" : "cursor-default"}
                    ${isSelected ? "bg-primary/20" : ""}
                  `}
                >
                  <span className={isToday ? "font-bold" : ""}>{format(day, "d")}</span>
                  {hasWorkoutDay && (
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedDate && selectedWorkouts.length > 0 && (
            <div className="mt-6 pt-6 border-t">
              <h3 className="font-semibold mb-4" data-testid="text-selected-date">
                {format(selectedDate, "EEEE, MMMM d, yyyy")}
              </h3>
              <div className="space-y-4">
                {selectedWorkouts.map((workout) => (
                  <Card key={workout.id} className="overflow-hidden" data-testid={`workout-preview-${workout.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base">
                            {workout.category.charAt(0).toUpperCase() + workout.category.slice(1)} Workout
                          </CardTitle>
                          {workout.durationMinutes && (
                            <CardDescription className="mt-1">
                              Duration: {workout.durationMinutes} min
                            </CardDescription>
                          )}
                        </div>
                        <Badge variant="secondary" data-testid={`badge-category-${workout.category}`}>
                          {workout.category}
                        </Badge>
                      </div>
                    </CardHeader>
                    {workout.notes && (
                      <CardContent className="pt-0">
                        <p className="text-sm text-muted-foreground">{workout.notes}</p>
                      </CardContent>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
