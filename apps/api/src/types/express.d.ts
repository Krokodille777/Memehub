import 'express-session';
import type { PublicUser } from "../services/auth.service.js";
 
declare module 'express-session' {
    interface SessionData {
        userId: number;
    }
}

declare global {
    namespace Express {
        interface Request {
            user?: PublicUser;
        }
    }
}