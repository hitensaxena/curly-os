import { StudioNav } from "@/components/studio/StudioNav";

// Studio sits inside the main shell (rail + top bar) and adds its own section
// navigation. It is not a second application.
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-7 sm:px-8">
      <StudioNav />
      {children}
    </div>
  );
}
