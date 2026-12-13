import { http } from "./http";
import type { Session } from "../types";

export interface Credentials {
  name?: string;
  email: string;
  password: string;
}

export const login = async (credentials: Credentials): Promise<Session> =>
  (await http.post<Session>("/auth/login", credentials)).data;

export const register = async (credentials: Credentials): Promise<Session> =>
  (await http.post<Session>("/auth/register", credentials)).data;
