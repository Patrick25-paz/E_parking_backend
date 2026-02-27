import type { RequestUser } from "./requestUser";

declare global {
    namespace Express {
        interface Request {
            user?: RequestUser;
        }
    }
}

export { };
