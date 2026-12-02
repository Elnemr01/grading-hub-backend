import { Router } from "express";
import { getAllSubmissions, resubmitTask, submitTask } from "../../controllers/submissionControllers.ts";
import { validateToken } from "../../middlewares/validateToken.ts";
import { validateStdRole } from "../../middlewares/validateStdRole.ts";


const submissionRouter = Router();

submissionRouter.route('/').get(validateToken,getAllSubmissions);

submissionRouter.route('/new-task/:taskId').post(validateToken
    ,validateStdRole,submitTask);

submissionRouter.route('/resubmit-task/:taskId').post(validateToken
    ,validateStdRole,resubmitTask);


export default submissionRouter;