/** The working total until the real number is confirmed. */
export const DEFAULT_LIMIT = 20;

/**
 * The most registrations to confirm; any after that go on the waitlist.
 * REGISTRATION_LIMIT replaces the default with another number, or "none" for no limit.
 */
export function registrationLimit(): number | null {
  const setting = (process.env.REGISTRATION_LIMIT ?? "").trim().toLowerCase();
  if (setting === "none") return null;
  const limit = parseInt(setting, 10);
  return limit > 0 ? limit : DEFAULT_LIMIT;
}
