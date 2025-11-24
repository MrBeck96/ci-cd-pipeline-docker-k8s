import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Ruler, TrendingUp, Calendar, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { insertBodyMeasurementSchema, type BodyMeasurement, type InsertBodyMeasurement } from "@shared/schema";
import { z } from "zod";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

const measurementFormSchema = insertBodyMeasurementSchema.extend({
  weight: z.coerce.number().optional(),
  bodyFatPercentage: z.coerce.number().min(0).max(100).optional(),
  chest: z.coerce.number().optional(),
  waist: z.coerce.number().optional(),
  hips: z.coerce.number().optional(),
  arms: z.coerce.number().optional(),
  legs: z.coerce.number().optional(),
});

type MeasurementFormData = z.infer<typeof measurementFormSchema>;

export default function Measurements() {
  const { toast } = useToast();
  const [selectedMetric, setSelectedMetric] = useState<string>("weight");

  const { data: measurements = [] } = useQuery<BodyMeasurement[]>({
    queryKey: ["/api/body-measurements"],
  });

  const form = useForm<MeasurementFormData>({
    resolver: zodResolver(measurementFormSchema),
    defaultValues: {
      date: new Date(),
      weight: undefined,
      bodyFatPercentage: undefined,
      chest: undefined,
      waist: undefined,
      hips: undefined,
      arms: undefined,
      legs: undefined,
    },
  });

  const createMeasurementMutation = useMutation({
    mutationFn: async (data: MeasurementFormData) => {
      const payload = {
        date: new Date(data.date).toISOString(),
        weight: data.weight?.toString(),
        bodyFatPercentage: data.bodyFatPercentage?.toString(),
        chest: data.chest?.toString(),
        waist: data.waist?.toString(),
        hips: data.hips?.toString(),
        arms: data.arms?.toString(),
        legs: data.legs?.toString(),
      };
      return await apiRequest("POST", "/api/body-measurements", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/body-measurements"] });
      toast({
        title: "Measurement logged!",
        description: "Your progress has been tracked.",
      });
      form.reset({
        date: new Date(),
        weight: undefined,
        bodyFatPercentage: undefined,
        chest: undefined,
        waist: undefined,
        hips: undefined,
        arms: undefined,
        legs: undefined,
      });
    },
  });

  const deleteMeasurementMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/body-measurements/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/body-measurements"] });
      toast({
        title: "Measurement deleted",
        description: "The measurement has been removed.",
      });
    },
  });

  const onSubmit = (data: MeasurementFormData) => {
    const hasAnyMeasurement = data.weight || data.bodyFatPercentage || data.chest || 
                              data.waist || data.hips || data.arms || data.legs;
    
    if (!hasAnyMeasurement) {
      toast({
        title: "No measurements entered",
        description: "Please enter at least one measurement.",
        variant: "destructive",
      });
      return;
    }

    createMeasurementMutation.mutate(data);
  };

  const sortedMeasurements = [...measurements].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const chartData = sortedMeasurements.map(m => ({
    date: format(new Date(m.date), "MMM d"),
    weight: m.weight ? parseFloat(m.weight) : undefined,
    bodyFat: m.bodyFatPercentage ? parseFloat(m.bodyFatPercentage) : undefined,
    chest: m.chest ? parseFloat(m.chest) : undefined,
    waist: m.waist ? parseFloat(m.waist) : undefined,
    hips: m.hips ? parseFloat(m.hips) : undefined,
    arms: m.arms ? parseFloat(m.arms) : undefined,
    legs: m.legs ? parseFloat(m.legs) : undefined,
  }));

  const latestMeasurement = sortedMeasurements[sortedMeasurements.length - 1];
  const previousMeasurement = sortedMeasurements[sortedMeasurements.length - 2];

  const calculateChange = (current: string | number | null | undefined, previous: string | number | null | undefined) => {
    if (!current || !previous) return null;
    const currentNum = typeof current === 'string' ? parseFloat(current) : current;
    const previousNum = typeof previous === 'string' ? parseFloat(previous) : previous;
    const change = currentNum - previousNum;
    const percentage = ((change / previousNum) * 100).toFixed(1);
    return { value: change.toFixed(1), percentage, isPositive: change > 0 };
  };

  const stats = [
    {
      label: "Weight",
      value: latestMeasurement?.weight,
      unit: "lbs",
      change: calculateChange(latestMeasurement?.weight, previousMeasurement?.weight),
      key: "weight" as const,
    },
    {
      label: "Body Fat %",
      value: latestMeasurement?.bodyFatPercentage,
      unit: "%",
      change: calculateChange(latestMeasurement?.bodyFatPercentage, previousMeasurement?.bodyFatPercentage),
      key: "bodyFatPercentage" as const,
    },
    {
      label: "Waist",
      value: latestMeasurement?.waist,
      unit: "in",
      change: calculateChange(latestMeasurement?.waist, previousMeasurement?.waist),
      key: "waist" as const,
    },
    {
      label: "Chest",
      value: latestMeasurement?.chest,
      unit: "in",
      change: calculateChange(latestMeasurement?.chest, previousMeasurement?.chest),
      key: "chest" as const,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-4xl mb-2" data-testid="text-measurements-title">
          Body Measurements
        </h1>
        <p className="text-muted-foreground">Track your physical progress over time</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} data-testid={`card-stat-${stat.key}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-1 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
              <Ruler className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="font-display text-2xl font-bold" data-testid={`text-${stat.key}-value`}>
                {stat.value ? `${stat.value}${stat.unit}` : "—"}
              </div>
              {stat.change && (
                <p className={`text-xs flex items-center gap-1 ${stat.change.isPositive ? "text-red-600" : "text-green-600"}`}>
                  <TrendingUp className="h-3 w-3" />
                  {stat.change.isPositive ? "+" : ""}{stat.change.value}{stat.unit} ({stat.change.percentage}%)
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card data-testid="card-log-measurement">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Log New Measurement</CardTitle>
            <CardDescription>Enter your current measurements</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => {
                    const dateValue = field.value instanceof Date && !isNaN(field.value.getTime()) 
                      ? format(field.value, "yyyy-MM-dd") 
                      : format(new Date(), "yyyy-MM-dd");
                    
                    return (
                      <FormItem>
                        <FormLabel>Date</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="date"
                              className="pl-10"
                              value={dateValue}
                              onChange={(e) => field.onChange(new Date(e.target.value))}
                              data-testid="input-date"
                            />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weight (lbs)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="175"
                            {...field}
                            value={field.value ?? ""}
                            data-testid="input-weight"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bodyFatPercentage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Body Fat %</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="15"
                            {...field}
                            value={field.value ?? ""}
                            data-testid="input-bodyfat"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="chest"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Chest (in)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="40"
                            {...field}
                            value={field.value ?? ""}
                            data-testid="input-chest"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="waist"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Waist (in)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="32"
                            {...field}
                            value={field.value ?? ""}
                            data-testid="input-waist"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="hips"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hips (in)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="38"
                            {...field}
                            value={field.value ?? ""}
                            data-testid="input-hips"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="arms"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Arms (in)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="15"
                            {...field}
                            value={field.value ?? ""}
                            data-testid="input-arms"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="legs"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Legs (in)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="24"
                            {...field}
                            value={field.value ?? ""}
                            data-testid="input-legs"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={createMeasurementMutation.isPending}
                  data-testid="button-save-measurement"
                >
                  {createMeasurementMutation.isPending ? "Saving..." : "Save Measurement"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card data-testid="card-progress-chart">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Progress Chart</CardTitle>
            <CardDescription>Visualize your body composition changes</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 mb-4 flex-wrap">
              {[
                { key: "weight", label: "Weight" },
                { key: "bodyFat", label: "Body Fat" },
                { key: "waist", label: "Waist" },
                { key: "chest", label: "Chest" },
              ].map((metric) => (
                <Button
                  key={metric.key}
                  variant={selectedMetric === metric.key ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedMetric(metric.key)}
                  data-testid={`button-select-${metric.key}`}
                >
                  {metric.label}
                </Button>
              ))}
            </div>

            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey={selectedMetric}
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--primary))" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                <p>No measurement data yet. Start logging to see your progress!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-measurement-history">
        <CardHeader>
          <CardTitle className="font-display text-2xl">Measurement History</CardTitle>
          <CardDescription>All recorded measurements</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sortedMeasurements.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No measurements recorded yet. Add your first measurement above!
              </p>
            ) : (
              <div className="space-y-2">
                {[...sortedMeasurements].reverse().map((measurement) => (
                  <div
                    key={measurement.id}
                    className="flex items-center justify-between p-4 rounded-lg border"
                    data-testid={`measurement-entry-${measurement.id}`}
                  >
                    <div className="space-y-1">
                      <p className="font-medium">{format(new Date(measurement.date), "PPP")}</p>
                      <div className="flex gap-4 text-sm text-muted-foreground flex-wrap">
                        {measurement.weight && <span>Weight: {measurement.weight}lbs</span>}
                        {measurement.bodyFatPercentage && <span>BF: {measurement.bodyFatPercentage}%</span>}
                        {measurement.chest && <span>Chest: {measurement.chest}in</span>}
                        {measurement.waist && <span>Waist: {measurement.waist}in</span>}
                        {measurement.hips && <span>Hips: {measurement.hips}in</span>}
                        {measurement.arms && <span>Arms: {measurement.arms}in</span>}
                        {measurement.legs && <span>Legs: {measurement.legs}in</span>}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMeasurementMutation.mutate(measurement.id)}
                      data-testid={`button-delete-${measurement.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
