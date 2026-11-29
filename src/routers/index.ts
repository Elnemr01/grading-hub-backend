import { Router } from "express";
import userRouter from "./v1/userRouter.ts";
import taskRouter from "./v1/taskRouterr.ts";
import submissionRouter from "./v1/submission.ts";

const router = Router();

router.use("/users", userRouter);
router.use("/tasks", taskRouter);
router.use("/submissions", submissionRouter);

export default router;
