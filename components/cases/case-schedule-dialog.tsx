"use client";

import { useState, useEffect, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Clock, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { createCaseAppointment } from "@/data-mutate/appointment";
import { AvailableService } from "@/type/appointment";
import { formatPrice, getTodayDateString } from "@/util/formatter";
import { toast } from "sonner";

interface CaseScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string;
  clientId: string;
  clientName: string;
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

export function CaseScheduleDialog({
  open,
  onOpenChange,
  caseId,
  clientId,
  clientName,
}: Readonly<CaseScheduleDialogProps>) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  const [services, setServices] = useState<AvailableService[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [selectedModeId, setSelectedModeId] = useState<string>("");
  const [appointmentDate, setAppointmentDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  const [practitionerAvailability, setPractitionerAvailability] = useState<
    { day_of_week: string; start_time: string; end_time: string }[]
  >([]);
  const [bookedSlots, setBookedSlots] = useState<{ start: string; end: string }[]>([]);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);

  // 1. Fetch active services
  useEffect(() => {
    if (!open) return;

    async function fetchServices() {
      const { data, error } = await supabase
        .from("service")
        .select(`
          id,
          service_name,
          duration,
          buffer_before_minute,
          buffer_after_minute,
          price,
          service_modes:service_mode (
            id,
            service_method,
            is_active
          )
        `)
        .eq("is_active", true);

      if (!error && data) {
        const activeServices = (data as unknown as AvailableService[]) ?? [];
        setServices(activeServices);
        if (activeServices.length > 0 && !selectedServiceId) {
          setSelectedServiceId(activeServices[0].id);
          const activeModes = activeServices[0].service_modes?.filter((m) => m.is_active) ?? [];
          if (activeModes.length > 0) {
            setSelectedModeId(activeModes[0].id);
          }
        }
      }
    }

    fetchServices();
  }, [open, supabase, selectedServiceId]);

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const availableModes = selectedService?.service_modes?.filter((m) => m.is_active) ?? [];

  // Update selected mode if service changes
  useEffect(() => {
    if (availableModes.length > 0 && !availableModes.some((m) => m.id === selectedModeId)) {
      setSelectedModeId(availableModes[0].id);
    }
  }, [availableModes, selectedModeId]);

  // 2. Fetch current practitioner working hours and booked slots
  useEffect(() => {
    if (!open) return;

    async function fetchSchedules() {
      setIsLoadingAvailability(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("user_profile")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!profile) return;

      // Fetch availability
      const { data: availData } = await supabase
        .from("availability")
        .select("day_of_week, start_time, end_time")
        .eq("practitioner_id", profile.id);

      if (availData) setPractitionerAvailability(availData);

      // Fetch existing bookings if date is chosen
      if (appointmentDate) {
        const { data: apptData } = await supabase
          .from("appointment")
          .select("occupied_start, occupied_end, start_time, end_time")
          .eq("practitioner_id", profile.id)
          .eq("appointment_date", appointmentDate)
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
  }, [open, appointmentDate, supabase]);

  // 3. Compute available time slots based on service duration & buffers
  const availableTimeSlots = useMemo(() => {
    const todayStr = getTodayDateString();
    if (!appointmentDate || appointmentDate < todayStr || !selectedService || practitionerAvailability.length === 0) {
      return [];
    }

    const [year, month, day] = appointmentDate.split("-").map(Number);
    const dayName = DAY_MAP[new Date(year, month - 1, day).getDay()];
    const dayRule = practitionerAvailability.find((a) => a.day_of_week === dayName);
    if (!dayRule) return [];

    const startMinutes = parseTimeToMinutes(dayRule.start_time);
    const endMinutes = parseTimeToMinutes(dayRule.end_time);

    const duration = Number(selectedService.duration);
    const bufferBefore = Number(selectedService.buffer_before_minute || 0);
    const bufferAfter = Number(selectedService.buffer_after_minute || 0);

    const step = duration + bufferBefore + bufferAfter;
    if (step <= 0) return [];

    const slots: string[] = [];
    let currentMinutes = startMinutes;

    while (currentMinutes + duration <= endMinutes) {
      const h = Math.floor(currentMinutes / 60);
      const m = currentMinutes % 60;
      slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
      currentMinutes += step;
    }

    return slots;
  }, [appointmentDate, selectedService, practitionerAvailability]);

  // Check if slot collides with existing bookings
  const isSlotBooked = (slotTime: string) => {
    if (!selectedService) return false;

    const slotMinutes = parseTimeToMinutes(slotTime);
    const duration = Number(selectedService.duration);
    const bufferBefore = Number(selectedService.buffer_before_minute || 0);
    const bufferAfter = Number(selectedService.buffer_after_minute || 0);

    const candOccupiedStart = slotMinutes - bufferBefore;
    const candOccupiedEnd = slotMinutes + duration + bufferAfter;

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (appointmentDate === todayStr) {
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

  const handleSchedule = () => {
    if (!selectedServiceId || !selectedModeId || !appointmentDate || !selectedSlot) {
      toast.error("Please fill in all scheduling fields.");
      return;
    }

    const todayStr = getTodayDateString();
    if (appointmentDate < todayStr) {
      toast.error("Appointments cannot be scheduled for past dates.");
      return;
    }

    startTransition(async () => {
      const res = await createCaseAppointment({
        caseId,
        clientId,
        serviceId: selectedServiceId,
        serviceModeId: selectedModeId,
        appointmentDate,
        startTime: selectedSlot,
      });

      if (!res.success) {
        toast.error(res.error ?? "Failed to schedule case appointment.");
        return;
      }

      toast.success(`Session scheduled successfully for ${clientName}!`);
      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold tracking-tight">
            Schedule Session for {clientName}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Schedule a follow-up consultation directly under this case. The appointment will be automatically linked to this clinical case record.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          {/* Service selection */}
          <div className="space-y-1.5">
            <label htmlFor="case-service" className="font-semibold text-foreground">
              Counselling Service
            </label>
            <select
              id="case-service"
              value={selectedServiceId}
              onChange={(e) => {
                setSelectedServiceId(e.target.value);
                setSelectedSlot("");
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.service_name} ({s.duration} mins) – {formatPrice(s.price)}
                </option>
              ))}
            </select>

            {selectedService && (
              <div className="flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                <Clock className="h-3 w-3 text-primary" />
                <span>Session: {selectedService.duration}m</span>
                <span>•</span>
                <span>Prep: {selectedService.buffer_before_minute}m</span>
                <span>•</span>
                <span>Rest: {selectedService.buffer_after_minute}m</span>
                <span>•</span>
                <span>Cycle: {Number(selectedService.duration) + Number(selectedService.buffer_before_minute || 0) + Number(selectedService.buffer_after_minute || 0)}m</span>
              </div>
            )}
          </div>

          {/* Mode selection */}
          <div className="space-y-1.5">
            <label htmlFor="case-mode" className="font-semibold text-foreground">
              Delivery Mode
            </label>
            <select
              id="case-mode"
              value={selectedModeId}
              onChange={(e) => setSelectedModeId(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            >
              {availableModes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.service_method === "ONLINE"
                    ? "Online Consultation (Telehealth)"
                    : m.service_method === "PHYSICAL"
                      ? "Physical (In-Clinic Consultation)"
                      : m.service_method}
                </option>
              ))}
            </select>
          </div>

          {/* Date selection */}
          <div className="space-y-1.5">
            <label htmlFor="case-date" className="font-semibold text-foreground">
              Session Date
            </label>
            <input
              id="case-date"
              type="date"
              min={getTodayDateString()}
              value={appointmentDate}
              onChange={(e) => {
                setAppointmentDate(e.target.value);
                setSelectedSlot("");
              }}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Slot selection */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-foreground">
                Available Time Slot
              </label>
              {selectedService && (
                <span className="text-[11px] text-muted-foreground">
                  {Number(selectedService.duration) + Number(selectedService.buffer_before_minute || 0) + Number(selectedService.buffer_after_minute || 0)}m intervals
                </span>
              )}
            </div>
            {!appointmentDate ? (
              <p className="text-muted-foreground italic py-1">
                Choose a session date above to view your working slots.
              </p>
            ) : appointmentDate < getTodayDateString() ? (
              <p className="text-destructive font-medium italic py-1">
                Appointments cannot be scheduled for dates in the past.
              </p>
            ) : availableTimeSlots.length === 0 ? (
              <p className="text-muted-foreground italic py-1">
                You do not have active working hours configured on this day of week.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-2 pt-1 max-h-48 overflow-y-auto p-1 border rounded-lg">
                {availableTimeSlots.map((slot) => {
                  const booked = isSlotBooked(slot);
                  const isSelected = selectedSlot === slot;

                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={booked || isLoadingAvailability}
                      onClick={() => setSelectedSlot(slot)}
                      className={`rounded-md border py-1.5 text-xs font-semibold transition ${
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
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSchedule}
            disabled={
              isPending ||
              !selectedServiceId ||
              !selectedModeId ||
              !appointmentDate ||
              !selectedSlot
            }
            className="text-xs gap-1.5"
          >
            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Confirm Session
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
