export type AppointmentStatus =
  | "CONFIRMED"
  | "CANCEL"
  | "NO_SHOW"
  | "NO SHOW"
  | "COMPLETED"
  | "REJECTED";

export type ServiceMethod = "PHYSICAL" | "ONLINE" | "HYBRID" | "BOTH";

export type AppointmentItem = {
  id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  occupied_start?: string | null;
  occupied_end?: string | null;
  google_meet_url: string | null;
  appointment_status: AppointmentStatus;
  billing_status: "BILLED" | "UNBILLED";
  client: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    image: string | null;
    email: string | null;
    phone_number?: string | null;
  } | null;
  practitioner: {
    id: string;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    image: string | null;
    email: string | null;
  } | null;
  service: {
    id: string;
    service_name: string;
    duration: number;
    price: number;
  } | null;
  service_mode: {
    id: string;
    service_method: ServiceMethod;
  } | null;
};

export type AvailableService = {
  id: string;
  service_name: string;
  duration: number;
  buffer_before_minute: number;
  buffer_after_minute: number;
  price: number;
  service_modes: {
    id: string;
    service_method: ServiceMethod;
    is_active: boolean;
  }[];
};
