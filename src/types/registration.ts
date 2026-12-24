export interface RegistrationFormData {
  full_name: string;
  email: string;
  phone: string;
  city: string;
  state_province: string;
  postal_code: string;
  country: string;
  arrival_date: string;   // ISO date string YYYY-MM-DD
  arrival_time: string;   // HH:MM (24-hour)
  departure_date: string;
  departure_time: string; // HH:MM, needed when a ride is
  arrival_airport: string;
  arrival_flight: string;
  departure_airport: string; // empty: same as arrival
  departure_flight: string;
  bags: number;
  car_seats: number;
  kid_names: string[];    // children under 15, included in attendee_count
  kid_ages: string[];     // one per child, "0" (under 1) to "14"
  kid_genders: string[];  // one per child, from KID_GENDERS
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

export const OTHER_PLACE = "Other place";
export const AIRPORTS = ["DFW (Dallas/Fort Worth)", "DAL (Dallas Love Field)", OTHER_PLACE] as const;

export const KID_GENDERS = ["Boy", "Girl"] as const;

// Date boundaries for the event (configurable)
export const EVENT_CONFIG = {
  theme: "Come, and let us go up to the mountain of the Lord, To the house of the God of Jacob",
  themeReference: "Micah 4:2",
  // Telugu wording as given by the church.
  themeTelugu: "యాకోబు దేవుని మందిరమునకు యెహోవా పర్వతమునకు మనము వెళ్లుదము రండి",
  themeTeluguReference: "మీకా 4:2",
  name: "HOLY CONVOCATION - 2027",
  dates: "May 27–31, 2027",
  location: "Allen, Texas, USA",
  venue: "Courtyard by Marriott Allen",
  venueAddress: "210 E Stacy Rd, Allen, TX 75002",
  organizer: "Zion Prayer House, Dallas",
  // Arrivals start on the first day; departures may be up to 1 day after the event
  earliestArrival: "2027-05-27",
  latestDeparture: "2027-06-01",
  eventStart: "2027-05-27",
  eventEnd: "2027-05-31",
} as const;
