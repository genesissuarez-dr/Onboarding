/**
 * Soft brand-colored gradient + blurred color blobs.
 * Sits behind content so frosted-glass cards have something to blur.
 */
export function BrandBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b from-white via-white to-[#f09018]/5"
    >
      <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#f09018]/20 blur-3xl" />
      <div className="absolute -right-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#20a8e0]/20 blur-3xl" />
      <div className="absolute -bottom-32 left-1/4 h-[24rem] w-[24rem] rounded-full bg-[#d0d820]/15 blur-3xl" />
    </div>
  );
}
