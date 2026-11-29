import bcrypt from "bcryptjs";
import type { CreateUserData, SignupUserData } from "./auth.interface";
import { authRepository } from "./auth.repository";

const signupUserInDB = async (data: SignupUserData) => {
  //* CHECKING IS name, email and password VALUE ARE EMPTY OR NOT
  const conditions = (value: string) => {
    return typeof value !== "string" || value.trim() === "";
  };
  if (conditions(data.name)) {
    throw new Error("Validation: Name cannot be kept empty.");
  }
  if (conditions(data.email)) {
    throw new Error("Validation: Email cannot be kept empty.");
  }
  if (conditions(data.password)) {
    throw new Error("Validation: Password cannot be kept empty.");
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
