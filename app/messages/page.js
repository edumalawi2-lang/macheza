import { redirect } from "next/navigation";

export default async function MessagesPage({ searchParams }) {
  const conversation = (await searchParams)?.conversation;
  redirect(conversation ? `/dm?conversation=${conversation}` : "/dm");
}
