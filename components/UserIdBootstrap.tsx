"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import { ensureUserId } from "@/lib/identity";

export default function UserIdBootstrap() {
  useEffect(() => {
    ensureUserId()
      .then((userId) => {
        if (
          process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN &&
          process.env.NEXT_PUBLIC_POSTHOG_HOST
        ) {
          posthog.identify(userId);
        }
      })
      .catch(() => {
        /* ignore */
      });
  }, []);
  return null;
}
