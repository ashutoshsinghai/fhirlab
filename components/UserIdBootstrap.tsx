"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { ensureUserId } from "@/lib/identity";

export default function UserIdBootstrap() {
  useEffect(() => {
    ensureUserId()
      .then((userId) => {
        posthog.identify(userId);
      })
      .catch(() => {
        /* ignore */
      });
  }, []);
  return null;
}
