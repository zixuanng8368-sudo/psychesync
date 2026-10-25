import Link from "next/link";
import { getOptionalUser } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";

export default async function HomePage() {
  const session = await getOptionalUser();
  const user = session?.user;
  const role = session?.role;

  // Determine dashboard routing and display label based on authenticated role
  let dashboardUrl = "/portal";
  let roleLabel = "Portal";

  if (role === "ADMIN") {
    dashboardUrl = "/admin/dashboard";
    roleLabel = "Admin";
  } else if (role === "PRACTITIONER") {
    dashboardUrl = "/dashboard";
    roleLabel = "Dashboard";
  } else if (role === "CLIENT") {
    dashboardUrl = "/portal";
    roleLabel = "Portal";
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* 1. Global Navigation Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight">PsycheSync</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground -mt-1 font-semibold">
                Clinical Care
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#features" className="transition-colors hover:text-foreground">
              Platform Features
            </a>
            <a href="#clinical" className="transition-colors hover:text-foreground">
              Clinical Workflows
            </a>
            <a href="#resources" className="transition-colors hover:text-foreground">
              Psychoeducation
            </a>
            <a href="#security" className="transition-colors hover:text-foreground">
              Privacy &amp; Security
            </a>
          </nav>

          {/* User Auth CTA Header Section */}
          <div className="flex items-center gap-3">
            {user ? (
              <Button asChild size="sm">
                <Link href={dashboardUrl} className="flex items-center gap-1.5">
                  <span>Go to {roleLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/auth/login">Sign In</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/auth/sign-up">Get Started</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero Section */}
        <section className="relative overflow-hidden py-16 sm:py-24 lg:py-32 border-b border-border/40">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background" />
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-sm mb-6">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Empathetic Mental Healthcare &amp; Clinical Management
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-foreground">
              Connected, Confidential, and{" "}
              <span className="text-primary underline decoration-primary/30 underline-offset-8">
                Compassionate Care
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              PsycheSync bridges clinical counsellors, clients, and practice administrators with structured case management,
              integrated SOAP session records, isolated confidential messaging, and evidence-based psychoeducational resources.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {user ? (
                <Button asChild size="lg" className="h-11 px-6 shadow-sm">
                  <Link href={dashboardUrl} className="flex items-center gap-2 text-base">
                    <span>Go to {roleLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild size="lg" className="h-11 px-6 shadow-sm">
                    <Link href="/auth/sign-up" className="flex items-center gap-2 text-base">
                      <span>Begin Your Care Journey</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="h-11 px-6">
                    <Link href="/auth/login">Sign In to Account</Link>
                  </Button>
                </>
              )}
            </div>

            {/* Platform Credibility Badges */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-y-3 gap-x-6 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-primary" />
                <span>End-to-End Clinical Isolation</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Multi-Factor Authentication (2FA)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Structured SOAP Documentation</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Core Roles Overview Section */}
        <section id="features" className="py-16 sm:py-20 bg-muted/20 border-b border-border/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
                Built for Every Step in the Mental Healthcare Journey
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Dedicated interfaces crafted specifically for patient healing, practitioner focus, and clinic efficiency.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* For Clients */}
              <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 mb-4">
                    <HeartHandshake className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">Clients &amp; Patients</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                    Access compassionate mental health care without barriers or administrative friction.
                  </p>

                  <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Online booking with real-time schedule conflict validation.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Direct 1-on-1 private messaging with your practitioner.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Curated self-help guides, worksheets, and psychoeducational articles.</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-border">
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={user && role === "CLIENT" ? "/portal" : "/auth/sign-up"}>
                      {user && role === "CLIENT" ? "Go to Client Portal" : "Join as a Client"}
                    </Link>
                  </Button>
                </div>
              </div>

              {/* For Practitioners */}
              <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-4">
                    <Stethoscope className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">Practitioners &amp; Therapists</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                    Streamlined clinical tooling designed for maximum focus on patient therapeutic outcomes.
                  </p>

                  <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Episode-of-care case tracking with DSM-5 &amp; ICD-11 coding.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Standardized SOAP clinical session notes with sign &amp; lock audit trail.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>24-hour visual schedule with dynamic buffer time protection.</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-border">
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={user && role === "PRACTITIONER" ? "/dashboard" : "/auth/login"}>
                      {user && role === "PRACTITIONER" ? "Open Practitioner Hub" : "Practitioner Sign In"}
                    </Link>
                  </Button>
                </div>
              </div>

              {/* For Clinic Administrators */}
              <div className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm hover:shadow-md transition-shadow">
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-400 mb-4">
                    <Users className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">Clinic Administrators</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                    Total administrative oversight over clinical operations, service pricing, and practitioner rosters.
                  </p>

                  <ul className="mt-5 space-y-2.5 text-xs text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Counselling service catalog with pricing and duration configurations.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Practitioner assignment and credential management.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>Invoice tracking, session fee ledgers, and operational reports.</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-border">
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={user && role === "ADMIN" ? "/admin/dashboard" : "/auth/login"}>
                      {user && role === "ADMIN" ? "Admin Console" : "Administrator Sign In"}
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Clinical Workflow Highlights */}
        <section id="clinical" className="py-16 sm:py-20 border-b border-border/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
                Engineered for Clinical Excellence
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Every feature is purpose-built to adhere to psychological record-keeping standards and clinical confidentiality.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-3">
                  <FileText className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-base">SOAP Session Notes</h4>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Subjective, Objective, Assessment, and Plan documentation with timestamped sign &amp; lock security.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-3">
                  <Calendar className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-base">Intelligent Scheduling</h4>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Prevents double-booking with real-time slot conflict checks and configurable post-session buffer periods.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-3">
                  <Lock className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-base">Clinical Confidentiality</h4>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Row-level security enforces physical boundaries. Client records and notes are strictly restricted to assigned therapists.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-3">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h4 className="font-semibold text-base">Rich Psychoeducation</h4>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  Practitioner-authored mental health articles with TipTap rich text formatting, categories, and guided discussions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Psychoeducational Resources Teaser */}
        <section id="resources" className="py-16 sm:py-20 bg-muted/20 border-b border-border/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div>
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                  Knowledge &amp; Well-being
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
                  Evidence-Based Psychoeducational Library
                </h2>
                <p className="mt-2 text-sm text-muted-foreground max-w-xl">
                  Explore therapeutic insights authored by certified clinicians to support mental well-being between sessions.
                </p>
              </div>

              {user ? (
                <Button asChild variant="outline" size="sm">
                  <Link href="/portal/resources" className="flex items-center gap-1.5">
                    <span>View All Articles</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="outline" size="sm">
                  <Link href="/auth/sign-up" className="flex items-center gap-1.5">
                    <span>Sign Up to Read</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <span className="inline-flex rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400 mb-3">
                  Anxiety &amp; Stress
                </span>
                <h3 className="font-semibold text-base text-foreground">
                  Understanding Nervous System Regulation &amp; Grounding
                </h3>
                <p className="mt-2 text-xs text-muted-foreground line-clamp-3">
                  Practical cognitive reframing strategies and physical 5-4-3-2-1 sensory exercises to de-escalate acute somatic stress.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <span className="inline-flex rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mb-3">
                  Mindfulness
                </span>
                <h3 className="font-semibold text-base text-foreground">
                  Building Healthy Sleep Hygiene &amp; Nighttime Routines
                </h3>
                <p className="mt-2 text-xs text-muted-foreground line-clamp-3">
                  Evidence-backed circadian behavioral adjustments to improve emotional resilience and cognitive restoration.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <span className="inline-flex rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400 mb-3">
                  Relationships
                </span>
                <h3 className="font-semibold text-base text-foreground">
                  Navigating Interpersonal Boundaries &amp; Self-Advocacy
                </h3>
                <p className="mt-2 text-xs text-muted-foreground line-clamp-3">
                  Therapeutic frameworks for clear communication, assertive boundary setting, and maintaining mutual emotional safety.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="security" className="bg-background py-10 border-t border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight">PsycheSync</span>
                <p className="text-xs text-muted-foreground">
                  Psychology &amp; Counselling Management System with Integrated Case Tracking
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-muted-foreground">
              <Link href="/auth/login" className="hover:text-foreground transition-colors">
                Practitioner &amp; Client Login
              </Link>
              <Link href="/auth/sign-up" className="hover:text-foreground transition-colors">
                Create Account
              </Link>
              <a href="#features" className="hover:text-foreground transition-colors">
                Features
              </a>
              <a href="#clinical" className="hover:text-foreground transition-colors">
                Clinical Workflows
              </a>
              <a href="#resources" className="hover:text-foreground transition-colors">
                Psychoeducation
              </a>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-border/40 text-center text-xs text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} PsycheSync. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
