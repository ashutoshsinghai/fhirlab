import posthog from "posthog-js";

type FhirRequestCompletedLog = {
  request_surface: "guided_lesson" | "freeform_console";
  method: string;
  outcome: "success" | "http_error";
  status_code: number;
  duration_ms: number;
};

type FhirRequestFailedLog = {
  request_surface: "guided_lesson" | "freeform_console";
  method: string;
  error_type: string;
};

export const fhirRequestLogger = {
  completed(attributes: FhirRequestCompletedLog) {
    if (attributes.outcome === "success") {
      posthog.logger.info("fhir request completed", attributes);
      return;
    }

    posthog.logger.warn("fhir request completed", attributes);
  },
  failed(attributes: FhirRequestFailedLog) {
    posthog.logger.error("fhir request failed", attributes);
  },
};
