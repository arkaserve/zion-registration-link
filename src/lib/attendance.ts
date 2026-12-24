/** Waitlisted and cancelled registrations take no place, room or ride. */
export const isComing = (status: string) => status !== "cancelled" && status !== "waitlisted";
