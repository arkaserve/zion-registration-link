export interface RegistrationFormData {
  full_name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  arrival_date: string;   // ISO date string YYYY-MM-DD
  arrival_time: string;   // HH:MM (24-hour)
  departure_date: string;
  registration_type: "" | "single" | "family";
  attendee_count: number;
  needs_transport: boolean;
  pickup_details: string;
  comments: string;
  consent_email: boolean;
}

export interface RegistrationRow extends RegistrationFormData {
  id: string;
  created_at: string;
  status: "pending" | "confirmed" | "waitlisted" | "cancelled";
}

// Date boundaries for the event (configurable)
export const EVENT_CONFIG = {
  theme: "Come, and let us go up to the mountain of the LORD … and he will teach us of his ways, and we will walk in his paths",
  themeReference: "Micah 4:2",
  // Telugu wording: Indian Revised Version (IRV).
  themeTelugu: "యెహోవా పర్వతానికి మనం వెళ్దాం, పదండి … ఆయన తన విధానాలను మనకు నేర్పిస్తాడు. మనం ఆయన దారుల్లో నడుచుకుందాం",
  themeTeluguReference: "మీకా 4:2",
  name: "HOLY CONVOCATION - 2027",
  dates: "May 27–31, 2027",
  location: "Allen, Texas, USA",
  organizer: "Zion Prayer House, Dallas",
  // Allow arrivals up to 1 day before the event and departures up to 1 day after
  earliestArrival: "2027-05-26",
  latestDeparture: "2027-06-01",
  eventStart: "2027-05-27",
  eventEnd: "2027-05-31",
} as const;
