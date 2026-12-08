"use client";

import dynamic from "next/dynamic";

const HelpBotWidget = dynamic(
  () => import("@/components/help-bot/help-bot-widget").then((m) => m.HelpBotWidget),
  { ssr: false, loading: () => null }
);

export function LazyHelpBot() {
  return <HelpBotWidget />;
}
