import { UserRepository } from "../repositories/userRepository";
import { UnauthorizedError } from "../utils/errors";
import { verifyPassword } from "../utils/password";
import { signAccessToken } from "../utils/jwt";

export class AuthService {
    constructor(private readonly userRepo: UserRepository) { }

    async login(email: string, password: string) {
        const user = await this.userRepo.findByEmail(email);
        if (!user) throw new UnauthorizedError("Invalid email or password");

        const ok = await verifyPassword(password, user.password);
        if (!ok) throw new UnauthorizedError("Invalid email or password");

        const token = signAccessToken({
            sub: user.id,
            role: user.role,
            name: user.name,
            email: user.email,
        });

        return {
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                phoneNumber: user.phoneNumber,
            },
        };
    }
}
