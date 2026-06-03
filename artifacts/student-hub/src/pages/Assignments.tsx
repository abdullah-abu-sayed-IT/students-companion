import { useState } from "react";
import {
  useListAssignments,
  useCreateAssignment,
  useUpdateAssignment,
  useDeleteAssignment,
  getListAssignmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Plus, Trash2, Pencil, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Status = "pending" | "in_progress" | "submitted" | "graded";
type Priority = "low" | "medium" | "high";

const statusColor: Record<Status, string> = {
  pending: "bg-slate-100 text-slate-600 border-slate-200",
  in_progress: "bg-blue-100 text-blue-700 border-blue-200",
  submitted: "bg-violet-100 text-violet-700 border-violet-200",
  graded: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const priorityColor: Record<Priority, string> = {
  high: "bg-red-100 text-red-700 border-red-200",
  medium: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-green-100 text-green-700 border-green-200",
};

const statusLabel: Record<Status, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  submitted: "Submitted",
  graded: "Graded",
};

type AForm = {
  title: string;
  subject: string;
  description: string;
  dueDate: string;
  status: Status;
  priority: Priority;
};

const defaultForm: AForm = {
  title: "",
  subject: "",
  description: "",
  dueDate: "",
  status: "pending",
  priority: "medium",
};

export default function Assignments() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<AForm>(defaultForm);

  const params = filter !== "all" ? { status: filter } : {};
  const { data: assignments, isLoading } = useListAssignments(params, { query: { queryKey: getListAssignmentsQueryKey(params) } });
  const createAssignment = useCreateAssignment();
  const updateAssignment = useUpdateAssignment();
  const deleteAssignment = useDeleteAssignment();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey() });
    ["pending", "in_progress", "submitted", "graded"].forEach((s) => {
      queryClient.invalidateQueries({ queryKey: getListAssignmentsQueryKey({ status: s }) });
    });
  };

  const openCreate = () => {
    setEditId(null);
    setForm(defaultForm);
    setOpen(true);
  };

  const openEdit = (a: NonNullable<typeof assignments>[0]) => {
    setEditId(a.id);
    setForm({
      title: a.title,
      subject: a.subject,
      description: a.description ?? "",
      dueDate: a.dueDate,
      status: a.status as Status,
      priority: a.priority as Priority,
    });
    setOpen(true);
  };

  const handleSubmit = () => {
    if (!form.title.trim() || !form.subject.trim() || !form.dueDate) return;
    const data = {
      title: form.title.trim(),
      subject: form.subject.trim(),
      description: form.description || undefined,
      dueDate: form.dueDate,
      status: form.status,
      priority: form.priority,
    };
    if (editId !== null) {
      updateAssignment.mutate({ id: editId, data }, {
        onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Assignment updated" }); },
      });
    } else {
      createAssignment.mutate({ data }, {
        onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Assignment added" }); },
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteAssignment.mutate({ id }, { onSuccess: () => { invalidate(); toast({ title: "Assignment deleted" }); } });
  };

  const today = new Date().toISOString().split("T")[0];

  const getDueBadge = (dueDate: string) => {
    if (dueDate < today) return <span className="text-xs font-medium text-red-600">Overdue</span>;
    const diff = Math.ceil((new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return <span className="text-xs font-medium text-red-600">Due today</span>;
    if (diff === 1) return <span className="text-xs font-medium text-amber-600">Tomorrow</span>;
    return <span className="text-xs text-muted-foreground">Due {dueDate}</span>;
  };

  const filters: Array<"all" | Status> = ["all", "pending", "in_progress", "submitted", "graded"];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-semibold">Assignments</h1>
          <p className="text-muted-foreground mt-1">Track your assignments and deadlines</p>
        </div>
        <Button onClick={openCreate} data-testid="button-add-assignment">
          <Plus className="w-4 h-4 mr-2" />
          Add Assignment
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {filters.map((f) => (
          <Button
            key={f}
            variant={filter === f ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter(f)}
            className="capitalize"
            data-testid={`button-filter-${f}`}
          >
            {f === "all" ? "All" : f === "in_progress" ? "In Progress" : statusLabel[f as Status]}
          </Button>
        ))}
      </div>

      <div className="space-y-2">
        {isLoading ? (
          [...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
        ) : assignments?.length === 0 ? (
          <Card className="border-dashed border-border/60">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm">No assignments found. Add one to start tracking.</p>
            </CardContent>
          </Card>
        ) : (
          assignments?.map((a, i) => (
            <div
              key={a.id}
              className="flex items-center gap-4 p-4 rounded-xl border border-border/60 bg-card hover:border-border transition-colors group"
              style={{ animationDelay: `${i * 40}ms` }}
              data-testid={`assignment-row-${a.id}`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium">{a.title}</p>
                  <Badge variant="outline" className={`text-xs ${statusColor[a.status as Status]}`}>
                    {statusLabel[a.status as Status]}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">{a.subject}</p>
                <div className="flex items-center gap-3 mt-1">
                  {getDueBadge(a.dueDate)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant="outline" className={`text-xs ${priorityColor[a.priority as Priority]}`}>
                  {a.priority}
                </Badge>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(a)} data-testid={`button-edit-assignment-${a.id}`}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(a.id)} data-testid={`button-delete-assignment-${a.id}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId !== null ? "Edit Assignment" : "New Assignment"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Assignment title" data-testid="input-assignment-title" />
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} placeholder="e.g. Mathematics" data-testid="input-assignment-subject" />
            </div>
            <div className="space-y-1.5">
              <Label>Description (optional)</Label>
              <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="What's the assignment about?" rows={2} data-testid="input-assignment-description" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Due Date</Label>
                <Input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} data-testid="input-assignment-due" />
              </div>
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm((f) => ({ ...f, priority: v as Priority }))}>
                  <SelectTrigger data-testid="select-assignment-priority"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as Status }))}>
                <SelectTrigger data-testid="select-assignment-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="graded">Graded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!form.title.trim() || !form.subject.trim() || !form.dueDate} data-testid="button-save-assignment">
              {editId !== null ? "Save Changes" : "Add Assignment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
