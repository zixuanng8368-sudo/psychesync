export type ServiceMethod = "PHYSICAL" | "ONLINE";

export interface ServiceModeItem {
  id: string;
  service_id: string;
  service_method: ServiceMethod;
  is_active: boolean;
}

export interface ServiceItem {
  id: string;
  service_name: string;
  service_code: string;
  description: string | null;
  duration: number;
  buffer_before_minute: number;
  buffer_after_minute: number;
  price: number;
  is_active: boolean;
  created_at: string;
  service_mode?: ServiceModeItem[];
}

export interface CreateServiceInput {
  serviceName: string;
  serviceCode: string;
  description: string;
  duration: number;
  isActive: boolean;
  bufferBeforeMinute: number;
  bufferAfterMinute: number;
  price: number;
  serviceModes: ServiceMethod[];
  practitionerIds: string[];
}

export interface UpdateServiceInput extends CreateServiceInput {
  id: string;
}

export type MutationResult<T = void> = {
  success: boolean;
  data?: T;
  error: string | null;
  message?: string;
};
