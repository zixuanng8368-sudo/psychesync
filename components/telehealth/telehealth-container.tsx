"use client";

import { useState } from "react";
import { TelehealthLobby } from "./telehealth-lobby";
import { TelehealthRoom } from "./telehealth-room";
import { TelehealthSessionData } from "@/data-access/telehealth";
import { ClinicalNoteItem } from "@/type/clinical-notes";
import { CaseItem } from "@/type/case";

interface TelehealthContainerProps {
  session: TelehealthSessionData;
  returnUrl: string;
  initialNote?: ClinicalNoteItem | null;
  linkedCase?: CaseItem | null;
}

export function TelehealthContainer({
  session,
  returnUrl,
  initialNote,
  linkedCase,
}: Readonly<TelehealthContainerProps>) {
  const [inCall, setInCall] = useState(false);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);

  const handleJoin = (settings: {
    audioEnabled: boolean;
    videoEnabled: boolean;
    audioDeviceId?: string;
    videoDeviceId?: string;
    audioOutputDeviceId?: string;
    stream: MediaStream;
  }) => {
    setActiveStream(settings.stream);
    setAudioEnabled(settings.audioEnabled);
    setVideoEnabled(settings.videoEnabled);
    setInCall(true);

    if (session.partnerProfileId) {
      fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentId: session.appointment.id,
          recipientProfileId: session.partnerProfileId,
          senderName: session.currentUserName,
          isPractitioner: session.isPractitioner,
        }),
      }).catch((err) => {
        console.warn("Could not dispatch join notification:", err);
      });
    }
  };

  if (!inCall || !activeStream) {
    return (
      <TelehealthLobby
        partnerName={session.partnerName}
        partnerImage={session.partnerImage}
        serviceName={session.appointment.service?.service_name ?? "Clinical Consultation"}
        serviceDuration={session.appointment.service?.duration ?? 50}
        appointmentDate={session.appointment.appointment_date}
        startTime={session.appointment.start_time}
        endTime={session.appointment.end_time}
        isPractitioner={session.isPractitioner}
        returnUrl={returnUrl}
        onJoin={handleJoin}
      />
    );
  }

  return (
    <TelehealthRoom
      appointment={session.appointment}
      currentUserId={session.currentUserId}
      currentUserProfileId={session.currentUserProfileId}
      currentUserName={session.currentUserName}
      partnerProfileId={session.partnerProfileId}
      partnerName={session.partnerName}
      partnerImage={session.partnerImage}
      isPractitioner={session.isPractitioner}
      roomId={session.roomId}
      returnUrl={returnUrl}
      initialStream={activeStream}
      initialAudioEnabled={audioEnabled}
      initialVideoEnabled={videoEnabled}
      initialNote={initialNote}
      linkedCase={linkedCase}
    />
  );
}
