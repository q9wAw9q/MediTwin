import type { Metadata } from "next";
import { Chat } from "@/components/chat/Chat";
export const metadata: Metadata = { title: "Medi AI" };
export default function P() { return <Chat />; }
