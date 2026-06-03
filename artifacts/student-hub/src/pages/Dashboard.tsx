import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import {
  useGetDashboardSummary,
  useGetUpcomingAssignments,
  useListTasks,
  useListClasses,
  useCreatePomodoroSession,
  getGetDashboardSummaryQueryKey,
  getListPomodoroSessionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  CheckCircle2,
  ClipboardList,
  CalendarClock,
  GraduationCap,
  Timer,
  Play,
  Pause,
  RotateCcw,
  AlertCircle,
  BookOpen,
} from "lucide-react";

const WORK_DURATION = 25 * 60;
const BREAK_DURATION = 5 * 60;

function PomodoroWidget() {
  const [timeLeft, setTimeLeft] = useState(WORK_DURATION);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const queryClient = useQueryClient();
  const createSession = useCreatePomodoroSession();

  const total = isBreak ? BREAK_DURATION : WORK_DURATION;
  const progress = ((total - timeLeft) / total) * 100;

  const handleComplete = useCallback(() => {
    if (!isBreak) {
      createSession.mutate(
        { data: { duration: 25, label: "Focus session" } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListPomodoroSessionsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          },
        }
      );
    }
    setIsBreak((b) => !b);
    setTimeLeft(isBreak ? WORK_DURATION : BREAK_DURATION);
    setIsRunning(false);
  }, [isBreak, createSession, queryClient]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(interval);
          handleComplete();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, handleComplete]);

  const reset = () => {
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(WORK_DURATION);
  };

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Timer className="w-4 h-4 text-primary" />
          Pomodoro Timer
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-4">
          <div className="text-center">
            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
              {isBreak ? "Break" : "Focus"}
            </div>
            <div className="text-4xl font-mono font-semibold tabular-nums text-foreground">
              {mins}:{secs}
            </div>
          </div>
          <Progress value={progress} className="w-full h-1.5" />
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={reset}
              data-testid="button-reset-pomodoro"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              onClick={() => setIsRunning((r) => !r)}
              className="px-6"
              data-testid="button-toggle-pomodoro"
            >
              {isRunning ? <Pause className="w-3.5 h-3.5 mr-1.5" /> : <Play className="w-3.5 h-3.5 mr-1.5" />}
              {isRunning ? "Pause" : "Start"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  loading,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  loading?: boolean;
}) {
  return (
    <Card className="border-border/60">
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-16 mt-1" />
            ) : (
              <p className="text-3xl font-semibold mt-0.5 text-foreground">{value}</p>
            )}
          </div>
          <div className={`p-2.5 rounded-xl ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: upcoming, isLoading: upcomingLoading } = useGetUpcomingAssignments();
  const { data: tasks, isLoading: tasksLoading } = useListTasks({ completed: "false" });
  const { data: classes, isLoading: classesLoading } = useListClasses();

  const today = new Date();
  const todayDow = (today.getDay() + 6) % 7;
  const todayClasses = classes?.filter((c) => c.dayOfWeek === todayDow) ?? [];

  const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const priorityColor: Record<string, string> = {
    high: "bg-red-100 text-red-700",
    medium: "bg-amber-100 text-amber-700",
    low: "bg-green-100 text-green-700",
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-semibold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          {today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Pending Tasks"
          value={summary?.pendingTasks ?? 0}
          icon={ClipboardList}
          color="bg-primary/10 text-primary"
          loading={summaryLoading}
        />
        <StatCard
          title="Due This Week"
          value={summary?.upcomingAssignments ?? 0}
          icon={CalendarClock}
          color="bg-amber-100 text-amber-600"
          loading={summaryLoading}
        />
        <StatCard
          title="GPA"
          value={summary?.gpa.toFixed(1) ?? "—"}
          icon={GraduationCap}
          color="bg-emerald-100 text-emerald-600"
          loading={summaryLoading}
        />
        <StatCard
          title="Focus Sessions"
          value={summary?.pomodoroSessionsToday ?? 0}
          icon={Timer}
          color="bg-violet-100 text-violet-600"
          loading={summaryLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming deadlines */}
          <Card className="border-border/60">
            <CardHeader className="pb-3 flex-row items-center justify-between">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Upcoming Deadlines
              </CardTitle>
              <Link href="/assignments">
                <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
              </Link>
            </CardHeader>
            <CardContent>
              {upcomingLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : upcoming?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No upcoming deadlines. You're all caught up!</p>
              ) : (
                <div className="space-y-2">
                  {upcoming?.slice(0, 5).map((a) => {
                    const due = new Date(a.dueDate);
                    const diff = Math.ceil((due.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                    return (
                      <div
                        key={a.id}
                        className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                        data-testid={`assignment-upcoming-${a.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{a.title}</p>
                          <p className="text-xs text-muted-foreground">{a.subject}</p>
                        </div>
                        <div className="flex items-center gap-2 ml-3 shrink-0">
                          <Badge
                            variant="secondary"
                            className={`text-xs ${priorityColor[a.priority ?? "medium"]}`}
                          >
                            {a.priority}
                          </Badge>
                          <span className={`text-xs font-medium ${diff <= 1 ? "text-red-600" : diff <= 3 ? "text-amber-600" : "text-muted-foreground"}`}>
                            {diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : `${diff}d`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Today's tasks */}
          <Card className="border-border/60">
            <CardHeader className="pb-3 flex-row items-center justify-between">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                Tasks to Do
              </CardTitle>
              <Link href="/tasks">
                <span className="text-xs text-primary hover:underline cursor-pointer">View all</span>
              </Link>
            </CardHeader>
            <CardContent>
              {tasksLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : tasks?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">All tasks done! Great work.</p>
              ) : (
                <div className="space-y-1">
                  {tasks?.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                      data-testid={`task-item-${t.id}`}
                    >
                      <CheckCircle2 className="w-4 h-4 text-muted-foreground/40 shrink-0" />
                      <span className="text-sm flex-1 truncate">{t.title}</span>
                      <Badge variant="secondary" className={`text-xs ${priorityColor[t.priority ?? "medium"]}`}>
                        {t.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <PomodoroWidget />

          {/* Today's classes */}
          <Card className="border-border/60">
            <CardHeader className="pb-3 flex-row items-center justify-between">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                Today's Classes
              </CardTitle>
              <Link href="/schedule">
                <span className="text-xs text-primary hover:underline cursor-pointer">Full schedule</span>
              </Link>
            </CardHeader>
            <CardContent>
              {classesLoading ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
                </div>
              ) : todayClasses.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No classes today.</p>
              ) : (
                <div className="space-y-2">
                  {todayClasses
                    .sort((a, b) => a.startTime.localeCompare(b.startTime))
                    .map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center gap-3 p-2.5 rounded-lg border border-border/50"
                        data-testid={`class-today-${c.id}`}
                      >
                        <div
                          className="w-1 self-stretch rounded-full shrink-0"
                          style={{ backgroundColor: c.color ?? "#6366f1" }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{c.subject}</p>
                          <p className="text-xs text-muted-foreground">
                            {c.startTime} – {c.endTime}{c.room ? ` · ${c.room}` : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
