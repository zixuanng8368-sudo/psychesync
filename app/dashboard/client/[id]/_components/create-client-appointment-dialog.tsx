"use client";

import { useEffect, useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  FolderOpen,
  FolderPlus,
  Loader2,
  MapPin,
  Plus,
  Video,
  User,
  AlertCircle,
  CheckCircle2,
  Hourglass,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ClientDossierCase } from "@/type/clients";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface ServiceOption {
  id: string;
  service_name: string;
  duration: number;
  buffer_before_minute: number | null;
  buffer_after_minute: number | null;
  price: number;
  service_modes: Array<{
    id: string;
    service_method: string;
    is_active: boolean;
  }>;
}

interface PractitionerAvailability {
  day_of_week: string;
  start_time: string;
  end_time: string;
}

interface CreateClientAppointmentDialogProps {
  clientId: string;
  clientName: string;
  cases: ClientDossierCase[];
  practitionerProfileId?: string;
  trigger?: React.ReactNode;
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

const DAY_LABELS: Record<string, string> = {
  MONDAY: "Mon",
  TUESDAY: "Tue",
  WEDNESDAY: "Wed",
  THURSDAY: "Thu",
  FRIDAY: "Fri",
  SATURDAY: "Sat",
  SUNDAY: "Sun",
};

function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const clean = timeStr.includes("T") ? timeStr.split("T")[1] : timeStr;
  const [h, m] = clean.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export default function CreateClientAppointmentDialog({
  clientId,
  clientName,
  cases,
  practitionerProfileId,
  trigger,
}: Readonly<CreateClientAppointmentDialogProps>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();

  // Current logged in user profile ID
  const [currentUserId, setCurrentUserId] = useState<string>(practitionerProfileId ?? "");

  // Case Selection State: "EXISTING" or "NEW"
  const defaultOpenCase = cases.find((c) => c.case_status === "OPEN") || cases[0];
  const [caseType, setCaseType] = useState<"EXISTING" | "NEW">(
    cases.length > 0 ? "EXISTING" : "NEW",
  );
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    defaultOpenCase?.id || "",
  );
  const [newCaseTitle, setNewCaseTitle] = useState("");
  const [newCaseDescription, setNewCaseDescription] = useState("");

  // Services State
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [selectedModeId, setSelectedModeId] = useState<string>("");

