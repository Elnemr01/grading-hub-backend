import Task from "../models/TaskSchema.ts";
import createResponse from "../utlis/createResponse.ts";
import ErrorHandler from "../utlis/errorHandler.ts";
import type { Request, Response, NextFunction } from 'express';
import { ErrorStatus } from "../utlis/errorStatus.ts";
import User from "../models/UserSchema.ts";
import Submission from "../models/SubmissionSchema.ts";
import type { Payload, PopulatedTask, SubmissionFilter } from "../types/types.ts";
import { deleteFile } from "../utlis/cloundinaryHelpers.ts";
import mongoose from "mongoose";



// get all submissions for all students and admins

export const getAllSubmissions = ErrorHandler(async (req : Request, res : Response)=> {

    const {limit ,page,studentId,taskId,status,grade}=req.query;
    const limitNum = parseInt(limit as string) || 10;
    const pageNum = parseInt(page as string) || 1;
    const skip = (pageNum - 1) * limitNum;

    if(studentId!==undefined && mongoose.isValidObjectId(studentId)===false) {
        return res.status(400).json(createResponse(null, req.t('invalidStudentId'), ErrorStatus.fail));
    }

    if( taskId!==undefined && mongoose.isValidObjectId(taskId)===false) {
        return res.status(400).json(createResponse(null, req.t('invalidTaskId'), ErrorStatus.fail));
    }

    const filter : SubmissionFilter = {
        studentId: studentId || undefined,
        taskId : taskId || undefined,
        status: status || undefined,
        grade: grade || undefined,
    }

    const submissions = await Submission.find().populate('task')
    .populate('student').skip(skip).limit(limitNum);

    return res.status(200).json(createResponse(submissions, req.t('submissionsFetchedSuccess'), ErrorStatus.success));

})

// submit a task for the first time

export const submitTask = ErrorHandler(async (req : Request, res : Response)=> {

    const {taskId} = req.params;
    const {path,filename} = req.file as Express.Multer.File & {path: string, filename: string};
    const user=req.user as Payload;

    if(!taskId ) {
        return res.status(400).json(createResponse(null, req.t('taskRequired'), ErrorStatus.fail));
    }

    if(!path || !filename) {
        return res.status(400).json(createResponse(null, req.t('uploadError'), ErrorStatus.fail));
    }

    const task = await Task.findById(taskId);

    if(!task) {
        return res.status(404).json(createResponse(null, req.t('taskNotFound'), ErrorStatus.fail));
    }

    if(task.deadline && task.deadline < new Date()) {
        return res.status(400).json(createResponse(null, req.t('deadlinePassedSubmit'), ErrorStatus.fail));
    }

    const currUser = await User.findById(user?.id);

    try {
            const newSubmission = await Submission.create({
            task: taskId.toString(),
            student: currUser?.id,
            fileUrl: path,
            filePublicId: filename,
        })
        const newSubmissionPopulated = await Submission.findById(newSubmission._id).populate('task').populate('student');
        return res.status(201).json(createResponse(newSubmissionPopulated, req.t('taskSubmittedSuccess'), ErrorStatus.success));
    } 
    catch (error) {
        return res.status(500).json(createResponse(null, req.t('alreadySubmitted'), ErrorStatus.fail));
    }



})

// resubmit task after the first submission

export const resubmitTask = ErrorHandler(async (req : Request, res : Response)=> {

    if(!req.file) {
        return res.status(400).json(createResponse(null, req.t('uploadError'), ErrorStatus.fail));
    }


    const {taskId} = req.params;
    const {path,filename} = req.file as Express.Multer.File & {path: string, filename: string};
    const user=req.user as Payload;

    if(!taskId ) {
        return res.status(400).json(createResponse(null, req.t('taskRequired'), ErrorStatus.fail));
    }


    const task = await Task.findById(taskId);

    if(!task) {
        return res.status(404).json(createResponse(null, req.t('taskNotFound'), ErrorStatus.fail));
    }

    if(task.deadline && task.deadline < new Date()) {
        return res.status(400).json(createResponse(null, req.t('deadlinePassedResubmit'), ErrorStatus.fail));
    }


    const existingSubmission = await Submission.findOne({task: taskId.toString(), student: user?.id});

    if(!existingSubmission) {
        return res.status(404).json(createResponse(null, req.t('notSubmittedYet'), ErrorStatus.fail));
    }


    const oldSubmission= await Submission.findByIdAndUpdate(existingSubmission._id, {
        fileUrl: path,
        filePublicId: filename,
        submittedAt: new Date(),
        status: "submitted",
        grade: null,
        feedback: "",
        gradedAt: null,
    }, {new: false});

    const deletedFile = await deleteFile(oldSubmission?.filePublicId as string);

    const updated = await Submission.findById(oldSubmission?._id)
        .populate("task", "title deadline maxGrade")
        .populate("student", "name email studentId");




    return res.status(200).json(createResponse(updated, req.t('taskResubmittedSuccess'), ErrorStatus.success));

})

// delete a submission by id

export const deleteSubmission = ErrorHandler(async (req : Request, res : Response)=> {

    const {id} = req.params;

    if(!id) {
        return res.status(400).json(createResponse(null, req.t('submissionIdRequired'), ErrorStatus.fail));
    }

    const submission = await Submission.findById(id);

    if(!submission) {
        return res.status(404).json(createResponse(null, req.t('submissionNotFound'), ErrorStatus.fail));
    }

    await deleteFile(submission.filePublicId);

    await Submission.findByIdAndDelete(id);

    return res.status(200).json(createResponse(null, req.t('submissionDeletedSuccess'), ErrorStatus.success));

})

// grade a submission by admin after the deadline has passed

export const gradeSubmission = ErrorHandler(async (req : Request, res : Response)=> {

    const {id} = req.params;
    const {grade,feedback} = req.body;

    if(!id) {
        return res.status(400).json(createResponse(null, req.t('submissionIdRequired'), ErrorStatus.fail));
    }

    const submission = await Submission.findById(id).populate<{task : PopulatedTask}>("task");

    if(!submission) {
        return res.status(404).json(createResponse(null, req.t('submissionNotFound'), ErrorStatus.fail));
    }

    if(submission?.task?.deadline && submission?.task?.deadline > new Date()) {
        return res.status(400).json(createResponse(null, req.t('cannotGradeBeforeDeadline'), ErrorStatus.fail));
    }

    submission.grade = grade;
    submission.feedback = feedback || req.t('noFeedbackProvided');
    submission.gradedAt = new Date();
    submission.status = "graded";

    await submission.save();

    return res.status(200).json(createResponse(submission, req.t('submissionGradedSuccess'), ErrorStatus.success));


})