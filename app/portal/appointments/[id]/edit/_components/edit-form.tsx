"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { formatFullName, formatPrice } from "@/util/formatter";
import { NewAppointmentFormData, newAppointmentSchema } from "../../../new/_components/booking-form";
import { AvailableService } from "@/type/appointment";
import { toast } from "sonner";

interface EditAppointmentFormProps {
  appointmentId: string;
  services: AvailableService[];
  defaultValues: NewAppointmentFormData;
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
  const clean = timeStr.includes("T") ? timeStr.split("T")[1] : timeStr;
  const [h, m] = clean.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function calculateTimeWithOffset(timeString: string, offsetMinutes: number): string {
  const [hours, minutes] = timeString.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes + offsetMinutes);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:00+00`;
}

export function EditAppointmentForm({
  appointmentId,
  services,
  defaultValues,
}: Readonly<EditAppointmentFormProps>) {
  const router = useRouter();
  const supabase = createClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    defaultValues,
  });

  const selectedServiceId = watch("serviceId");
  const selectedPractitionerId = watch("practitionerId");
  const selectedDate = watch("appointmentDate");

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const availableModes = selectedService?.service_modes?.filter((m) => m.is_active) ?? [];

  // Fetch practitioners
  useEffect(() => {
    async function fetchPractitioners() {
      const { data, error } = await supabase
        .from("user_profile")
        .select("id, first_name, middle_name, last_name")
        .eq("role", "PRACTITIONER");

      if (!error && data) setPractitioners(data);
    }
    fetchPractitioners();
  }, [supabase]);

  // Fetch availability & bookings (excluding current appointment being edited)
  useEffect(() => {
    if (!selectedPractitionerId) {
      setPractitionerAvailability([]);
      setBookedSlots([]);
      return;
    }

    async function fetchSchedules() {
      setIsLoadingAvailability(true);

      const { data: availData } = await supabase
        .from("availability")
        .select("day_of_week, start_time, end_time")
        .eq("practitioner_id", selectedPractitionerId);

      if (availData) setPractitionerAvailability(availData);

      if (selectedDate) {
        const { data: apptData } = await supabase
          .from("appointment")
          .select("occupied_start, occupied_end")
          .eq("practitioner_id", selectedPractitionerId)
          .eq("appointment_date", selectedDate)
          .neq("id", appointmentId) // Exclude current appointment
          .not("appointment_status", "in", '("CANCEL","REJECTED")');

        if (apptData) {
          setBookedSlots(
            apptData.map((slot) => ({
              start: slot.occupied_start.slice(0, 5),
              end: slot.occupied_end.slice(0, 5),
            })),
          );
        }
      }
      setIsLoadingAvailability(false);
    }

    fetchSchedules();
  }, [selectedPractitionerId, selectedDate, appointmentId, supabase]);

  // Generate slots with timezone safety
  const availableTimeSlots = useMemo(() => {
    if (!selectedDate || !selectedService || practitionerAvailability.length === 0) {
      return [];
    }

    const [year, month, day] = selectedDate.split("-").map(Number);
    const dayName = DAY_MAP[new Date(year, month - 1, day).getDay()];
    const dayRule = practitionerAvailability.find((a) => a.day_of_week === dayName);
    if (!dayRule) return [];

    const startHour = Number.parseInt(
      dayRule.start_time.slice(11, 13) || dayRule.start_time.slice(0, 2),
      10,
    );
    const endHour = Number.parseInt(
      dayRule.end_time.slice(11, 13) || dayRule.end_time.slice(0, 2),
      10,
    );

    const slots: string[] = [];
    const step = 30; // 30-min standard increments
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

  // Slot collision check: candOccupiedStart < bookedEnd && candOccupiedEnd > bookedStart
  const isSlotBooked = (slotTime: string) => {
    if (!selectedService) return false;

    const slotMinutes = parseTimeToMinutes(slotTime);
    const candOccupiedStart = slotMinutes - selectedService.buffer_before_minute;
    const candOccupiedEnd =
      slotMinutes + selectedService.duration + selectedService.buffer_after_minute;

    // Check against today past time
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (selectedDate === todayStr) {
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      if (slotMinutes <= currentMinutes) {
        return true;
      }
    }

    return bookedSlots.some((slot) => {
      const bookedStart = parseTimeToMinutes(slot.start);
      const bookedEnd = parseTimeToMinutes(slot.end);
      return candOccupiedStart < bookedEnd && candOccupiedEnd > bookedStart;
    });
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
      -selectedService.buffer_before_minute,
    );
    const formattedOccupiedEnd = calculateTimeWithOffset(
      data.startTime,
      selectedService.duration + selectedService.buffer_after_minute,
    );

    // Collision check excluding current appointment
    const { data: conflicts, error: conflictErr } = await supabase
      .from("appointment")
      .select("id")
      .eq("practitioner_id", data.practitionerId)
      .eq("appointment_date", data.appointmentDate)
      .neq("id", appointmentId)
      .not("appointment_status", "in", '("CANCEL","REJECTED")')
      .lt("occupied_start", formattedOccupiedEnd)
      .gt("occupied_end", formattedOccupiedStart);

    if (conflictErr) {
      setErrorMessage(conflictErr.message);
      return;
    }

    if (conflicts && conflicts.length > 0) {
      setErrorMessage("This time slot is already taken. Please choose another.");
      return;
    }

    const { error } = await supabase
      .from("appointment")
      .update({
        practitioner_id: data.practitionerId,
        service_id: data.serviceId,
        service_mode_id: data.serviceModeId,
        appointment_date: data.appointmentDate,
        start_time: formattedStartTime,
        end_time: formattedEndTime,
        occupied_start: formattedOccupiedStart,
        occupied_end: formattedOccupiedEnd,
      })
      .eq("id", appointmentId);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    toast.success("Appointment rescheduled successfully!");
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
        <label htmlFor="serviceId" className="text-sm font-medium">Select Service</label>
        <Controller
          name="serviceId"
          control={control}
          render={({ field }) => (
            <select
              {...field}
              id="serviceId"
              onChange={(e) => {
                field.onChange(e.target.value);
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
        {errors.serviceId && <p className="text-xs text-destructive">{errors.serviceId.message}</p>}
      </div>

      {/* 2. Select Practitioner */}
      <div className="space-y-1.5">
        <label htmlFor="practitionerId" className="text-sm font-medium">Select Practitioner</label>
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
        <label htmlFor="serviceModeId" className="text-sm font-medium">Attendance Mode</label>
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
        <label htmlFor="appointmentDate" className="text-sm font-medium">Select Date</label>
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
        {errors.appointmentDate && <p className="text-xs text-destructive">{errors.appointmentDate.message}</p>}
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
          {isSubmitting ? "Updating..." : "Update Appointment"}
        </button>
      </div>
    </form>
  );
}
