import type { Role } from "@prisma/client";

export type RequestUser = {
    id: string;
    role: Role;
    name: string;
    email: string;
};
