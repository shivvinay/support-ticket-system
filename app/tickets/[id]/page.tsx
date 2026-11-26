
import { Suspense } from "react";
import TicketDetailsClient from "./TicketDetailsClient";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

async function TicketPageContent({
  params,
}: PageProps) {
  const { id } = await params;

  return <TicketDetailsClient ticketId={id} />;
}

export default function TicketDetailsPage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0B14] text-white flex items-center justify-center">
          Loading ticket...
        </div>
      }
    >
      <TicketPageContent params={params} />
    </Suspense>
  );
}
