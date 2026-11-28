import bcrypt from "bcryptjs";
import type { CreateUserData, SignupUserData } from "./auth.interface";
import { authRepository } from "./auth.repository";

const signupUserInDB = async (data: SignupUserData) => {
  //*CHECK NAME, EMAIL AND PASSWORD
  if (!data.name || !data.name.trim()) {
    throw new Error("Validation: Name is required");
  }
  if (!data.email || !data.email.trim()) {
    throw new Error("Validation: Email is required");
  }
  if (!data.password || !data.password.trim()) {
    throw new Error("Validation: Password is required");
  }

  //* ADDED REGEX FOR EMAIL
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(data.email)) {
    throw new Error("Validation: Invalid email format");
  }

  //* CHECKING ROLE, SO THAT UNKNOW ROLE CANNOT ACCESS
  if (
    data.role !== undefined &&
    data.role !== "attendee" &&
    data.role !== "organizer"
  ) {
    throw new Error("Invalid role. Only attendee and organizer are allowed.");
  }

  //* CHECKING IS THE EMAIL ALREADY EXIST IN DATABASE OR NOT
  const isEmailPresent = await authRepository.findUserByEmail(data.email);
  if (isEmailPresent) {
    throw new Error("Email already registered");
  }

  //* HASHING THE REQ DATA PASSWORD BEFORE INSERTING INTO DATABASE
  const hashedPassword = await bcrypt.hash(data.password, 10);

  //* SENDING DATA WITH HASHED PASSWORD TO REPOSITORY file TO INSERT THEM INTO DATABASE
  const userData: CreateUserData = {
    name: data.name,
    email: data.email,
    password: hashedPassword,
    role: data.role ?? "attendee",
  };
  const result = await authRepository.createUser(userData);
  return result;
};

export const authService = {
  signupUserInDB,
};
