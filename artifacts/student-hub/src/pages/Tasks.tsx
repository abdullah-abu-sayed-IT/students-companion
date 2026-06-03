import { useState } from "react";
import {
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  getListTasksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Pencil, ClipboardList } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Priority = "low" | "medium" | "high";

const priorityColor: Record<Priority, string> = {
  high: "bg-red-100 text-red-700 border-red-200",
  medium: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-green-100 text-green-700 border-green-200",
};

export default function Tasks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");
  const [open, setOpen] = useState(false);
  const [editTask, setEditTask] = useState<{ id: number; title: string; description?: string | null; priority: Priority; dueDate?: string | null } | null>(null);
  const [form, setForm] = useState({ title: "", description: "", priority: "medium" as Priority, dueDate: "" });

  const params = filter === "pending" ? { completed: "false" } : filter === "done" ? { completed: "true" } : {};
  const { data: tasks, isLoading } = useListTasks(params, { query: { queryKey: getListTasksQueryKey(params) } });
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey({ completed: "false" }) });
    queryClient.invalidateQueries({ queryKey: getListTasksQueryKey({ completed: "true" }) });
  };

  const openCreate = () => {
    setEditTask(null);
    setForm({ title: "", description: "", priority: "medium", dueDate: "" });
    setOpen(true);
  };

  const openEdit = (t: typeof editTask) => {
    setEditTask(t);
    setForm({
      title: t!.title,
      description: t!.description ?? "",
      priority: (t!.priority as Priority) ?? "medium",
      dueDate: t!.dueDate ?? "",
    });
    setOpen(true);
  };

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    const data = {
      title: form.title.trim(),
      description: form.description || undefined,
      priority: form.priority,
      dueDate: form.dueDate || undefined,
    };
    if (editTask) {
      updateTask.mutate(
        { id: editTask.id, data },
        {
          onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Task updated" }); },
        }
      );
    } else {
      createTask.mutate(
        { data },
        {
          onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Task added" }); },
        }
      );
    }
  };

  const toggleComplete = (id: number, completed: boolean) => {
    updateTask.mutate({ id, data: { completed } }, { onSuccess: invalidate });
  };

  const handleDelete = (id: number) => {
    deleteTask.mutate({ id }, { onSuccess: () => { invalidate(); toast({ title: "Task deleted" }); } });
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-semibold">Tasks</h1>
          <p className="text-muted-foreground mt-1">Manage your daily to-do list</p>
        </div>
        <Button onClick={openCreate} data-testid="button-add-task">
          <Plus className="w-4 h-4 mr-2" />
          Add Task
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(["all", "pending", "done"] as const).map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className="capitalize"
            data-testid={`button-filter-${f}`}
          >
            {f}
          </Button>
        ))}
      </div>

      {/* Task list */}
      <div className="space-y-2">
        {isLoading ? (
          [...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)
        ) : tasks?.length === 0 ? (
          <Card className="border-dashed border-border/60">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <ClipboardList className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm">No tasks here. Add one to get started.</p>
            </CardContent>
          </Card>
        ) : (
          tasks?.map((t, i) => (
            <div
              key={t.id}
              className="flex items-center gap-4 p-4 rounded-xl border border-border/60 bg-card hover:border-border transition-colors group"
              style={{ animationDelay: `${i * 40}ms` }}
              data-testid={`task-row-${t.id}`}
            >
              <Checkbox
                checked={t.completed}
                onCheckedChange={(v) => toggleComplete(t.id, !!v)}
                data-testid={`checkbox-task-${t.id}`}
              />
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${t.completed ? "line-through text-muted-foreground" : ""}`}>
                  {t.title}
                </p>
                {t.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{t.description}</p>
                )}
                {t.dueDate && (
                  <p className="text-xs text-muted-foreground mt-0.5">Due: {t.dueDate}</p>
                )}
              </div>
              <Badge variant="outline" className={`text-xs shrink-0 ${priorityColor[t.priority as Priority ?? "medium"]}`}>
                {t.priority}
              </Badge>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => openEdit({ id: t.id, title: t.title, description: t.description, priority: t.priority as Priority, dueDate: t.dueDate })}
                  data-testid={`button-edit-task-${t.id}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => handleDelete(t.id)}
                  data-testid={`button-delete-task-${t.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editTask ? "Edit Task" : "New Task"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="task-title">Title</Label>
              <Input
                id="task-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="What needs to be done?"
                data-testid="input-task-title"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-description">Description (optional)</Label>
              <Textarea
                id="task-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Add more details..."
                rows={2}
                data-testid="input-task-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm((f) => ({ ...f, priority: v as Priority }))}>
                  <SelectTrigger data-testid="select-task-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-due">Due Date (optional)</Label>
                <Input
                  id="task-due"
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                  data-testid="input-task-due"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!form.title.trim() || createTask.isPending || updateTask.isPending} data-testid="button-save-task">
              {editTask ? "Save Changes" : "Add Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
