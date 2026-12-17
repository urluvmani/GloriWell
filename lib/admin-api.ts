import { NextResponse } from "next/server";
import { isAdmin } from "./auth";
import { dbConnect } from "./db";

/** Wraps an admin API handler: checks the login cookie and connects to the DB. */
export function adminRoute<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    try {
      await dbConnect();
      return await fn(...args);
    } catch (e: unknown) {
      console.error(e);
      return NextResponse.json({ error: (e as Error).message || "Server error" }, { status: 500 });
    }
  };
}
