import mongoose from "mongoose";

export type AppError= {
    status?: string;
    statusCode?: number;
    message?: string;
}


export type Payload = {
    id: string;
    email: string;
}


export type fileType = {
    filename: string;
    path: string;
    originalname: string;
    mimetype: string;
    size: number;
}

export type SubmissionFilter = {
    studentId?: string;
    taskId?: string;
    status?: string;
    grade?: number;
} | {}


export type PopulatedTask = {
    _id: mongoose.Types.ObjectId;
    title: string;
    deadline: Date;
    maxGrade: number;
};
