export interface SignupUserData {
  name: string;
  email: string;
  password: string;
  role?: "attendee" | "organizer";
}

export interface CreateUserData {
  name: string;
  email: string;
  password: string; //(The hashed password)
  role: "attendee" | "organizer";
}

export interface LoginUserData {
  email: string;
  password: string;
}

export interface JwtPayload {
  id: number;
  role: "attendee" | "organizer";
}