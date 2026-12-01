import type { JwtPayload } from "jsonwebtoken";
import type { fileType, Payload } from "./types.ts";

declare global {
    namespace Express {
        interface Request {
        user ?: Payload | JwtPayload;
        file ? : fileType | undefined
        }
    }
}

export {};