import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioLyricsPlayer } from "@/components/maintenance/AudioLyricsPlayer";

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe("maintenance music consent", () => {
  it("never starts music automatically, even after the old countdown", () => {
    vi.useFakeTimers();
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<AudioLyricsPlayer lang="en" />);
    vi.advanceTimersByTime(10000);
    expect(play).not.toHaveBeenCalled();
  });

  it("plays only on request and pauses on the next request", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const view = render(<AudioLyricsPlayer lang="en" />);
    const audio = view.container.querySelector("audio");
    if (!audio) throw new Error("Missing audio element");
    fireEvent.click(view.getByRole("button", { name: "Play Fhamator Anthem" }));
    expect(play).toHaveBeenCalledTimes(1);
    Object.defineProperty(audio, "paused", { configurable: true, value: false });
    fireEvent.play(audio);
    fireEvent.click(view.getByRole("button", { name: "Pause Fhamator Anthem" }));
    expect(pause).toHaveBeenCalledTimes(1);
  });
});
