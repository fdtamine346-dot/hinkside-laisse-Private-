import type { Metadata } from "next";
import { MySideEditor } from "@/components/MySideEditor";

export const metadata: Metadata = { title: "MySide" };
export default function MySidePage() { return <MySideEditor />; }
