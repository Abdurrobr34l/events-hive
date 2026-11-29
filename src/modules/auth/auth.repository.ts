import { pool } from "../../config/db";
import type { CreateUserData } from "./auth.interface";

//* CHECK EMAIL
const findUserByEmail = async (email: string) => {
  const result = await pool.query(
    `
    SELECT id, name, email, password, role
    FROM users
    WHERE email = $1
    `,
    [email],
  );
  return result.rows[0] ?? null;
};

//* CREATE NEW USER
const createUser = async (userData: CreateUserData) => {
  const user = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [userData.name, userData.email, userData.password, userData.role],
  );
  return user.rows[0];
};

export const authRepository = {
  findUserByEmail,
  createUser,
};
