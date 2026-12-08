"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  ConnectionState,
  type RemoteParticipant,
} from "livekit-client";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  PhoneOff,
  Wifi,
  Users,
  BookmarkCheck,
} from "lucide-react";
import { DeviceTestScreen } from "@/components/classroom/device-test-screen";
import { QuranViewer } from "@/components/classroom/quran-viewer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
import { NoticeBox } from "@/components/ui/card";

interface RoomSyncMessage {
  type: "SYNC_POSITION" | "HIGHLIGHT";
  surah?: number;
  ayah?: number;
  page?: number;
  wordIdx?: number | null;
}

export function LiveClassroomClient({
  bookingId,
  studentId,
  childId,
  learnerName,
  teacherName,
  subject,
  isTeacher,
  initialCheckpoint,
}: {
  bookingId: string;
  studentId: string;
  childId: string | null;
  learnerName: string;
  teacherName: string;
  subject: string;
  isTeacher: boolean;
  initialCheckpoint: { surah: number; ayah: number; page: number; topic: string };
}) {
  const router = useRouter();
  const [joined, setJoined] = useState(false);
  const [connState, setConnState] = useState<string>("Disconnected");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenOn, setScreenOn] = useState(false);
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [groupLayout, setGroupLayout] = useState(false);
  const [mobileTab, setMobileTab] = useState<"quran" | "notes">("quran");
  const [pipPos, setPipPos] = useState({ x: 12, y: 72 });
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  // Synced Quran state
  const [surah, setSurah] = useState(initialCheckpoint.surah);
  const [ayah, setAyah] = useState(initialCheckpoint.ayah);
  const [page, setPage] = useState(initialCheckpoint.page);
  const [highlightedWord, setHighlightedWord] = useState<{
    ayah: number;
    wordIdx: number | null;
  } | null>(null);

  // Checkpoint notes form (for teacher)
  const [topic, setTopic] = useState(initialCheckpoint.topic || "Tajweed & Fluency");
  const [lessonNotes, setLessonNotes] = useState("");
  const [savedNotice, setSavedNotice] = useState("");
  const [livekitNotice, setLivekitNotice] = useState("");

  const roomRef = useRef<Room | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const [remoteParticipants, setRemoteParticipants] = useState<RemoteParticipant[]>([]);

  async function enterRoom(opts: {
    audioEnabled: boolean;
    videoEnabled: boolean;
    lowBandwidth: boolean;
  }) {
    setMicOn(opts.audioEnabled);
    setCamOn(opts.videoEnabled);
    setLowBandwidth(opts.lowBandwidth);
    setJoined(true);

    try {
      const res = await fetch("/api/livekit/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const data = (await res.json()) as {
        token?: string;
        livekitUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.token) {
        setLivekitNotice(data.error || "LiveKit token unavailable.");
        return;
      }

      if (!data.livekitUrl || data.livekitUrl.includes("yourdomain.com")) {
        setLivekitNotice(
          "LiveKit server URL not configured yet—running classroom in Synced Mushaf & Checkpoint preview mode."
        );
        return;
      }

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
          resolution: opts.lowBandwidth ? VideoPresets.h360.resolution : VideoPresets.h720.resolution,
        },
      });
      roomRef.current = room;

      room.on(RoomEvent.ConnectionStateChanged, (st: ConnectionState) => {
        setConnState(st);
      });

      room.on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
        if (track.kind === Track.Kind.Video && remoteVideoRef.current) {
          track.attach(remoteVideoRef.current);
        } else if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          document.body.appendChild(el);
        }
        setRemoteParticipants(Array.from(room.remoteParticipants.values()));
        void participant;
      });

      room.on(RoomEvent.ParticipantDisconnected, () => {
        setRemoteParticipants(Array.from(room.remoteParticipants.values()));
      });

      room.on(RoomEvent.DataReceived, (payload: Uint8Array) => {
        try {
          const msg = JSON.parse(new TextDecoder().decode(payload)) as RoomSyncMessage;
          if (msg.type === "SYNC_POSITION" && msg.surah && msg.ayah) {
            setSurah(msg.surah);
            setAyah(msg.ayah);
            if (msg.page) setPage(msg.page);
          } else if (msg.type === "HIGHLIGHT" && msg.ayah) {
            setHighlightedWord({ ayah: msg.ayah, wordIdx: msg.wordIdx ?? null });
          }
        } catch {
          // ignore malformed data packets
        }
      });

      await room.connect(data.livekitUrl, data.token);
      setConnState("Connected");

      await room.localParticipant.setMicrophoneEnabled(opts.audioEnabled);
      await room.localParticipant.setCameraEnabled(opts.videoEnabled);

      const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
      if (camPub?.videoTrack && localVideoRef.current) {
        camPub.videoTrack.attach(localVideoRef.current);
      }
    } catch {
      setLivekitNotice("Could not connect to LiveKit media server; Quran sync & checkpoints remain active.");
    }
  }

  useEffect(() => {
    return () => {
      roomRef.current?.disconnect();
    };
  }, []);

  function publishData(msg: RoomSyncMessage) {
    const room = roomRef.current;
    if (!room || room.state !== ConnectionState.Connected) return;
    const encoded = new TextEncoder().encode(JSON.stringify(msg));
    room.localParticipant.publishData(encoded, { reliable: true }).catch(() => null);
  }

  function handleSyncPosition(nextSurah: number, nextAyah: number, nextPage: number) {
    setSurah(nextSurah);
    setAyah(nextAyah);
    setPage(nextPage);
    if (isTeacher) {
      publishData({ type: "SYNC_POSITION", surah: nextSurah, ayah: nextAyah, page: nextPage });
    }
  }

  function handleHighlightTarget(targetAyah: number, wordIdx: number | null) {
    setHighlightedWord({ ayah: targetAyah, wordIdx });
    if (isTeacher) {
      publishData({ type: "HIGHLIGHT", ayah: targetAyah, wordIdx });
    }
  }

  async function toggleMic() {
    const next = !micOn;
    setMicOn(next);
    await roomRef.current?.localParticipant.setMicrophoneEnabled(next);
  }

  async function toggleCam() {
    const next = !camOn;
    setCamOn(next);
    await roomRef.current?.localParticipant.setCameraEnabled(next);
  }

  async function toggleScreenShare() {
    const next = !screenOn;
    setScreenOn(next);
    await roomRef.current?.localParticipant.setScreenShareEnabled(next);
  }

  async function toggleLowBandwidth() {
    const next = !lowBandwidth;
    setLowBandwidth(next);
    if (next && camOn) {
      setLivekitNotice("Low-bandwidth mode active: prioritizing crystal-clear Quran audio.");
    } else {
      setLivekitNotice("");
    }
  }

  async function saveEndCheckpoint(endAfterSave = false) {
    const res = await fetch("/api/teacher/checkpoint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId,
        studentId,
        childId,
        surahNumber: surah,
        ayahNumber: ayah,
        pageNumber: page,
        tajweedTopic: topic,
        lessonNotes,
        completeBooking: endAfterSave,
      }),
    });
    if (res.ok) {
      setSavedNotice(`Checkpoint saved: Surah ${surah}:${ayah}`);
      if (endAfterSave) {
        roomRef.current?.disconnect();
        router.push("/app/teacher");
      }
    }
  }

  function endClass() {
    roomRef.current?.disconnect();
    router.push(isTeacher ? "/app/teacher" : "/app/student/calendar");
  }

  if (!joined) {
    return (
      <DeviceTestScreen
        learnerName={learnerName}
        subject={subject}
        onJoin={enterRoom}
      />
    );
  }

  return (
    <div className="flex h-[calc(100vh-88px)] flex-col overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-qari">
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--primary-dark)] px-4 py-2 text-xs text-white">
        <div className="flex items-center gap-2">
          <Badge variant="gold">{subject}</Badge>
          <span className="font-semibold">
            {learnerName} &amp; {teacherName}
          </span>
          <span className="text-white/70">• Checkpoint S{surah}:{ayah}</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={connState === "Connected" ? "green" : "orange"}>{connState}</Badge>
          <button
            type="button"
            onClick={() => setGroupLayout((v) => !v)}
            className="hidden lg:inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 hover:bg-white/20"
          >
            <Users className="h-3.5 w-3.5" />
            {groupLayout ? "1:1 Layout" : "Group Grid"}
          </button>
        </div>
      </div>

      {livekitNotice && (
        <div className="bg-[var(--gold-soft)] px-4 py-1.5 text-xs font-medium text-[var(--gold-dark)]">
          {livekitNotice}
        </div>
      )}

      {/* Mobile Tabs */}
      <div className="flex border-b border-[var(--border)] lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("quran")}
          className={`flex-1 py-2 text-xs font-bold ${
            mobileTab === "quran" ? "bg-[var(--primary-soft)] text-[var(--primary-dark)]" : ""
          }`}
        >
          Quran Viewer
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("notes")}
          className={`flex-1 py-2 text-xs font-bold ${
            mobileTab === "notes" ? "bg-[var(--primary-soft)] text-[var(--primary-dark)]" : ""
          }`}
        >
          Notes &amp; Checkpoint
        </button>
      </div>

      {/* Main Split Workspace: Desktop 70% Quran / 30% Video */}
      <div className="relative flex flex-1 overflow-hidden flex-col lg:flex-row">
        {/* Left 70%: Quran Viewer */}
        <div
          className={`h-full lg:w-[70%] lg:border-r border-[var(--border)] overflow-hidden ${
            mobileTab === "quran" ? "block flex-1" : "hidden lg:block"
          }`}
        >
          <QuranViewer
            surahNumber={surah}
            ayahNumber={ayah}
            highlightedWord={highlightedWord}
            isTeacher={isTeacher}
            onSyncPosition={handleSyncPosition}
            onHighlightTarget={handleHighlightTarget}
          />
        </div>

        {/* Right 30% Column (Desktop): 1:1 Student 60% + Teacher 40% OR Group Grid */}
        <div
          className={`lg:w-[30%] flex flex-col bg-[var(--surface-alt)] overflow-y-auto ${
            mobileTab === "notes" ? "flex-1 p-4" : "hidden lg:flex"
          }`}
        >
          {groupLayout ? (
            <div className="p-3 space-y-3 overflow-y-auto">
              <div className="rounded-xl bg-[var(--primary-dark)] p-3 text-white">
                <p className="text-xs font-bold text-[var(--gold)]">Pinned Teacher: {teacherName}</p>
                <video
                  ref={isTeacher ? localVideoRef : remoteVideoRef}
                  autoPlay
                  playsInline
                  muted={isTeacher}
                  className="mt-2 aspect-video w-full rounded-lg bg-black/40 object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-2">
                  <p className="text-[11px] font-semibold truncate">{learnerName}</p>
                  <video
                    ref={!isTeacher ? localVideoRef : remoteVideoRef}
                    autoPlay
                    playsInline
                    muted={!isTeacher}
                    className="mt-1 aspect-video w-full rounded-lg bg-black/20 object-cover"
                  />
                </div>
                {remoteParticipants.map((p) => (
                  <div
                    key={p.identity}
                    className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-2 text-[11px] font-semibold"
                  >
                    {p.name || p.identity}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="hidden lg:flex h-full flex-col">
              {/* Student Video: 60% height */}
              <div className="relative h-[60%] border-b border-[var(--border)] bg-[#14251F] p-2">
                <span className="absolute left-3 top-3 z-10 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Student: {learnerName}
                </span>
                <video
                  ref={!isTeacher ? localVideoRef : remoteVideoRef}
                  autoPlay
                  playsInline
                  muted={!isTeacher}
                  className="h-full w-full rounded-xl object-cover"
                />
              </div>

              {/* Teacher Video: 40% height */}
              <div className="relative h-[40%] bg-[#103D32] p-2">
                <span className="absolute left-3 top-3 z-10 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Teacher: {teacherName}
                </span>
                <video
                  ref={isTeacher ? localVideoRef : remoteVideoRef}
                  autoPlay
                  playsInline
                  muted={isTeacher}
                  className="h-full w-full rounded-xl object-cover"
                />
              </div>
            </div>
          )}

          {/* Notes & Checkpoint panel (mobile tab or teacher compact drawer) */}
          {(mobileTab === "notes" || isTeacher) && (
            <div className="border-t border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              {savedNotice && <NoticeBox variant="success">{savedNotice}</NoticeBox>}
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--primary-dark)]">
                Lesson Checkpoint (Surah {surah}:{ayah})
              </p>
              {isTeacher ? (
                <div className="space-y-2">
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Tajweed topic"
                    className="h-9 text-xs"
                  />
                  <Textarea
                    value={lessonNotes}
                    onChange={(e) => setLessonNotes(e.target.value)}
                    placeholder="Notes for next session..."
                    className="min-h-[60px] text-xs"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      onClick={() => saveEndCheckpoint(false)}
                    >
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      Save Checkpoint
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="gold"
                      onClick={() => saveEndCheckpoint(true)}
                    >
                      Save &amp; End Class
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--muted)]">
                  Your teacher updates your live Surah/Ayah checkpoint here at the end of class.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Mobile Draggable Picture-in-Picture Video Strip */}
        <div
          style={{ left: pipPos.x, top: pipPos.y }}
          onPointerDown={(e) => {
            dragStartRef.current = { x: e.clientX - pipPos.x, y: e.clientY - pipPos.y };
          }}
          onPointerMove={(e) => {
            if (!dragStartRef.current) return;
            setPipPos({
              x: Math.max(8, e.clientX - dragStartRef.current.x),
              y: Math.max(48, e.clientY - dragStartRef.current.y),
            });
          }}
          onPointerUp={() => {
            dragStartRef.current = null;
          }}
          className="fixed z-30 flex gap-1.5 rounded-2xl border border-white/20 bg-black/75 p-1.5 shadow-lg lg:hidden cursor-move touch-none"
        >
          <div className="h-16 w-24 rounded-xl bg-[#103D32] flex items-center justify-center text-[10px] text-white font-semibold">
            {teacherName.split(" ")[0]}
          </div>
          <div className="h-16 w-24 rounded-xl bg-[#176B50] flex items-center justify-center text-[10px] text-white font-semibold">
            {learnerName.split(" ")[0]}
          </div>
        </div>
      </div>

      {/* Bottom Controls Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <Button
          type="button"
          size="sm"
          variant={micOn ? "outline" : "danger"}
          onClick={toggleMic}
          aria-label="Toggle microphone"
        >
          {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          {micOn ? "Mute" : "Unmute"}
        </Button>

        <Button
          type="button"
          size="sm"
          variant={camOn ? "outline" : "danger"}
          onClick={toggleCam}
          aria-label="Toggle camera"
        >
          {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          {camOn ? "Camera On" : "Camera Off"}
        </Button>

        <Button
          type="button"
          size="sm"
          variant={screenOn ? "secondary" : "outline"}
          onClick={toggleScreenShare}
        >
          <MonitorUp className="h-4 w-4" />
          Share Screen
        </Button>

        <Button
          type="button"
          size="sm"
          variant={lowBandwidth ? "gold" : "outline"}
          onClick={toggleLowBandwidth}
        >
          <Wifi className="h-4 w-4" />
          Low Bandwidth
        </Button>

        <Button type="button" size="sm" variant="danger" onClick={endClass}>
          <PhoneOff className="h-4 w-4" />
          End
        </Button>
      </div>
    </div>
  );
}
