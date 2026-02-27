import type { Role } from "@prisma/client";
import { prisma } from "../config/prisma";

export type CreateUserInput = {
    name: string;
    email: string;
    password: string;
    role: Role;
    phoneNumber: string;
};

export class UserRepository {
    async findByEmail(email: string) {
        return prisma.user.findUnique({ where: { email } });
    }

    async findById(id: string) {
        return prisma.user.findUnique({ where: { id } });
    }

    async create(input: CreateUserInput) {
        return prisma.user.create({ data: input });
    }
}
