const PLAY_SECONDS = 20;  // a whole run plays in this time at speed 1, however many frames it has

/** Playback position of a replay, shared by the scene (advanced every frame) and the controls. */
export class Clock {
  frame = 0;
  playing = true;
  speed = 1;
  private sinceReport = 0;

  set(changes: Partial<Pick<Clock, "frame" | "playing" | "speed">>) {
    Object.assign(this, changes);
  }

  /** Advance by delta seconds; true about ten times a second, when the controls should update. */
  advance(delta: number, frames: number) {
    if (this.playing) this.frame = (this.frame + (delta * this.speed * (frames - 1)) / PLAY_SECONDS) % (frames - 1);
    this.sinceReport += delta;
    if (this.sinceReport < 0.1) return false;
    this.sinceReport = 0;
    return true;
  }
}
