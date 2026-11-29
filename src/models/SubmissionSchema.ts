import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema({
        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            required: true,
        },
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        fileUrl: {
            type: String,
            required: true,
            trim: true,
        },
        filePublicId: {
            type: String,
            required: true,
        },
        submittedAt: {
            type: Date,
            default: Date.now,
        },
        status: {
            type: String,
            enum: ["submitted", "graded"],
            default: "submitted",
        },
        grade: {
            type: Number,
            min: 0,
            default: null,
        },
        feedback: {
            type: String,
            trim: true,
            default: "",
        },
        gradedAt: {
            type: Date,
            default: null,
        },
    },{ timestamps: true }
);

// طالب واحد = تسليم واحد لكل تاسك
submissionSchema.index({ task: 1, student: 1 }, { unique: true });

// لسرعة جلب تسليمات تاسك معينة (للأدمن)
submissionSchema.index({ task: 1, status: 1 });

const Submission = mongoose.model("Submission", submissionSchema);

export default Submission;