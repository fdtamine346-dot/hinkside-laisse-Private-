import { isOwner } from "@/lib/visits";
import type { Metadata } from "next";
import { MySideEditor } from "@/components/MySideEditor";

export const metadata: Metadata = { title: "MySide" };
export default async function MySidePage() { return <MySideEditor owner={await isOwner()} />; }
