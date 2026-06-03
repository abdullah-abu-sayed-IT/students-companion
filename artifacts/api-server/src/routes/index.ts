import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tasksRouter from "./tasks";
import scheduleRouter from "./schedule";
import assignmentsRouter from "./assignments";
import gradesRouter from "./grades";
import pomodoroRouter from "./pomodoro";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tasksRouter);
router.use(scheduleRouter);
router.use(assignmentsRouter);
router.use(gradesRouter);
router.use(pomodoroRouter);
router.use(dashboardRouter);

export default router;
