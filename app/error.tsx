"use client";

import ErrorScreen from "./ErrorScreen";

export default function Error({ error }: { error: Error & { digest?: string } }) {
  return <ErrorScreen error={error} />;
}
