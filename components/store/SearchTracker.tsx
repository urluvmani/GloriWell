"use client";
import { useEffect } from "react";
import { track } from "./Tracking";
export default function SearchTracker({ q }: { q: string }) {
  useEffect(() => { track("Search", { search_string: q }); }, [q]);
  return null;
}
