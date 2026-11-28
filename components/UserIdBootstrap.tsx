"use client";

import { useEffect } from "react";
import { ensureUserId } from "@/lib/identity";

export default function UserIdBootstrap() {
  useEffect(() => {
    ensureUserId().catch(() => {
      /* ignore */
    });
  }, []);
  return null;
}
