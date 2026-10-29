import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getClientDashboardData } from "@/data-access/dashboard";
import { UpcomingSessionCard } from "./_components/upcoming-session-card";
import { ClientActionTray } from "./_components/client-action-tray";
import { TherapistChatCard } from "./_components/therapist-chat-card";
import { CuratedResources } from "./_components/curated-resources";
import {
  UpcomingSessionSkeleton,
  ClientActionTraySkeleton,
  CuratedResourcesSkeleton,
} from "./_components/portal-skeletons";
import {
  BookOpen,
  Calendar,
  ClipboardList,
  Settings2,
  User,
  Receipt,
  ArrowRight,
  HeartHandshake,
} from "lucide-react";

const quickLinks = [
  {
    title: "My Appointments",
    description: "Inspect upcoming and completed counselling sessions, or schedule a new consultation.",
    href: "/portal/appointments",
    icon: Calendar,
  },
  {
    title: "Clinical Assessments",
    description: "Complete questionnaires and psychometric measures assigned by your clinician.",
    href: "/portal/assessments",
    icon: ClipboardList,
  },
  {
    title: "Invoices & Receipts",
    description: "Review itemized consultation bills, download receipts, and pay online.",
    href: "/portal/invoices",
    icon: Receipt,
  },
  {
    title: "Psychoeducational Library",
    description: "Explore clinician-authored mental health guides, worksheets, and resources.",
    href: "/portal/resources",
    icon: BookOpen,
  },
  {
    title: "Personal Profile",
    description: "Manage your contact details, demographic info, and emergency contacts.",
    href: "/portal/profile",
    icon: User,
  },
  {
    title: "Account Security",
    description: "Update your password and configure two-factor authentication (2FA).",
    href: "/portal/settings",
    icon: Settings2,
  },
];

export default async function PortalPage() {
  const { user } = await requireRole(["CLIENT"]);

  return (
    <main className="w-full flex flex-col p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Client Portal</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/10 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
              <HeartHandshake className="h-3 w-3" />
              Patient Care
            </span>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Welcome to PsycheSync. Manage your appointments, assessments, and therapeutic resources below.
          </p>
        </div>
      </div>

      {/* Streamed Patient Care Experience */}
      <Suspense fallback={<ClientPortalFallback />}>
        <ClientPortalContent />
      </Suspense>

      {/* Patient Self-Service Quick Navigation */}
      <div className="pt-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
          Self-Service Services & Records
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.title}
                href={link.href}
                className="group flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm transition-all hover:border-primary/50 hover:shadow-md"
              >
                <div>
                  <div className="mb-3 inline-flex rounded-lg bg-primary/10 p-3 text-primary group-hover:bg-primary/20 transition-colors">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-semibold">{link.title}</h3>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    {link.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-primary">
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}

async function ClientPortalContent() {
  const { data, error } = await getClientDashboardData();

  if (error || !data) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
        Unable to load your portal data. Please refresh or contact your clinic if the problem persists.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Hero Upcoming Session Card (1-Click Telehealth Join or Booking CTA) */}
      <UpcomingSessionCard session={data.upcomingSession} />

      {/* 2. Action Items Tray (Pending Questionnaires & Unpaid Invoices) */}
      <ClientActionTray
        pendingAssessments={data.pendingAssessments}
        unpaidInvoices={data.unpaidInvoices}
      />

      {/* 3. Direct Message Clinician Quick-Launcher */}
      <TherapistChatCard conversation={data.primaryConversation} />

      {/* 4. Curated Psychoeducational Resources */}
      <CuratedResources resources={data.recentResources} />
    </div>
  );
}

function ClientPortalFallback() {
  return (
    <div className="space-y-6">
      <UpcomingSessionSkeleton />
      <ClientActionTraySkeleton />
      <CuratedResourcesSkeleton />
    </div>
  );
}
