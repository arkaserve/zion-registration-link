/**
 * The most registrations to accept. No number has been decided, so there is no
 * limit unless REGISTRATION_LIMIT is set to a number above zero.
 */
export function registrationLimit(): number | null {
  const limit = parseInt(process.env.REGISTRATION_LIMIT ?? "", 10);
  return limit > 0 ? limit : null;
}
