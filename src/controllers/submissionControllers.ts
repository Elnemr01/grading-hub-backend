import Task from "../models/TaskSchema.ts";
import createResponse from "../utlis/createResponse.ts";
import ErrorHandler from "../utlis/errorHandler.ts";
import type { Request, Response, NextFunction } from 'express';
import { ErrorStatus } from "../utlis/errorStatus.ts";
import User from "../models/UserSchema.ts";
import Submission from "../models/SubmissionSchema.ts";



// get all submissions for all students and admins

export const getAllSubmissions = ErrorHandler(async (req : Request, res : Response)=> {

    const {limit ,page}=req.query;
    const limitNum = parseInt(limit as string) || 10;
    const pageNum = parseInt(page as string) || 1;
    const skip = (pageNum - 1) * limitNum;

    const currUser = await User.findById(req?.user?.id);
    const filter : {student :string } | {} = currUser?.role === 'admin' ? {}
    : {student: currUser?.id.toString()};

    const submissions = await Submission.find(filter).populate('task')
    .populate('student').skip(skip).limit(limitNum);

    return res.status(200).json(createResponse(submissions, "Submissions fetched successfully", ErrorStatus.success));

})

// submit a task for the first time

export const submitTask = ErrorHandler(async (req : Request, res : Response)=> {

    const {taskId} = req.params;
    const {path,filename} = req.file as Express.Multer.File & {path: string, filename: string};

    if(!taskId ) {
        return res.status(400).json(createResponse(null, "Task is required,please try again", ErrorStatus.fail));
    }

    if(!path || !filename) {
        return res.status(400).json(createResponse(null, "An Error occurred while uploading the file", ErrorStatus.fail));
    }

    const task = await Task.findById(taskId);

    if(!task) {
        return res.status(404).json(createResponse(null, "Task not found", ErrorStatus.fail));
    }

    const currUser = await User.findById(req?.user?.id);

    // const newSubmission = await Submission.create({
    //     task: taskId.toString(),
    //     student: currUser?.id,
    //     fileUrl: path,
    //     filePublicId: filename,
    // })

    return res.status(201).json(createResponse(newSubmission, "Task submitted successfully", ErrorStatus.success));

})