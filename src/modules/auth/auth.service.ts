import bcrypt from "bcryptjs";
import type {
  CreateUserData,
  LoginUserData,
  SignupUserData,
} from "./auth.interface";
import { authRepository } from "./auth.repository";
import AppError from "../../utils/app-error";
import jwt, { type SignOptions } from "jsonwebtoken";
import config from "../../config/env";

//* USER SIGNUP
const signupUserInDB = async (data: SignupUserData) => {
  //* CHECKING DATA TYPES
  if (!data || typeof data !== "object") {
    throw new AppError("Invalid request body.", 400);
  }

  //* CHECKING IS name, email and password VALUE ARE EMPTY OR NOT
  const conditions = (value: unknown) => {
    return typeof value !== "string" || value.trim() === "";
  };
  if (conditions(data.name)) {
    throw new AppError("Name cannot be kept empty.", 400);
  }
  if (conditions(data.email)) {
    throw new AppError("Email cannot be kept empty.", 400);
  }
  const email = data.email.trim().toLowerCase();

  //* CHECKING EMAIL FORMAT
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    throw new AppError(
      "Invalid email. Use a valid format (e.g. name@gmail.com).",
      400,
    );
  }
  if (conditions(data.password)) {
    throw new AppError("Password cannot be kept empty.", 400);
  }

  //* CHECKING IS THE EMAIL ALREADY EXIST IN DATABASE OR NOT
  const isEmailPresent = await authRepository.findUserByEmail(email);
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
    email: email,
    password: hashedPassword,
    role: data.role ?? "attendee",
  };
  const result = await authRepository.createUser(userData);
  return result;
};

//* USER LOGIN
const loginUser = async (data: LoginUserData) => {
  //* CHECKING DATA TYPES
  if (!data || typeof data !== "object") {
    throw new AppError("Invalid request body.", 400);
  }

  //* CHECKING EMAIL
  if (typeof data.email !== "string" || data.email.trim() === "") {
    throw new AppError("Email cannot be empty.", 400);
  }

  const email = data.email.trim().toLowerCase();
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    throw new AppError("Invalid email format.", 400);
  }

  //* CHECKING PASSWORD
  if (typeof data.password !== "string" || data.password.trim() === "") {
    throw new AppError("Password cannot be empty.", 400);
  }

  const user = await authRepository.findUserByEmail(email);

  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }

  const isPasswordMatched = await bcrypt.compare(data.password, user.password);
  if (!isPasswordMatched) {
    throw new AppError("Invalid email or password.", 401);
  }

  const jwtOptions: SignOptions = {
    expiresIn: config.jwt_expires_in as NonNullable<SignOptions["expiresIn"]>,
  };

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    config.secret_credential,
    jwtOptions,
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signupUserInDB,
  loginUser,
};
