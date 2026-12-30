import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import RoomClient from "./room-client";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const session = await getSession();
  if (!session) redirect("/login");
  return <RoomClient code={code} name={session.name} />;
}
