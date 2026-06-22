export function Orbs() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div
        className="animate-orb absolute -left-32 top-10 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl"
        style={{ background: "#7C3AED" }}
      />
      <div
        className="animate-orb absolute right-[-10rem] top-40 h-[24rem] w-[24rem] rounded-full opacity-20 blur-3xl"
        style={{ background: "#06B6D4", animationDelay: "-6s" }}
      />
      <div
        className="animate-orb absolute left-1/3 top-[28rem] h-[22rem] w-[22rem] rounded-full opacity-15 blur-3xl"
        style={{ background: "#F59E0B", animationDelay: "-12s" }}
      />
    </div>
  );
}