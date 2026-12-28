/** Slow colour drifting behind the glass, and a faint dot grid that fades out towards the edges of the screen. */
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-48 left-[20%] h-[520px] w-[760px] animate-drift rounded-full bg-accent/[0.13] blur-[120px] dark:bg-accent/[0.2]" />
      <div
        className="absolute top-[35%] -right-48 h-[460px] w-[560px] animate-drift rounded-full bg-violet-500/[0.1] blur-[120px] dark:bg-violet-500/[0.16]"
        style={{ animationDelay: '-9s' }}
      />
      <div className="absolute -bottom-40 left-[-10%] h-[380px] w-[520px] animate-drift rounded-full bg-sky-400/[0.08] blur-[110px] dark:bg-sky-500/[0.1]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(15_23_42/0.06)_1px,transparent_1px)] bg-size-[22px_22px] [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_45%,transparent_92%)] dark:bg-[radial-gradient(rgb(255_255_255/0.05)_1px,transparent_1px)]" />
    </div>
  );
}
