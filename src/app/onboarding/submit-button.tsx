import { submitOnboarding } from "./submit/actions";

export function SubmitButton({
  disabled,
}: {
  disabled: boolean;
}) {
  return (
    <form action={submitOnboarding}>
      <button
        type="submit"
        disabled={disabled}
        title={
          disabled
            ? "Finish all required questions to enable submit"
            : "Submit your onboarding"
        }
        className="rounded-md bg-brand px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        Submit onboarding
      </button>
    </form>
  );
}
