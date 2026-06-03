import { useState, useEffect, useCallback } from "react";
import {
  useListPomodoroSessions,
  useCreatePomodoroSession,
  getListPomodoroSessionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Play, Pause, RotateCcw, Timer, CheckCircle2 } from "lucide-react";

const PRESETS = [
  { label: "Focus", work: 25, break_: 5 },
  { label: "Long", work: 50, break_: 10 },
  { label: "Short", work: 15, break_: 3 },
];

export default function Pomodoro() {
  const queryClient = useQueryClient();
  const [preset, setPreset] = useState(0);
  const [customWork, setCustomWork] = useState("25");
  const [isCustom, setIsCustom] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);

  const workMins = isCustom ? (parseInt(customWork, 10) || 25) : PRESETS[preset].work;
  const breakMins = isCustom ? 5 : PRESETS[preset].break_;
  const [timeLeft, setTimeLeft] = useState(workMins * 60);

  const { data: sessions, isLoading } = useListPomodoroSessions();
  const createSession = useCreatePomodoroSession();

  const total = isBreak ? breakMins * 60 : workMins * 60;
  const progress = ((total - timeLeft) / total) * 100;

  const handleComplete = useCallback(() => {
    setIsRunning(false);
    if (!isBreak) {
      setSessionCount((c) => c + 1);
      createSession.mutate(
        { data: { duration: workMins, label: isCustom ? "Custom session" : `${PRESETS[preset].label} session` } },
        {
          onSuccess: () => queryClient.invalidateQueries({ queryKey: getListPomodoroSessionsQueryKey() }),
        }
      );
    }
    setIsBreak((b) => !b);
    setTimeLeft(isBreak ? workMins * 60 : breakMins * 60);
  }, [isBreak, workMins, breakMins, isCustom, preset, createSession, queryClient]);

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
    setTimeLeft(workMins * 60);
  };

  const selectPreset = (i: number) => {
    setIsCustom(false);
    setPreset(i);
    setIsRunning(false);
    setIsBreak(false);
    setTimeLeft(PRESETS[i].work * 60);
  };

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secs = String(timeLeft % 60).padStart(2, "0");

  const todayCount = sessions?.filter((s) => {
    const d = new Date(s.createdAt);
    const now = new Date();
    return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length ?? 0;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-semibold">Pomodoro</h1>
        <p className="text-muted-foreground mt-1">Stay focused with timed study sessions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timer */}
        <div className="lg:col-span-2">
          <Card className="border-border/60">
            <CardContent className="pt-8 pb-8">
              {/* Preset buttons */}
              <div className="flex gap-2 justify-center mb-8">
                {PRESETS.map((p, i) => (
                  <Button
                    key={i}
                    variant={!isCustom && preset === i ? "default" : "outline"}
                    size="sm"
                    onClick={() => selectPreset(i)}
                    data-testid={`button-preset-${p.label.toLowerCase()}`}
                  >
                    {p.label} ({p.work}m)
                  </Button>
                ))}
                <Button
                  variant={isCustom ? "default" : "outline"}
                  size="sm"
                  onClick={() => { setIsCustom(true); setIsRunning(false); setIsBreak(false); setTimeLeft((parseInt(customWork, 10) || 25) * 60); }}
                  data-testid="button-preset-custom"
                >
                  Custom
                </Button>
              </div>

              {isCustom && (
                <div className="flex justify-center mb-6">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="custom-work" className="text-sm">Work (min):</Label>
                    <Input
                      id="custom-work"
                      type="number"
                      value={customWork}
                      min="1"
                      max="120"
                      className="w-20"
                      onChange={(e) => {
                        setCustomWork(e.target.value);
                        if (!isRunning) setTimeLeft((parseInt(e.target.value, 10) || 25) * 60);
                      }}
                      data-testid="input-custom-duration"
                    />
                  </div>
                </div>
              )}

              {/* Mode indicator */}
              <div className="text-center mb-4">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${isBreak ? "bg-emerald-100 text-emerald-700" : "bg-primary/10 text-primary"}`}>
                  {isBreak ? "Break Time" : "Focus Time"}
                </span>
              </div>

              {/* Countdown */}
              <div className="flex flex-col items-center gap-6">
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <svg className="w-48 h-48 -rotate-90" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="22" fill="none" stroke="hsl(var(--border))" strokeWidth="2" />
                    <circle
                      cx="24"
                      cy="24"
                      r="22"
                      fill="none"
                      stroke={isBreak ? "#10b981" : "hsl(var(--primary))"}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 22}`}
                      strokeDashoffset={`${2 * Math.PI * 22 * (1 - progress / 100)}`}
                      className="transition-all duration-1000"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <div className="text-5xl font-mono font-semibold tabular-nums text-foreground">{mins}:{secs}</div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={reset}
                    data-testid="button-reset-timer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                  <Button
                    size="lg"
                    className="px-10"
                    onClick={() => setIsRunning((r) => !r)}
                    data-testid="button-toggle-timer"
                  >
                    {isRunning ? (
                      <><Pause className="w-4 h-4 mr-2" /> Pause</>
                    ) : (
                      <><Play className="w-4 h-4 mr-2" /> {timeLeft < total ? "Resume" : "Start"}</>
                    )}
                  </Button>
                </div>

                {sessionCount > 0 && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    {sessionCount} session{sessionCount !== 1 ? "s" : ""} completed this run
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Session history */}
        <div>
          <Card className="border-border/60 h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <Timer className="w-4 h-4 text-primary" />
                Session History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4 p-3 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">Today</p>
                <p className="text-2xl font-semibold mt-0.5">{todayCount} sessions</p>
                <p className="text-xs text-muted-foreground">{todayCount * workMins} min of focus</p>
              </div>
              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : sessions?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No sessions yet. Start your first one!</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {[...(sessions ?? [])].reverse().map((s) => {
                    const d = new Date(s.createdAt);
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                        data-testid={`session-row-${s.id}`}
                      >
                        <div>
                          <p className="text-xs font-medium">{s.label ?? "Focus session"}</p>
                          <p className="text-xs text-muted-foreground">
                            {d.toLocaleDateString()} {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-primary">{s.duration}m</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
