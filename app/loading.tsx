import { JogwLoader } from "@/components/JogwLoader";

export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream px-4">
      <JogwLoader label="Loading Crafts of Joy..." size="lg" />
    </div>
  );
}
