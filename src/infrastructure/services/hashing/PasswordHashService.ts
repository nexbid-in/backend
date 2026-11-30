import bcrypt from "bcrypt";
import { IPasswordHashService } from "../../../application/interface/services/IPasswordHashService";


/**
 * Password hashing and verification service using bcrypt with a salt cost factor of 10.
 */
export class PasswordHashService implements IPasswordHashService {
    async hash(password: string): Promise<string> {
        return await bcrypt.hash(password, 10);
    }

    async compare(plain: string, hash: string): Promise<boolean> {
        return await bcrypt.compare(plain, hash);
    }
}