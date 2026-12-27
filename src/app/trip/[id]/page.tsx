import { TripScreen } from "./trip-screen";

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TripScreen key={id} id={id} />;
}
