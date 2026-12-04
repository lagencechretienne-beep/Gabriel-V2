import { DigitalMorph } from "@/components/dashboard/DigitalMorph";
import { VideoLinkComposer } from "@/components/dashboard/VideoLinkComposer";

export function WelcomeScreen({ onAnalyze }: { onAnalyze: (urls: string[]) => void }) {
  return (
    <section className="animate-rise flex min-h-[calc(100dvh-6.5rem)] flex-col pb-[max(env(safe-area-inset-bottom),1rem)] pt-5 min-[641px]:min-h-[calc(100dvh-7rem)]">
      <div className="mx-auto mt-3 h-[186px] w-full max-w-[300px] min-[641px]:mt-6 min-[641px]:h-[250px] min-[641px]:max-w-[380px]">
        <DigitalMorph />
      </div>
      <div className="mx-auto mt-2 max-w-[360px] text-center min-[641px]:mt-0">
        <h1 className="text-[33px] font-medium leading-[1.03] tracking-[-0.045em] min-[641px]:text-[46px]">
          <span className="block text-muted-foreground">Psychologie</span>
          <span className="block">avancée.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-[320px] text-[16.5px] leading-[1.35] text-muted-foreground min-[641px]:text-lg">
          Découvrez le marché caché, les peurs et les aspirations de votre audience.
        </p>
      </div>
      <VideoLinkComposer mode="welcome" onSubmit={onAnalyze} />
    </section>
  );
}
