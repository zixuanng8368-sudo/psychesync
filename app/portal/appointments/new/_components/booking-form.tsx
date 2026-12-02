"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { formatFullName, formatPrice, getTodayDateString } from "@/util/formatter";
import { AvailableService } from "@/type/appointment";
import { toast } from "sonner";
import { Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import z from "zod";

export const newAppointmentSchema = z.object({
  serviceId: z.string().min(1, "Please choose a service"),
  practitionerId: z.string().min(1, "Please choose a practitioner"),
  serviceModeId: z.string().min(1, "Please choose an attendance mode"),
  appointmentDate: z
    .string()
    .min(1, "Please choose a date")
    .refine((date) => date >= getTodayDateString(), {
      message: "Appointments cannot be booked for past dates.",
    }),
  startTime: z.string().min(1, "Please choose a time slot"),
});

export type NewAppointmentFormData = z.infer<typeof newAppointmentSchema>;

interface BookingFormProps {
  clientId: string;
  services: AvailableService[];
}

const DAY_MAP: Record<number, string> = {
  0: "SUNDAY",
  1: "MONDAY",
  2: "TUESDAY",
  3: "WEDNESDAY",
  4: "THURSDAY",
  5: "FRIDAY",
  6: "SATURDAY",
};

function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const clean = timeStr.includes("T") ? timeStr.split("T")[1] : timeStr;
  const [h, m] = clean.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function calculateTimeWithOffset(timeString: string, offsetMinutes: number): string {
  const [hours, minutes] = timeString.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes + Number(offsetMinutes));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:00+00`;
}

export function AppointmentBookingForm({
  clientId,
  services,
}: Readonly<BookingFormProps>) {
  const router = useRouter();
  const supabase = createClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // States for dynamic dependent queries
  const [practitioners, setPractitioners] = useState<
    { id: string; first_name: string; middle_name: string | null; last_name: string }[]
  >([]);
  const [practitionerAvailability, setPractitionerAvailability] = useState<
    { day_of_week: string; start_time: string; end_time: string }[]
  >([]);
  const [bookedSlots, setBookedSlots] = useState<{ start: string; end: string }[]>([]);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<NewAppointmentFormData>({
    resolver: zodResolver(newAppointmentSchema),
    defaultValues: {
      serviceId: "",
      practitionerId: "",
      serviceModeId: "",
      appointmentDate: "",
      startTime: "",
    },
  });

  const selectedServiceId = useWatch({ control, name: "serviceId" });
  const selectedPractitionerId = useWatch({ control, name: "practitionerId" });
  const selectedDate = useWatch({ control, name: "appointmentDate" });

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const availableModes = selectedService?.service_modes?.filter((m) => m.is_active) ?? [];

  const [prevServiceId, setPrevServiceId] = useState(selectedServiceId);
  if (selectedServiceId !== prevServiceId) {
    setPrevServiceId(selectedServiceId);
    if (!selectedServiceId) {
      setPractitioners([]);
    }
  }

  // 1. Fetch Practitioners authorized for this specific service via practitioner_service
  useEffect(() => {
    if (!selectedServiceId) {
      return;
    }

    async function fetchPractitioners() {
      const { data: psData, error: psError } = await supabase
        .from("practitioner_service")
        .select(`
          practitioner:user_profile!practitioner_service_practitioner_id_fkey (
            id,
            first_name,
            middle_name,
            last_name
          )
        `)
        .eq("service_id", selectedServiceId);

      if (!psError && psData && psData.length > 0) {
        const assignedPractitioners = psData
          .map((row) => {
            const raw = row.practitioner;
            return (Array.isArray(raw) ? raw[0] : raw) as {
              id: string;
              first_name: string;
              middle_name: string | null;
              last_name: string;
            } | null;
          })
          .filter(Boolean) as {
            id: string;
            first_name: string;
            middle_name: string | null;
            last_name: string;
          }[];

        if (assignedPractitioners.length > 0) {
          setPractitioners(assignedPractitioners);
          return;
        }
      }

      // Fallback: all active practitioners if junction table has not been populated
      const { data, error } = await supabase
        .from("user_profile")
        .select("id, first_name, middle_name, last_name")
        .eq("role", "PRACTITIONER");

      if (!error && data) {
        setPractitioners(data);
      }
    }

    fetchPractitioners();
  }, [selectedServiceId, supabase]);

  const [prevPractitionerId, setPrevPractitionerId] = useState(selectedPractitionerId);
  if (selectedPractitionerId !== prevPractitionerId) {
    setPrevPractitionerId(selectedPractitionerId);
    if (!selectedPractitionerId) {
      setPractitionerAvailability([]);
      setBookedSlots([]);
    }
  }

  // 2. Fetch Working Hours & Existing Bookings for Practitioner
  useEffect(() => {
    if (!selectedPractitionerId) {
      return;
    }

    async function fetchSchedules() {
      setIsLoadingAvailability(true);

      // Fetch practitioner weekly availability rules
      const { data: availData } = await supabase
        .from("availability")
        .select("day_of_week, start_time, end_time")
        .eq("practitioner_id", selectedPractitionerId);

      if (availData) setPractitionerAvailability(availData);

      // Fetch booked appointments on that day if date is selected
      if (selectedDate) {
        const { data: apptData } = await supabase
          .from("appointment")
          .select("occupied_start, occupied_end, start_time, end_time")
          .eq("practitioner_id", selectedPractitionerId)
          .eq("appointment_date", selectedDate)
          .not("appointment_status", "in", '("CANCEL","REJECTED")');

        if (apptData) {
          setBookedSlots(
            apptData.map((slot) => ({
              start: (slot.occupied_start || slot.start_time).slice(0, 5),
              end: (slot.occupied_end || slot.end_time).slice(0, 5),
            })),
          );
        }
      }

      setIsLoadingAvailability(false);
    }

    fetchSchedules();
  }, [selectedPractitionerId, selectedDate, supabase]);

  // 3. Generate Valid Time Slots based on practitioner availability, duration & buffer times
  const availableTimeSlots = useMemo(() => {
    const todayStr = getTodayDateString();
    if (!selectedDate || selectedDate < todayStr || !selectedService || practitionerAvailability.length === 0) {
      return [];
    }

    // Timezone-safe day resolution
    const [year, month, day] = selectedDate.split("-").map(Number);
    const dayName = DAY_MAP[new Date(year, month - 1, day).getDay()];
    const dayRule = practitionerAvailability.find((a) => a.day_of_week === dayName);
    if (!dayRule) return [];

    // Parse exact start and end minutes from availability
    const startMinutes = parseTimeToMinutes(dayRule.start_time);
    const endMinutes = parseTimeToMinutes(dayRule.end_time);

    const duration = Number(selectedService.duration);
    const bufferBefore = Number(selectedService.buffer_before_minute || 0);
    const bufferAfter = Number(selectedService.buffer_after_minute || 0);

    // Slot step: total session cycle = duration + buffer_before + buffer_after
    const step = duration + bufferBefore + bufferAfter;
    if (step <= 0) return [];

    const slots: string[] = [];
    let currentMinutes = startMinutes;

    // Slots generate while consultation finishes within working hours
    while (currentMinutes + duration <= endMinutes) {
      const h = Math.floor(currentMinutes / 60);
      const m = currentMinutes % 60;
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      currentMinutes += step;
    }

    return slots;
  }, [selectedDate, selectedService, practitionerAvailability]);

  // Evaluates candidate slot buffer window against all existing bookings
  const isSlotBooked = (slotTime: string) => {
    if (!selectedService) return false;

    const slotMinutes = parseTimeToMinutes(slotTime);
    const duration = Number(selectedService.duration);
    const bufferBefore = Number(selectedService.buffer_before_minute || 0);
    const bufferAfter = Number(selectedService.buffer_after_minute || 0);

    const candOccupiedStart = slotMinutes - bufferBefore;
    const candOccupiedEnd = slotMinutes + duration + bufferAfter;

    // Block past dates and times that have already elapsed
    const todayStr = getTodayDateString();
    if (selectedDate < todayStr) {
      return true;
    }
    if (selectedDate === todayStr) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      if (slotMinutes <= currentMinutes) {
        return true;
      }
    }

    // Overlap math: candOccupiedStart < bookedEnd && candOccupiedEnd > bookedStart
    return bookedSlots.some((slot) => {
      const bookedStart = parseTimeToMinutes(slot.start);
      const bookedEnd = parseTimeToMinutes(slot.end);
      return candOccupiedStart < bookedEnd && candOccupiedEnd > bookedStart;
    });
  };

  const onSubmit = async (data: NewAppointmentFormData) => {
    setErrorMessage(null);

    const todayStr = getTodayDateString();
    if (data.appointmentDate < todayStr) {
      setErrorMessage("Appointments cannot be booked before today's date.");
      return;
    }

    if (!selectedService) {
      setErrorMessage("Selected service is invalid.");
      return;
    }

    const duration = Number(selectedService.duration);
    const bufferBefore = Number(selectedService.buffer_before_minute || 0);
    const bufferAfter = Number(selectedService.buffer_after_minute || 0);

    const formattedStartTime = `${data.startTime}:00+00`;
    const formattedEndTime = calculateTimeWithOffset(data.startTime, duration);
    const formattedOccupiedStart = calculateTimeWithOffset(
      data.startTime,
      -bufferBefore,
    );
    const formattedOccupiedEnd = calculateTimeWithOffset(
      data.startTime,
      duration + bufferAfter,
    );

    // Final interval conflict safety check
    const { data: conflicts, error: conflictErr } = await supabase
      .from("appointment")
      .select("id")
      .eq("practitioner_id", data.practitionerId)
      .eq("appointment_date", data.appointmentDate)
      .not("appointment_status", "in", '("CANCEL","REJECTED")')
      .lt("occupied_start", formattedOccupiedEnd)
      .gt("occupied_end", formattedOccupiedStart);

    if (conflictErr) {
      setErrorMessage(conflictErr.message);
      return;
    }

    if (conflicts && conflicts.length > 0) {
      setErrorMessage("This time slot has just been booked. Please choose another slot.");
      return;
    }

    // Resolve latest open case if one exists
    let assignedCaseId: string | null = null;
    const { data: openCase } = await supabase
      .from("case")
      .select("id")
      .eq("client_id", clientId)
      .eq("practitioner_id", data.practitionerId)
      .eq("case_status", "OPEN")
      .order("opened_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (openCase?.id) {
      assignedCaseId = openCase.id;
    }

    const { error } = await supabase.from("appointment").insert({
      client_id: clientId,
      practitioner_id: data.practitionerId,
      service_id: data.serviceId,
      service_mode_id: data.serviceModeId,
      appointment_date: data.appointmentDate,
      start_time: formattedStartTime,
      end_time: formattedEndTime,
      occupied_start: formattedOccupiedStart,
      occupied_end: formattedOccupiedEnd,
      appointment_status: "CONFIRMED",
      billing_status: "UNBILLED",
      ...(assignedCaseId ? { case_id: assignedCaseId } : {}),
    });

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    toast.success("Appointment successfully booked!");
    router.push("/portal/appointments");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {errorMessage && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg">
          {errorMessage}
        </div>
      )}

      {/* 1. Select Service */}
      <div className="space-y-1.5">
        <label htmlFor="serviceId" className="text-sm font-medium">
          Select Service
        </label>
        <Controller
          name="serviceId"
          control={control}
          render={({ field }) => (
            <select
              {...field}
              id="serviceId"
              onChange={(e) => {
                field.onChange(e.target.value);
                setValue("practitionerId", "");
                setValue("serviceModeId", "");
                setValue("startTime", "");
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">-- Choose a service --</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.service_name} ({service.duration} mins) – {formatPrice(service.price)}
                </option>
              ))}
            </select>
          )}
        />
        {selectedService && (
          <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>
              Session: <strong>{selectedService.duration}m</strong>
            </span>
            <span>•</span>
            <span>
              Prep buffer: <strong>{selectedService.buffer_before_minute}m</strong>
            </span>
            <span>•</span>
            <span>
              Rest buffer: <strong>{selectedService.buffer_after_minute}m</strong>
            </span>
            <span>•</span>
            <span>
              Total cycle: <strong>{Number(selectedService.duration) + Number(selectedService.buffer_before_minute || 0) + Number(selectedService.buffer_after_minute || 0)}m</strong>
            </span>
          </div>
        )}
        {errors.serviceId && <p className="text-xs text-destructive">{errors.serviceId.message}</p>}
      </div>

      {/* 2. Select Practitioner */}
      <div className="space-y-1.5">
        <label htmlFor="practitionerId" className="text-sm font-medium">
          Select Practitioner
        </label>
        <Controller
          name="practitionerId"
          control={control}
          render={({ field }) => (
            <select
              {...field}
              id="practitionerId"
              disabled={!selectedServiceId}
              onChange={(e) => {
                field.onChange(e.target.value);
                setValue("startTime", "");
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">-- Choose a practitioner --</option>
              {practitioners.map((p) => (
                <option key={p.id} value={p.id}>
                  {formatFullName(p.first_name, p.middle_name, p.last_name)}
                </option>
              ))}
            </select>
          )}
        />
        {errors.practitionerId && <p className="text-xs text-destructive">{errors.practitionerId.message}</p>}
      </div>

      {/* 3. Select Mode */}
      <div className="space-y-1.5">
        <label htmlFor="serviceModeId" className="text-sm font-medium">
          Attendance Mode
        </label>
        <Controller
          name="serviceModeId"
          control={control}
          render={({ field }) => (
            <select
              {...field}
              id="serviceModeId"
              disabled={!selectedServiceId}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">-- Choose attendance mode --</option>
              {availableModes.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.service_method === "ONLINE"
                    ? "Online (Telehealth Conference)"
                    : mode.service_method === "PHYSICAL"
                      ? "Physical (In-Clinic Consultation)"
                      : mode.service_method}
                </option>
              ))}
            </select>
          )}
        />
        {errors.serviceModeId && <p className="text-xs text-destructive">{errors.serviceModeId.message}</p>}
      </div>

      {/* 4. Select Date */}
      <div className="space-y-1.5">
        <label htmlFor="appointmentDate" className="text-sm font-medium">
          Select Date
        </label>
        <Controller
          name="appointmentDate"
          control={control}
          render={({ field }) => (
            <Input
              {...field}
              id="appointmentDate"
              type="date"
              min={getTodayDateString()}
              disabled={!selectedPractitionerId}
              onChange={(e) => {
                field.onChange(e.target.value);
                setValue("startTime", "");
              }}
            />
          )}
        />
        {errors.appointmentDate && <p className="text-xs text-destructive">{errors.appointmentDate.message}</p>}
      </div>

      {/* 5. Select Time Slot */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium">Select Time Slot</label>
          {selectedService && (
            <span className="text-[11px] text-muted-foreground">
              Slots calculated at {Number(selectedService.duration) + Number(selectedService.buffer_before_minute || 0) + Number(selectedService.buffer_after_minute || 0)}m intervals
            </span>
          )}
        </div>
        <Controller
          name="startTime"
          control={control}
          render={({ field }) => (
            <div>
              {availableTimeSlots.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-2">
                  {selectedDate && selectedDate < getTodayDateString()
                    ? "Appointments cannot be booked for dates in the past."
                    : selectedDate
                    ? "Practitioner has no availability on this day."
                    : "Select a practitioner and date to view time slots."}
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 pt-1">
                  {availableTimeSlots.map((slot) => {
                    const booked = isSlotBooked(slot);
                    const isSelected = field.value === slot;

                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={booked || isLoadingAvailability}
                        onClick={() => field.onChange(slot)}
                        className={`rounded-md border py-2 text-xs font-semibold transition ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary"
                            : booked
                              ? "bg-muted/40 text-muted-foreground line-through cursor-not-allowed border-transparent"
                              : "bg-background hover:bg-muted border-input"
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        />
        {errors.startTime && <p className="text-xs text-destructive">{errors.startTime.message}</p>}
      </div>

      {/* Submit Button */}
      <div className="pt-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow hover:opacity-90 transition disabled:opacity-50"
        >
          {isSubmitting ? "Booking..." : "Confirm Appointment"}
        </button>
      </div>
    </form>
  );
}
