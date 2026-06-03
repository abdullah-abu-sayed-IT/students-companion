import { useState } from "react";
import {
  useListGrades,
  useGetGpa,
  useCreateGrade,
  useUpdateGrade,
  useDeleteGrade,
  getListGradesQueryKey,
  getGetGpaQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, Pencil, GraduationCap, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type GForm = {
  subject: string;
  assessmentName: string;
  score: string;
  maxScore: string;
  weight: string;
  semester: string;
};

const defaultForm: GForm = {
  subject: "",
  assessmentName: "",
  score: "",
  maxScore: "100",
  weight: "",
  semester: "Fall 2025",
};

function getGradeColor(pct: number) {
  if (pct >= 90) return "text-emerald-600";
  if (pct >= 75) return "text-blue-600";
  if (pct >= 60) return "text-amber-600";
  return "text-red-600";
}

function getGradeLabel(pct: number) {
  if (pct >= 90) return "A";
  if (pct >= 80) return "B";
  if (pct >= 70) return "C";
  if (pct >= 60) return "D";
  return "F";
}

export default function Grades() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<GForm>(defaultForm);

  const { data: grades, isLoading: gradesLoading } = useListGrades();
  const { data: gpa, isLoading: gpaLoading } = useGetGpa();
  const createGrade = useCreateGrade();
  const updateGrade = useUpdateGrade();
  const deleteGrade = useDeleteGrade();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListGradesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetGpaQueryKey() });
  };

  const openCreate = () => {
    setEditId(null);
    setForm(defaultForm);
    setOpen(true);
  };

  const openEdit = (g: NonNullable<typeof grades>[0]) => {
    setEditId(g.id);
    setForm({
      subject: g.subject,
      assessmentName: g.assessmentName,
      score: String(g.score),
      maxScore: String(g.maxScore),
      weight: g.weight != null ? String(g.weight) : "",
      semester: g.semester ?? "",
    });
    setOpen(true);
  };

  const handleSubmit = () => {
    if (!form.subject.trim() || !form.assessmentName.trim() || !form.score || !form.maxScore) return;
    const data = {
      subject: form.subject.trim(),
      assessmentName: form.assessmentName.trim(),
      score: parseFloat(form.score),
      maxScore: parseFloat(form.maxScore),
      weight: form.weight ? parseFloat(form.weight) : undefined,
      semester: form.semester || undefined,
    };
    if (editId !== null) {
      updateGrade.mutate({ id: editId, data }, {
        onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Grade updated" }); },
      });
    } else {
      createGrade.mutate({ data }, {
        onSuccess: () => { invalidate(); setOpen(false); toast({ title: "Grade added" }); },
      });
    }
  };

  const handleDelete = (id: number) => {
    deleteGrade.mutate({ id }, { onSuccess: () => { invalidate(); toast({ title: "Grade deleted" }); } });
  };

  const gpaVal = gpa?.gpa ?? 0;
  const gpaProgress = (gpaVal / 4) * 100;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-400 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-semibold">Grades</h1>
          <p className="text-muted-foreground mt-1">Track your academic performance</p>
        </div>
        <Button onClick={openCreate} data-testid="button-add-grade">
          <Plus className="w-4 h-4 mr-2" />
          Add Grade
        </Button>
      </div>

      {/* GPA Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-border/60 sm:col-span-1">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Current GPA</p>
              <GraduationCap className="w-4 h-4 text-muted-foreground" />
            </div>
            {gpaLoading ? (
              <Skeleton className="h-10 w-24" />
            ) : (
              <>
                <p className="text-4xl font-semibold">{gpaVal.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground mt-1">out of 4.00</p>
                <Progress value={gpaProgress} className="mt-3 h-1.5" />
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Average Score</p>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
            {gpaLoading ? (
              <Skeleton className="h-10 w-24" />
            ) : (
              <>
                <p className={`text-4xl font-semibold ${getGradeColor(gpa?.averageScore ?? 0)}`}>
                  {gpa?.averageScore.toFixed(1)}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Grade {getGradeLabel(gpa?.averageScore ?? 0)}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">By Subject</p>
            {gpaLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-4 w-full" />)}
              </div>
            ) : (
              <div className="space-y-2 max-h-24 overflow-y-auto">
                {gpa?.bySubject?.map((s) => (
                  <div key={s.subject} className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground truncate">{s.subject}</span>
                    <span className={`text-xs font-medium ml-2 ${getGradeColor(s.average)}`}>{s.average.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Grade list */}
      <div className="space-y-2">
        {gradesLoading ? (
          [...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)
        ) : grades?.length === 0 ? (
          <Card className="border-dashed border-border/60">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <GraduationCap className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm">No grades yet. Add your first grade.</p>
            </CardContent>
          </Card>
        ) : (
          grades?.map((g, i) => {
            const pct = (g.score / g.maxScore) * 100;
            return (
              <div
                key={g.id}
                className="flex items-center gap-4 p-4 rounded-xl border border-border/60 bg-card hover:border-border transition-colors group"
                style={{ animationDelay: `${i * 30}ms` }}
                data-testid={`grade-row-${g.id}`}
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-muted shrink-0">
                  <span className={`text-lg font-bold ${getGradeColor(pct)}`}>{getGradeLabel(pct)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{g.assessmentName}</p>
                  <p className="text-xs text-muted-foreground">{g.subject}{g.semester ? ` · ${g.semester}` : ""}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Progress value={pct} className="h-1 flex-1 max-w-32" />
                    <span className={`text-xs font-medium ${getGradeColor(pct)}`}>{pct.toFixed(0)}%</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold">{g.score}/{g.maxScore}</p>
                  {g.weight != null && (
                    <p className="text-xs text-muted-foreground">Weight: {(g.weight * 100).toFixed(0)}%</p>
                  )}
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(g)} data-testid={`button-edit-grade-${g.id}`}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(g.id)} data-testid={`button-delete-grade-${g.id}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId !== null ? "Edit Grade" : "Add Grade"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Input value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} placeholder="e.g. Mathematics" data-testid="input-grade-subject" />
              </div>
              <div className="space-y-1.5">
                <Label>Assessment Name</Label>
                <Input value={form.assessmentName} onChange={(e) => setForm((f) => ({ ...f, assessmentName: e.target.value }))} placeholder="e.g. Midterm Exam" data-testid="input-grade-assessment" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Score</Label>
                <Input type="number" value={form.score} onChange={(e) => setForm((f) => ({ ...f, score: e.target.value }))} placeholder="e.g. 85" data-testid="input-grade-score" />
              </div>
              <div className="space-y-1.5">
                <Label>Max Score</Label>
                <Input type="number" value={form.maxScore} onChange={(e) => setForm((f) => ({ ...f, maxScore: e.target.value }))} placeholder="e.g. 100" data-testid="input-grade-max" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Weight (optional)</Label>
                <Input type="number" step="0.01" value={form.weight} onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))} placeholder="e.g. 0.25" data-testid="input-grade-weight" />
              </div>
              <div className="space-y-1.5">
                <Label>Semester</Label>
                <Input value={form.semester} onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))} placeholder="e.g. Fall 2025" data-testid="input-grade-semester" />
              </div>
            </div>
            {form.score && form.maxScore && (
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-sm text-muted-foreground">
                  Score: <span className={`font-medium ${getGradeColor((parseFloat(form.score) / parseFloat(form.maxScore)) * 100)}`}>
                    {((parseFloat(form.score) / parseFloat(form.maxScore)) * 100).toFixed(1)}% — Grade {getGradeLabel((parseFloat(form.score) / parseFloat(form.maxScore)) * 100)}
                  </span>
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!form.subject.trim() || !form.assessmentName.trim() || !form.score || !form.maxScore} data-testid="button-save-grade">
              {editId !== null ? "Save Changes" : "Add Grade"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
