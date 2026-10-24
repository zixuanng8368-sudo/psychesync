"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { formatFullName, formatPrice } from "@/util/formatter";
import { AvailableService } from "@/type/appointment";
import z from "zod";


export const newAppointmentSchema = z.object({
  serviceId: z.string().min(1, "Please choose a service"),
  practitionerId: z.string().min(1, "Please choose a practitioner"),
  serviceModeId: z.string().min(1, "Please choose an attendance mode"),
  appointmentDate: z.string().min(1, "Please choose a date"),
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

function calculateTimeWithOffset(timeString: string, offsetMinutes: number): string {
  const [hours, minutes] = timeString.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes + offsetMinutes);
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
    watch,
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

  const selectedServiceId = watch("serviceId");
  const selectedPractitionerId = watch("practitionerId");
  const selectedDate = watch("appointmentDate");

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const availableModes = selectedService?.service_modes?.filter((m) => m.is_active) ?? [];

  // 1. Fetch Practitioners
  useEffect(() => {
    if (!selectedServiceId) {
      setPractitioners([]);
      return;
    }

    async function fetchPractitioners() {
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

  // 2. Fetch Working Hours & Existing Bookings for Practitioner
  useEffect(() => {
    if (!selectedPractitionerId) {
      setPractitionerAvailability([]);
      setBookedSlots([]);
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
          .select("occupied_start, occupied_end")
          .eq("practitioner_id", selectedPractitionerId)
          .eq("appointment_date", selectedDate)
          .not("appointment_status", "in", '("CANCEL","REJECTED")');

        if (apptData) {
          setBookedSlots(
            apptData.map((slot) => ({
              start: slot.occupied_start.slice(0, 5),
              end: slot.occupied_end.slice(0, 5),
            }))
          );
        }
      }

      setIsLoadingAvailability(false);
    }

    fetchSchedules();
  }, [selectedPractitionerId, selectedDate, supabase]);

  // 3. Generate Valid Time Slots based on practitioner availability & duration
  const availableTimeSlots = useMemo(() => {
    if (!selectedDate || !selectedService || practitionerAvailability.length === 0) {
      return [];
    }

    const dayName = DAY_MAP[new Date(selectedDate).getDay()];
    const dayRule = practitionerAvailability.find((a) => a.day_of_week === dayName);
    if (!dayRule) return [];

    // Extract start and end hours (HH:mm)
    const startHour = Number.parseInt(dayRule.start_time.slice(11, 13) || dayRule.start_time.slice(0, 2), 10);
    const endHour = Number.parseInt(dayRule.end_time.slice(11, 13) || dayRule.end_time.slice(0, 2), 10);

    const slots: string[] = [];
    const step = Math.max(30, selectedService.duration); // Step through working hours

    let currentMinutes = startHour * 60;
    const endMinutes = endHour * 60;

    while (currentMinutes + selectedService.duration <= endMinutes) {
      const h = Math.floor(currentMinutes / 60);
      const m = currentMinutes % 60;
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      currentMinutes += step;
    }

    return slots;
  }, [selectedDate, selectedService, practitionerAvailability]);

  const isSlotBooked = (time: string) => {
    return bookedSlots.some((slot) => time >= slot.start && time < slot.end);
  };

  const onSubmit = async (data: NewAppointmentFormData) => {
    setErrorMessage(null);

    if (!selectedService) {
      setErrorMessage("Selected service is invalid.");
      return;
    }

    const formattedStartTime = `${data.startTime}:00+00`;
    const formattedEndTime = calculateTimeWithOffset(data.startTime, selectedService.duration);
    const formattedOccupiedStart = calculateTimeWithOffset(
      data.startTime,
      -selectedService.buffer_before_minute
    );
    const formattedOccupiedEnd = calculateTimeWithOffset(
      data.startTime,
      selectedService.duration + selectedService.buffer_after_minute
    );

    // Final conflict safety check
    const { data: conflicts } = await supabase
      .from("appointment")
      .select("id")
      .eq("practitioner_id", data.practitionerId)
      .eq("appointment_date", data.appointmentDate)
      .not("appointment_status", "in", '("CANCEL","REJECTED")')
      .or(`occupied_start.lte.${formattedOccupiedEnd},occupied_end.gte.${formattedOccupiedStart}`);

    if (conflicts && conflicts.length > 0) {
      setErrorMessage("This time slot is already booked. Please choose another.");
      return;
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
    });

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    router.push("/portal/appointments");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-xl border bg-card p-6 shadow-sm">
      {errorMessage && (
        <div className="p-3 text-sm text-red-700 bg-red-100 border border-red-200 rounded-lg">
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
                  {service.service_name} ({service.duration} mins) - {formatPrice(service.price)}
                </option>
              ))}
            </select>
          )}
        />
        {errors.serviceId && <p className="text-xs text-red-500">{errors.serviceId.message}</p>}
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
        {errors.practitionerId && <p className="text-xs text-red-500">{errors.practitionerId.message}</p>}
      </div>

      {/* 3. Select Mode */}
      <div className="space-y-1.5">
        <label htmlFor="serviceModeId" className="text-sm font-medium">
          Select Mode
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
                  {mode.service_method}
                </option>
              ))}
            </select>
          )}
        />
        {errors.serviceModeId && <p className="text-xs text-red-500">{errors.serviceModeId.message}</p>}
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
            <input
              {...field}
              id="appointmentDate"
              type="date"
              min={new Date().toISOString().split("T")[0]}
              disabled={!selectedPractitionerId}
              onChange={(e) => {
                field.onChange(e.target.value);
                setValue("startTime", "");
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          )}
        />
        {errors.appointmentDate && <p className="text-xs text-red-500">{errors.appointmentDate.message}</p>}
      </div>

      {/* 5. Select Time Slot */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium">Select Time Slot</label>
        <Controller
          name="startTime"
          control={control}
          render={({ field }) => (
            <div>
              {availableTimeSlots.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-2">
                  {selectedDate
                    ? "Practitioner has no availability on this day."
                    : "Select a practitioner and date to view time slots."}
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-2 pt-1">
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
        {errors.startTime && <p className="text-xs text-red-500">{errors.startTime.message}</p>}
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