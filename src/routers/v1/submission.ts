import { Router } from "express";
import { deleteSubmission, getAllSubmissions, gradeSubmission, resubmitTask, submitTask } from "../../controllers/submissionControllers.ts";
import { validateToken } from "../../middlewares/validateToken.ts";
import { validateStdRole } from "../../middlewares/validateStdRole.ts";
import { validateDoctorRole } from "../../middlewares/validateDoctorRole.ts";
import upload from "../../middlewares/upload.ts";


const submissionRouter = Router();

submissionRouter.route('/').get(validateToken,getAllSubmissions);

submissionRouter.route('/new-task/:taskId').post(validateToken
    ,validateStdRole,upload.single("file"),submitTask);

submissionRouter.route('/resubmit-task/:taskId').patch(validateToken
    ,validateStdRole,upload.single("file"),resubmitTask);

submissionRouter.route('/:id').delete(validateToken
    ,validateStdRole,deleteSubmission);


submissionRouter.route('/grade/:id').patch(validateToken
    ,validateDoctorRole,gradeSubmission);


export default submissionRouter;