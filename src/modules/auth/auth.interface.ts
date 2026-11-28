export interface SignupInput {
  name: string;
  email: string;
  password: string;
  role?: "attendee" | "organizer";
}
