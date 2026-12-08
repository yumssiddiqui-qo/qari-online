"use client";

import { useEffect, useRef, useState } from "react";
import { Video, Mic, Wifi, ShieldCheck } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function DeviceTestScreen({
  learnerName,
  subject,
  onJoin,
}: {
  learnerName: string;
  subject: string;
  onJoin: (opts: { audioEnabled: boolean; videoEnabled: boolean; lowBandwidth: boolean }) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [permissionWarning, setPermissionWarning] = useState("");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId = 0;
    let audioCtx: AudioContext | null = null;

    navigator.mediaDevices
      ?.getUserMedia({ audio: true, video: videoEnabled })
      .then((s) => {
        stream = s;
        if (videoRef.current && videoEnabled) {
          videoRef.current.srcObject = s;
        }
        try {
          audioCtx = new AudioContext();
          const src = audioCtx.createMediaStreamSource(s);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / (data.length || 1);
            setMicLevel(Math.min(100, Math.round(avg * 1.5)));
            rafId = requestAnimationFrame(tick);
          };
          tick();
        } catch {
          // ignore AudioContext restriction
        }
      })
      .catch(() => {
        setPermissionWarning(
          "Camera or microphone permission was not granted. You can still join in listen/Mushaf mode or enable permissions in your browser."
        );
      });

    return () => {
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
      audioCtx?.close().catch(() => null);
    };
  }, [videoEnabled]);

  return (
    <div className="mx-auto max-w-3xl py-6 space-y-6">
      <div className="space-y-1">
        <Badge variant="green">Pre-Class Device Check</Badge>
        <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
          Ready to Join: {subject} ({learnerName})
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Test your microphone &amp; camera before entering. Classes are never recorded by default.
        </p>
      </div>

      {permissionWarning && <NoticeBox variant="warning">{permissionWarning}</NoticeBox>}

      <Card className="p-6 grid gap-6 md:grid-cols-2 items-center">
        <div className="aspect-video overflow-hidden rounded-2xl bg-[var(--primary-dark)] flex items-center justify-center">
          {videoEnabled ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-xs text-white/75">Camera off (Audio-only mode)</span>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold mb-1.5 flex items-center gap-1.5">
              <Mic className="h-3.5 w-3.5 text-[var(--primary)]" />
              Microphone Input Level
            </p>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-alt)]">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all duration-75"
                style={{ width: `${micLevel}%` }}
              />
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <label className="flex items-center justify-between cursor-pointer">
              <span>Microphone enabled</span>
              <input
                type="checkbox"
                checked={audioEnabled}
                onChange={(e) => setAudioEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Camera enabled</span>
              <input
                type="checkbox"
                checked={videoEnabled}
                onChange={(e) => setVideoEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-1.5">
                <Wifi className="h-3.5 w-3.5 text-[var(--gold-dark)]" />
                Low-bandwidth mode (Audio + low-res)
              </span>
              <input
                type="checkbox"
                checked={lowBandwidth}
                onChange={(e) => setLowBandwidth(e.target.checked)}
              />
            </label>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[var(--primary-soft)]/50 p-3 text-xs text-[var(--primary-dark)]">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Room is private to the booked student and teacher.</span>
          </div>

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => onJoin({ audioEnabled, videoEnabled, lowBandwidth })}
          >
            <Video className="h-4 w-4" />
            Enter Live Classroom
          </Button>
        </div>
      </Card>
    </div>
  );
}
