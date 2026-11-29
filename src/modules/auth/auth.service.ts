import bcrypt from "bcryptjs";
import type { CreateUserData, SignupUserData } from "./auth.interface";
import { authRepository } from "./auth.repository";
import AppError from "../../utils/app-error";

const signupUserInDB = async (data: SignupUserData) => {
  //* CHECKING IS name, email and password VALUE ARE EMPTY OR NOT
  const conditions = (value: string) => {
    return typeof value !== "string" || value.trim() === "";
  };
  if (conditions(data.name)) {
    throw new AppError("Name cannot be kept empty.", 400);
  }
  if (conditions(data.email)) {
    throw new AppError("Email cannot be kept empty.", 400);
  }

  //* CHECKING EMAIL FORMAT
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(data.email.trim().toLocaleLowerCase())) {
    throw new AppError("Invalid email. Use a valid format (e.g. name@gmail.com).", 400);
  }
  if (conditions(data.password)) {
    throw new AppError("Password cannot be kept empty.", 400);
  }

  //* CHECKING IS THE EMAIL ALREADY EXIST IN DATABASE OR NOT
  const isEmailPresent = await authRepository.findUserByEmail(data.email);
  if (isEmailPresent) {
    throw new AppError("Email already registered", 409);
  }

  //* CHECKING ROLE, SO THAT UNKNOW ROLE CANNOT ACCESS
  if (
    data.role !== undefined &&
    data.role !== "attendee" &&
    data.role !== "organizer"
  ) {
    throw new AppError(
      "Invalid role. Only attendee and organizer are allowed.",
      400,
    );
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
