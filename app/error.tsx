"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">Steam didn&apos;t answer</h1>
      <p className="mt-3 text-white/60">Steam&apos;s API can be slow during sales. Give it a moment and try again.</p>
      <button onClick={reset} className="mx-auto mt-6 rounded-full bg-white px-5 py-2 text-sm font-semibold text-black">
        Try again
      </button>
    </main>
  );
}