  // Date and Time State
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  const [appointmentDate, setAppointmentDate] = useState<string>(tomorrowStr);
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  // Availability & Bookings State
  const [practitionerAvailability, setPractitionerAvailability] = useState<PractitionerAvailability[]>([]);
  const [bookedSlots, setBookedSlots] = useState<{ start: string; end: string }[]>([]);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);

  // Resolve target practitioner
  const selectedCase = cases.find((c) => c.id === selectedCaseId);
  const targetPractitionerId =
    caseType === "EXISTING" && selectedCase?.practitioner_id
      ? selectedCase.practitioner_id
      : currentUserId;

  const targetPractitionerName =
    caseType === "EXISTING" && selectedCase?.practitioner
      ? `${selectedCase.practitioner.first_name} ${selectedCase.practitioner.last_name}`
      : "You (Attending Practitioner)";

  // 1. Fetch current user if not provided via props
  useEffect(() => {
    if (!open || currentUserId) return;

    async function fetchUser() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("user_profile")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profile?.id) {
        setCurrentUserId(profile.id);
      }
    }

    fetchUser();
  }, [open, currentUserId]);

  // 2. Load available services on dialog open
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    async function fetchServices() {
      setLoadingServices(true);
      try {
        const supabase = createClient();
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
          .eq("is_active", true)
          .order("service_name");

        if (error) {
          console.error("Error fetching services:", error);
          toast.error("Failed to load available services.");
          return;
        }

        if (isMounted && data) {
          const rawServices = data as unknown as ServiceOption[];
          setServices(rawServices);
          if (rawServices.length > 0 && !selectedServiceId) {
            setSelectedServiceId(rawServices[0].id);
            const activeModes = rawServices[0].service_modes?.filter((m) => m.is_active) ?? [];
            if (activeModes.length > 0) {
              setSelectedModeId(activeModes[0].id);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load services:", err);
      } finally {
        if (isMounted) setLoadingServices(false);
      }
    }

    fetchServices();

    return () => {
      isMounted = false;
    };
  }, [open, selectedServiceId]);

  // 3. Fetch weekly availability schedule for target practitioner
  useEffect(() => {
    if (!open || !targetPractitionerId) return;

    let isMounted = true;
    async function fetchAvailability() {
      setIsLoadingAvailability(true);
      try {
        const supabase = createClient();
        const { data: availData, error } = await supabase
          .from("availability")
          .select("day_of_week, start_time, end_time")
          .eq("practitioner_id", targetPractitionerId);

        if (error) {
          console.error("Failed to fetch availability:", error);
        }

        if (isMounted) {
          setPractitionerAvailability(availData ?? []);
        }
      } catch (err) {
        console.error("Failed to fetch schedule:", err);
      } finally {
        if (isMounted) setIsLoadingAvailability(false);
      }
    }

    fetchAvailability();

    return () => {
      isMounted = false;
    };
  }, [open, targetPractitionerId]);

  // 4. Fetch existing booked appointments for target practitioner on selected date
  useEffect(() => {
    if (!open || !targetPractitionerId || !appointmentDate) {
      return;
    }

    let isMounted = true;
    async function fetchBookings() {
      try {
        const supabase = createClient();
        const { data: apptData, error } = await supabase
          .from("appointment")
          .select("occupied_start, occupied_end, start_time, end_time")
          .eq("practitioner_id", targetPractitionerId)
          .eq("appointment_date", appointmentDate)
          .not("appointment_status", "in", '("CANCEL","REJECTED")');

        if (error) {
          console.error("Failed to fetch bookings:", error);
          return;
        }

        if (isMounted && apptData) {
          setBookedSlots(
            apptData.map((slot) => ({
              start: (slot.occupied_start || slot.start_time).slice(0, 5),
              end: (slot.occupied_end || slot.end_time).slice(0, 5),
            })),
          );
        }
      } catch (err) {
        console.error("Failed to load day bookings:", err);
      }
    }

    fetchBookings();

    return () => {
      isMounted = false;
    };
  }, [open, targetPractitionerId, appointmentDate]);

  // Selected Service & Available Modes
  const currentService = services.find((s) => s.id === selectedServiceId);
  const availableModes = currentService?.service_modes?.filter((m) => m.is_active) ?? [];

  const handleServiceChange = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    setSelectedSlot("");
    const chosen = services.find((s) => s.id === serviceId);
    const activeModes = chosen?.service_modes?.filter((m) => m.is_active) ?? [];
    if (activeModes.length > 0) {
      setSelectedModeId(activeModes[0].id);
    } else {
      setSelectedModeId("");
    }
  };

  // Compute Active Working Rule for the Selected Date
  const selectedDayInfo = useMemo(() => {
    if (!appointmentDate) return null;
    const [year, month, day] = appointmentDate.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    const dayName = DAY_MAP[dateObj.getDay()];

    // Fallback to standard Mon-Fri clinic hours (09:00 - 17:00) if no custom availability is configured
    const effectiveSchedule =
      practitionerAvailability.length > 0
        ? practitionerAvailability
        : [
            { day_of_week: "MONDAY", start_time: "09:00:00", end_time: "17:00:00" },
            { day_of_week: "TUESDAY", start_time: "09:00:00", end_time: "17:00:00" },
            { day_of_week: "WEDNESDAY", start_time: "09:00:00", end_time: "17:00:00" },
            { day_of_week: "THURSDAY", start_time: "09:00:00", end_time: "17:00:00" },
            { day_of_week: "FRIDAY", start_time: "09:00:00", end_time: "17:00:00" },
          ];

    const rule = effectiveSchedule.find((a) => a.day_of_week === dayName);

    return {
      dayName,
      rule,
      activeDays: Array.from(new Set(effectiveSchedule.map((a) => a.day_of_week))),
      hasCustomAvailability: practitionerAvailability.length > 0,
    };
  }, [appointmentDate, practitionerAvailability]);

  // 5. Generate and Validate Time Slots based on Duration + Buffers + Availability
  const computeSlots = () => {
    if (!appointmentDate || !currentService || !selectedDayInfo?.rule) {
      return [];
    }

    const { rule } = selectedDayInfo;
    const startMinutes = parseTimeToMinutes(rule.start_time);
    const endMinutes = parseTimeToMinutes(rule.end_time);

    const duration = Number(currentService.duration);
    const bufferBefore = Number(currentService.buffer_before_minute || 0);
    const bufferAfter = Number(currentService.buffer_after_minute || 0);

    // Step cycle = duration + buffer_before + buffer_after
    const step = duration + bufferBefore + bufferAfter;
    if (step <= 0) return [];

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const isToday = appointmentDate === todayStr;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const slots: Array<{
      time: string;
      endTime: string;
      occupiedStart: string;
      occupiedEnd: string;
      isBooked: boolean;
      bookedReason?: string;
    }> = [];

    let cur = startMinutes;

    while (cur + duration <= endMinutes) {
      const h = Math.floor(cur / 60);
      const m = cur % 60;
      const slotTime = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

      const sessionEndMinutes = cur + duration;
      const endH = Math.floor(sessionEndMinutes / 60);
      const endM = sessionEndMinutes % 60;
      const endTime = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;

      // Occupied buffer window
      const candOccupiedStart = cur - bufferBefore;
      const candOccupiedEnd = cur + duration + bufferAfter;

      const occStartH = Math.floor(candOccupiedStart / 60);
      const occStartM = candOccupiedStart % 60;
      const occupiedStart = `${String(occStartH).padStart(2, "0")}:${String(occStartM).padStart(2, "0")}`;

      const occEndH = Math.floor(candOccupiedEnd / 60);
      const occEndM = candOccupiedEnd % 60;
      const occupiedEnd = `${String(occEndH).padStart(2, "0")}:${String(occEndM).padStart(2, "0")}`;

      let isBooked = false;
      let bookedReason: string | undefined;

      // Past time check if booking for today
      if (isToday && cur <= currentMinutes) {
        isBooked = true;
        bookedReason = "Past";
      }

      // Check collision against booked slots (including buffer overlaps)
      if (!isBooked) {
        const activeBookedSlots =
          !open || !targetPractitionerId || !appointmentDate ? [] : bookedSlots;
        const hasCollision = activeBookedSlots.some((slot) => {
          const bookedStart = parseTimeToMinutes(slot.start);
          const bookedEnd = parseTimeToMinutes(slot.end);
          return candOccupiedStart < bookedEnd && candOccupiedEnd > bookedStart;
        });

        if (hasCollision) {
          isBooked = true;
          bookedReason = "Booked";
        }
      }

      slots.push({
        time: slotTime,
        endTime,
        occupiedStart,
        occupiedEnd,
        isBooked,
        bookedReason,
      });

      cur += step;
    }

    return slots;
  };
  const computedSlots = computeSlots();

  // Selected slot details
  const selectedSlotDetails = computedSlots.find((s) => s.time === selectedSlot);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedServiceId) {
      toast.error("Please select a counselling service.");
      return;
    }

    if (!selectedModeId) {
      toast.error("Please select a consultation mode.");
      return;
    }

    if (!appointmentDate) {
      toast.error("Please select an appointment date.");
      return;
    }

    if (!selectedSlot) {
      toast.error("Please choose an available session time slot.");
      return;
    }

    startSubmitting(async () => {
      let targetCaseId = selectedCaseId;

      // 1. If "NEW", create case first
      if (caseType === "NEW") {
        if (!newCaseTitle.trim()) {
          toast.error("Please provide a title for the new case.");
          return;
        }

        const caseResponse = await fetch("/api/cases", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId,
            caseTitle: newCaseTitle.trim(),
            caseDescription: newCaseDescription.trim() || undefined,
            openedDate: appointmentDate,
          }),
        });
        const caseRes = await caseResponse.json();

        if (!caseResponse.ok || !caseRes.success || !caseRes.data?.id) {
          toast.error(caseRes.error || "Failed to create new clinical case.");
          return;
        }

        targetCaseId = caseRes.data.id;
      } else {
        if (!targetCaseId) {
          toast.error("Please select an existing case for this appointment.");
          return;
        }
      }

      // 2. Create the appointment under the case (with strict buffer collision validation)
      const apptResponse = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: targetCaseId,
          clientId,
          serviceId: selectedServiceId,
          serviceModeId: selectedModeId,
          appointmentDate,
          startTime: selectedSlot,
        }),
      });
      const apptRes = await apptResponse.json();

      if (!apptResponse.ok || !apptRes.success) {
        toast.error(apptRes.error || "Failed to schedule appointment.");
        return;
      }

      toast.success("Appointment successfully scheduled.");
      setOpen(false);
      setNewCaseTitle("");
      setNewCaseDescription("");
      setSelectedSlot("");
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" className="gap-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>Create Appointment</span>
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            <span>Book Appointment for {clientName}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Schedule a clinical consultation session linked to an existing case or create a new case.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Section 1: Case Association */}
          <div className="rounded-lg border border-border p-3.5 bg-muted/20 space-y-2.5">
            <label className="text-[11px] font-semibold text-foreground uppercase tracking-wider block">
              Case Association
            </label>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={caseType === "EXISTING" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setCaseType("EXISTING");
                  setSelectedSlot("");
                }}
                disabled={cases.length === 0}
                className="gap-1.5 text-xs flex-1 h-8"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Existing Case {cases.length > 0 ? `(${cases.length})` : "(None)"}</span>
              </Button>

              <Button
                type="button"
                variant={caseType === "NEW" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setCaseType("NEW");
                  setSelectedSlot("");
                }}
                className="gap-1.5 text-xs flex-1 h-8"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>Create New Case</span>
              </Button>
            </div>

            {caseType === "EXISTING" ? (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-foreground">
                    Select Case <span className="text-destructive">*</span>
                  </label>
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <User className="h-3 w-3" />
                    <span>Attending: {targetPractitionerName}</span>
                  </span>
                </div>
                <select
                  value={selectedCaseId}
                  onChange={(e) => {
                    setSelectedCaseId(e.target.value);
                    setSelectedSlot("");
                  }}
                  className="w-full h-8 rounded-md border border-input bg-background px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  required
                >
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.case_title} ({c.case_status === "OPEN" ? "Active" : "Closed"})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">
                    New Case Title <span className="text-destructive">*</span>
                  </label>
                  <Input
                    placeholder="e.g. Cognitive Behavioral Therapy for Generalized Anxiety"
                    value={newCaseTitle}
                    onChange={(e) => setNewCaseTitle(e.target.value)}
                    className="h-8 text-xs"
                    required={caseType === "NEW"}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">
                    Case Description / Clinical Goals (Optional)
                  </label>
                  <Textarea
                    placeholder="Outline initial presenting concerns or diagnostic goals..."
                    value={newCaseDescription}
                    onChange={(e) => setNewCaseDescription(e.target.value)}
                    rows={2}
                    className="text-xs resize-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Service Selection */}
          <div className="space-y-2.5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground flex items-center justify-between">
                <span>Select Service <span className="text-destructive">*</span></span>
                {loadingServices && (
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <Loader2 className="h-3 w-3 animate-spin" /> Loading services...
                  </span>
                )}
              </label>

              <select
                value={selectedServiceId}
                onChange={(e) => handleServiceChange(e.target.value)}
                disabled={loadingServices || services.length === 0}
                className="w-full h-8 rounded-md border border-input bg-background px-3 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                required
              >
                {services.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.service_name} • {srv.duration} mins • RM {Number(srv.price).toFixed(2)}
                  </option>
                ))}
              </select>

              {/* Service Duration & Buffer Breakdown */}
              {currentService && (
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-muted-foreground bg-muted/30 px-2.5 py-1.5 rounded-md border border-border/50">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3 text-primary" />
                    <span className="font-medium text-foreground">Session:</span> {currentService.duration}m
                  </span>
                  <span>•</span>
                  <span>
                    <span className="font-medium text-foreground">Prep Buffer:</span> {Number(currentService.buffer_before_minute || 0)}m
                  </span>
                  <span>•</span>
                  <span>
                    <span className="font-medium text-foreground">Post Buffer:</span> {Number(currentService.buffer_after_minute || 0)}m
                  </span>
                  <span>•</span>
                  <span className="text-primary font-semibold">
                    Cycle: {Number(currentService.duration) + Number(currentService.buffer_before_minute || 0) + Number(currentService.buffer_after_minute || 0)}m
                  </span>
                </div>
              )}
            </div>

            {/* Service Mode Selection */}
            {availableModes.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Consultation Mode <span className="text-destructive">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {availableModes.map((mode) => {
                    const isOnline = mode.service_method.toUpperCase() === "ONLINE";
                    const isSelected = selectedModeId === mode.id;

                    return (
                      <button
                        type="button"
                        key={mode.id}
                        onClick={() => setSelectedModeId(mode.id)}
                        className={`flex items-center gap-2 p-2 rounded-lg border text-xs font-medium transition-all text-left ${
                          isSelected
                            ? "border-primary bg-primary/10 text-primary font-semibold shadow-xs"
                            : "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                        }`}
                      >
                        {isOnline ? (
                          <Video className="h-4 w-4 shrink-0 text-sky-500" />
                        ) : (
                          <MapPin className="h-4 w-4 shrink-0 text-amber-500" />
                        )}
                        <span>{isOnline ? "Telehealth (Online)" : "In-Clinic (Face-to-Face)"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Date & Working Schedule */}
          <div className="space-y-2.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Appointment Date <span className="text-destructive">*</span></span>
                </label>
                {selectedDayInfo?.rule && (
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Working Hours: {selectedDayInfo.rule.start_time.slice(0, 5)} - {selectedDayInfo.rule.end_time.slice(0, 5)}</span>
                  </span>
                )}
              </div>
              <Input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={appointmentDate}
                onChange={(e) => {
                  setAppointmentDate(e.target.value);
                  setSelectedSlot("");
                }}
                className="h-8 text-xs"
                required
              />
            </div>

            {/* Practitioner Availability Warning / Guidance */}
            {selectedDayInfo && !selectedDayInfo.rule && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Practitioner unavailable on {selectedDayInfo.dayName.toLowerCase()}s</span>
                </div>
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  {targetPractitionerName} does not have working hours configured on this day.
                  {selectedDayInfo.activeDays.length > 0 && (
                    <span className="block mt-0.5">
                      Available days: {selectedDayInfo.activeDays.map((d) => DAY_LABELS[d] || d).join(", ")}.
                    </span>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Section 4: Available Time Slots Calculated from Duration + Buffer */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span>Available Time Slot <span className="text-destructive">*</span></span>
              </label>
              {currentService && (
                <span className="text-[11px] text-muted-foreground">
                  Calculated in {Number(currentService.duration) + Number(currentService.buffer_before_minute || 0) + Number(currentService.buffer_after_minute || 0)}m intervals
                </span>
              )}
            </div>

            {!appointmentDate ? (
              <p className="text-xs text-muted-foreground italic py-2">
                Choose an appointment date to calculate available time slots.
              </p>
            ) : isLoadingAvailability ? (
              <div className="flex items-center justify-center p-6 text-xs text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Checking practitioner schedule and buffer collisions...</span>
              </div>
            ) : computedSlots.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                No slots available on this date. Please choose another day from the practitioner&apos;s working schedule.
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 max-h-40 overflow-y-auto p-1.5 border border-border rounded-lg bg-background">
                {computedSlots.map((slot) => {
                  const isSelected = selectedSlot === slot.time;

                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={slot.isBooked}
                      onClick={() => setSelectedSlot(slot.time)}
                      className={`rounded-md border py-1.5 px-1 text-xs font-semibold transition flex flex-col items-center justify-center gap-0.5 ${
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : slot.isBooked
                          ? "bg-muted/40 text-muted-foreground/60 line-through cursor-not-allowed border-transparent text-[11px]"
                          : "bg-background hover:bg-muted/60 hover:text-foreground border-input text-foreground"
                      }`}
                    >
                      <span>{slot.time}</span>
                      {slot.isBooked && (
                        <span className="text-[9px] uppercase tracking-tight no-underline font-normal text-muted-foreground/70">
                          {slot.bookedReason || "Busy"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Selected Slot Summary Details */}
            {selectedSlotDetails && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-2.5 text-xs text-foreground space-y-1 mt-2">
                <div className="flex items-center justify-between font-semibold text-primary">
                  <span>Selected Session: {selectedSlotDetails.time} - {selectedSlotDetails.endTime} ({currentService?.duration} mins)</span>
                  <span className="text-[10px] font-normal uppercase tracking-wider bg-primary/10 px-1.5 py-0.2 rounded-xs">
                    Slot Confirmed
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Hourglass className="h-3 w-3" />
                    Occupied buffer window: {selectedSlotDetails.occupiedStart} - {selectedSlotDetails.occupiedEnd}
                  </span>
                  <span>•</span>
                  <span>Practitioner: {targetPractitionerName}</span>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                isSubmitting ||
                loadingServices ||
                !selectedServiceId ||
                !selectedModeId ||
                !appointmentDate ||
                !selectedSlot
              }
              className="gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Scheduling...</span>
                </>
              ) : (
                <>
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Confirm Booking</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
