import { RegistrationFormData, EVENT_CONFIG } from "@/types/registration";

export interface ValidationErrors {
  [field: string]: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// E.164-like: optional + then digits, spaces, dashes, parens; total 7–15 digits
const PHONE_RE = /^\+?[\d\s\-().]{7,20}$/;

export function validateRegistration(data: Partial<RegistrationFormData>): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!data.full_name?.trim()) errors.full_name = "Full name is required.";
  if (!data.email?.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_RE.test(data.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }

  if (!data.phone?.trim()) {
    errors.phone = "Phone number is required.";
  } else if (!PHONE_RE.test(data.phone.trim())) {
    errors.phone = "Please enter a valid phone number including country code (e.g. +1 555 555 5555).";
  }

  if (!data.address_line1?.trim()) errors.address_line1 = "Street address is required.";
  if (!data.city?.trim()) errors.city = "City is required.";
  if (!data.state_province?.trim()) errors.state_province = "Please select your state.";
  if (!data.postal_code?.trim()) errors.postal_code = "Postal code is required.";

  // Date validation
  const arrival = data.arrival_date;
  const departure = data.departure_date;

  if (!arrival) {
    errors.arrival_date = "Arrival date is required.";
  } else if (arrival < EVENT_CONFIG.earliestArrival || arrival > EVENT_CONFIG.latestDeparture) {
    errors.arrival_date = `Arrival must be between ${EVENT_CONFIG.earliestArrival} and ${EVENT_CONFIG.latestDeparture}. The event runs May 27–31; arrivals from May 26 are accepted.`;
  }

  if (!departure) {
    errors.departure_date = "Departure date is required.";
  } else if (departure < EVENT_CONFIG.earliestArrival || departure > EVENT_CONFIG.latestDeparture) {
    errors.departure_date = `Departure must be between ${EVENT_CONFIG.earliestArrival} and ${EVENT_CONFIG.latestDeparture}. Departures through June 1 are accepted.`;
  }

  if (arrival && departure && departure < arrival) {
    errors.departure_date = "Departure date must be on or after the arrival date.";
  }

  // Registration type
  const type = data.registration_type;
  if (type !== "single" && type !== "family") {
    errors.registration_type = "Please select Single or Family.";
  }

  // Attendee count
  const count = Number(data.attendee_count);
  if (!data.attendee_count && data.attendee_count !== 0) {
    errors.attendee_count = "Number of attendees is required.";
  } else if (!Number.isInteger(count) || count < 1) {
    errors.attendee_count = "Attendee count must be a whole number of at least 1.";
  } else if (type === "single" && count !== 1) {
    errors.attendee_count = "A single registration is for 1 person.";
  } else if (type === "family" && count < 2) {
    errors.attendee_count = "Please enter 2 or more for a family.";
  }

  // Transportation conditional
  if (data.needs_transport && !data.pickup_details?.trim()) {
    errors.pickup_details = "Please provide pickup location or details when transportation is requested.";
  }

  return errors;
}

export function hasErrors(errors: ValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}
