import { useState } from "react";
import {
  useListClasses,
  useCreateClass,
  useUpdateClass,
  useDeleteClass,
  getListClassesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Pencil, CalendarDays } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const CLASS_COLORS = [
  "#6366f1", "#10b981", "#f59e0b", "#3b82f6",
  "#ec4899", "#8b5cf6", "#ef4444", "#06b6d4",
];

type ClassForm = {
  subject: string;
  teacher: string;
  room: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  color: string;
};

const defaultForm: ClassForm = {
  subject: "",
  teacher: "",
  room: "",
  dayOfWeek: "0",
  startTime: "09:00",
  endTime: "10:00",
  color: "#6366f1",
};

export default function Schedule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ClassForm>(defaultForm);

  const { data: classes, isLoading } = useListClasses();
  const createClass = useCreateClass();
  const updateClass = useUpdateClass();
  const deleteClass = useDeleteClass();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListClassesQueryKey() });

  const openCreate = () => {
    setEditId(null);
    setForm(defaultForm);
    setOpen(true);
  };

  const openEdit = (c: NonNullable<typeof classes>[0]) => {
    setEditId(c.id);
    setForm({
      subject: c.subject,
      teacher: c.teacher ?? "",
      room: c.room ?? "",
      dayOfWeek: String(c.dayOfWeek),
      startTime: c.startTime,
      endTime: c.endTime,
      color: c.color ?? "#6366f1",
    });
    setOpen(true);
  };

  const handleSubmit = () => {
    if (!form.subject.trim()) return;
    const data = {
      subject: form.subject.trim(),
      teacher: form.teacher || undefined,
      room: form.room || undefined,
      dayOfWeek: parseInt(form.dayOfWeek, 10),
      startTime: form.startTime,
      endTime: form.endTime,
      color: form.color,
    };
    if (editId !== null) {
      updateClass.mutate({ id: editId, data }, {
        onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Class updated" }); },
      });
    } else {
      createClass.mutate({ data }, {
        onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Class added" }); },
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteClass.mutate({ id }, { onSuccess: () => { invalidate(); toast({ title: "Class removed" }); } });
  };

  const classesByDay = DAYS.map((_, dow) =>
    (classes ?? []).filter((c) => c.dayOfWeek === dow).sort((a, b) => a.startTime.localeCompare(b.startTime))
  );

  const today = (new Date().getDay() + 6) % 7;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-semibold">Schedule</h1>
          <p className="text-muted-foreground mt-1">Your weekly class timetable</p>
        </div>
        <Button onClick={openCreate} data-testid="button-add-class">
          <Plus className="w-4 h-4 mr-2" />
          Add Class
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-3">
          {DAYS.map((day, dow) => (
            <div key={dow} className="space-y-2">
              <div className={`text-center py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider ${today === dow ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                <span className="hidden md:inline">{day}</span>
                <span className="md:hidden">{SHORT_DAYS[dow]}</span>
              </div>
              {classesByDay[dow].length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/50 h-20 flex items-center justify-center">
                  <span className="text-xs text-muted-foreground/50">Free</span>
                </div>
              ) : (
                classesByDay[dow].map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-border/60 bg-card p-2.5 group relative overflow-hidden"
                    data-testid={`class-card-${c.id}`}
                  >
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
                      style={{ backgroundColor: c.color ?? "#6366f1" }}
                    />
                    <div className="pl-2">
                      <p className="text-xs font-semibold leading-tight truncate">{c.subject}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{c.startTime}–{c.endTime}</p>
                      {c.room && <p className="text-xs text-muted-foreground">{c.room}</p>}
                    </div>
                    <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        className="p-0.5 rounded hover:bg-muted"
                        onClick={() => openEdit(c)}
                        data-testid={`button-edit-class-${c.id}`}
                      >
                        <Pencil className="w-2.5 h-2.5 text-muted-foreground" />
                      </button>
                      <button
                        className="p-0.5 rounded hover:bg-muted"
                        onClick={() => handleDelete(c.id)}
                        data-testid={`button-delete-class-${c.id}`}
                      >
                        <Trash2 className="w-2.5 h-2.5 text-destructive" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ))}
        </div>
      )}

      {!isLoading && classes?.length === 0 && (
        <Card className="border-dashed border-border/60">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CalendarDays className="w-10 h-10 text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground text-sm">No classes yet. Add your first class.</p>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId !== null ? "Edit Class" : "Add Class"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} placeholder="e.g. Mathematics" data-testid="input-class-subject" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Teacher (optional)</Label>
                <Input value={form.teacher} onChange={(e) => setForm((f) => ({ ...f, teacher: e.target.value }))} placeholder="e.g. Dr. Smith" data-testid="input-class-teacher" />
              </div>
              <div className="space-y-1.5">
                <Label>Room (optional)</Label>
                <Input value={form.room} onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))} placeholder="e.g. Room 201" data-testid="input-class-room" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Day</Label>
              <Select value={form.dayOfWeek} onValueChange={(v) => setForm((f) => ({ ...f, dayOfWeek: v }))}>
                <SelectTrigger data-testid="select-class-day">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DAYS.map((d, i) => <SelectItem key={i} value={String(i)}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Time</Label>
                <Input type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} data-testid="input-class-start" />
              </div>
              <div className="space-y-1.5">
                <Label>End Time</Label>
                <Input type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} data-testid="input-class-end" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex gap-2 flex-wrap">
                {CLASS_COLORS.map((color) => (
                  <button
                    key={color}
                    className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${form.color === color ? "border-foreground scale-110" : "border-transparent"}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setForm((f) => ({ ...f, color }))}
                    data-testid={`button-color-${color}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!form.subject.trim()} data-testid="button-save-class">
              {editId !== null ? "Save Changes" : "Add Class"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
