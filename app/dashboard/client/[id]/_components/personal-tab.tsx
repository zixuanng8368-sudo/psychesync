"use client";

import {
  User,
  Phone,
  Mail,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  IdCard,
  Heart,
  Globe,
  Edit3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientProfileRecord } from "@/type/clients";
import { formatDate } from "@/util/formatter";
import EditClientProfileDialog from "./edit-client-profile-dialog";

interface PersonalTabProps {
  clientId: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  email: string | null;
  phoneNumber: string | null;
  createdAt: string;
  profile?: ClientProfileRecord | null;
  assignedPractitionerName?: string | null;
}

export default function PersonalTab({
  clientId,
  firstName,
  middleName,
  lastName,
  email,
  phoneNumber,
  createdAt,
  profile,
  assignedPractitionerName,
}: Readonly<PersonalTabProps>) {
  const hasEmergency =
    Boolean(profile?.emergency_contact_name?.trim()) &&
    Boolean(profile?.emergency_contact_phone?.trim());

  return (
    <div className="space-y-6">
      {/* Top Banner with Edit Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Demographics & Record Details
          </h3>
          <p className="text-xs text-muted-foreground">
            Strictly confidential client attributes governed by healthcare privacy protocols.
          </p>
        </div>

        <EditClientProfileDialog
          clientId={clientId}
          profile={profile}
          trigger={
            <Button size="sm" className="gap-1.5 text-xs shrink-0">
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Details</span>
            </Button>
          }
        />
      </div>

      {/* 4-Card Carepatron-Style Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Name & Contact Details */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <span>Name & Contact Details</span>
            </h4>
            <EditClientProfileDialog
              clientId={clientId}
              profile={profile}
              trigger={
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit</span>
                </button>
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                First Name
              </span>
              <span className="font-semibold text-foreground text-sm">
                {firstName || "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Middle Name
              </span>
              <span className="font-medium text-foreground text-sm">
                {middleName || "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Last Name
              </span>
              <span className="font-semibold text-foreground text-sm">
                {lastName || "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Phone Number
              </span>
              <span className="font-medium text-foreground text-sm font-mono">
                {phoneNumber || "-"}
              </span>
            </div>

            <div className="sm:col-span-2">
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Email Address
              </span>
              <span className="font-medium text-foreground text-sm">
                {email || "-"}
              </span>
            </div>

            <div className="sm:col-span-2 pt-1 border-t border-border/50">
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Registration Date
              </span>
              <span className="text-muted-foreground flex items-center gap-1.5 mt-0.5">
                <Calendar className="h-3.5 w-3.5" />
                {formatDate(createdAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: About Client / Demographics */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Heart className="h-4 w-4 text-rose-500" />
              <span>About Client</span>
            </h4>
            <EditClientProfileDialog
              clientId={clientId}
              profile={profile}
              trigger={
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit</span>
                </button>
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Date of Birth
              </span>
              <span className="font-semibold text-foreground text-sm">
                {profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Gender
              </span>
              <span className="font-semibold text-foreground text-sm">
                {profile?.gender || "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Marital Status
              </span>
              <span className="font-medium text-foreground text-sm">
                {profile?.marital_status || "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Race / Ethnicity
              </span>
              <span className="font-medium text-foreground text-sm">
                {profile?.race || "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Religion
              </span>
              <span className="font-medium text-foreground text-sm">
                {profile?.religion || "-"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Provider & Identification */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <IdCard className="h-4 w-4 text-blue-500" />
              <span>Clinical Record & Identification</span>
            </h4>
            <EditClientProfileDialog
              clientId={clientId}
              profile={profile}
              trigger={
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                >
                  <Edit3 className="h-3 w-3" />
                  <span>Edit</span>
                </button>
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Identification / NRIC Number
              </span>
              <span className="font-semibold text-foreground text-sm font-mono">
                {profile?.identification_number || "-"}
              </span>
            </div>

            <div>
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Client Status
              </span>
              <span className="inline-flex items-center gap-1 rounded-sm bg-primary/10 text-primary px-2 py-0.5 text-xs font-semibold mt-1">
                Client
              </span>
            </div>

            <div className="sm:col-span-2">
              <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                Primary Practitioner
              </span>
              <span className="font-medium text-foreground text-sm">
                {assignedPractitionerName || "Attending Practitioner"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Emergency Next-of-Kin */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
              {hasEmergency ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              )}
              <span>Emergency Next-of-Kin</span>
            </h4>

            <span
              className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-semibold border ${
                hasEmergency
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
              }`}
            >
              {hasEmergency ? "Verified" : "Missing"}
            </span>
          </div>

          {hasEmergency ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                  Contact Name
                </span>
                <span className="font-semibold text-foreground text-sm">
                  {profile?.emergency_contact_name}
                </span>
              </div>

              <div>
                <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                  Relationship
                </span>
                <span className="font-medium text-foreground text-sm">
                  {profile?.emergency_contact_relationship || "Next-of-Kin"}
                </span>
              </div>

              <div className="sm:col-span-2">
                <span className="text-[11px] uppercase font-medium text-muted-foreground block">
                  Emergency Phone
                </span>
                <span className="font-semibold text-foreground text-sm font-mono">
                  {profile?.emergency_contact_phone}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-md p-3 leading-relaxed">
                No emergency next-of-kin registered on this client record. Please record next-of-kin details for clinical crisis triage.
              </p>
              <EditClientProfileDialog
                clientId={clientId}
                profile={profile}
                trigger={
                  <Button size="sm" variant="outline" className="w-full text-xs">
                    Add Emergency Next-of-Kin
                  </Button>
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
