import type { GenerateErrorState } from "@/hooks/useReleaseKit";
import { primarySmallButton, smallButton } from "./ui";

type Props = {
  error: GenerateErrorState;
  onTryAgain: () => void;
  onShowDemo: () => void;
};

/** Generation error. When Gemini is overloaded or timed out, offer a way forward instead of a dead end. */
export function GenerateError({ error, onTryAgain, onShowDemo }: Props) {
  return (
    <div role="alert" className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      <p>{error.message}</p>
      {error.retryable && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={onTryAgain} className={primarySmallButton}>
            Try again
          </button>
          <button type="button" onClick={onShowDemo} className={smallButton}>
            Show demo output
          </button>
        </div>
      )}
    </div>
  );
}
