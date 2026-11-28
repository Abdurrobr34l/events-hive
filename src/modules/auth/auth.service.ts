import type { SignupInput } from "./auth.interface";
import { authRepository } from "./auth.repository";

const signupUserInDB = async (data: SignupInput) => {
  const isEmailPresent = await authRepository.findUserByEmail(data.email);
};

export const authService = {
  signupUserInDB,
};
