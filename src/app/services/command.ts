import { Injectable, signal } from '@angular/core';
import { Command } from '../models/command';

@Injectable({ providedIn: 'root' })
export class CommandService {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];

  readonly canUndo = signal(false);
  readonly canRedo = signal(false);

  async execute(command: Command) {
    await command.execute();
    this.undoStack.push(command);
    this.redoStack = [];
    this.updateSignals();
  }

  async undo() {
    const cmd = this.undoStack.pop();
    if (cmd) {
      await cmd.undo();
      this.redoStack.push(cmd);
      this.updateSignals();
    }
  }

  async redo() {
    const cmd = this.redoStack.pop();
    if (cmd) {
      await cmd.execute();
      this.undoStack.push(cmd);
      this.updateSignals();
    }
  }

  private updateSignals() {
    this.canUndo.set(this.undoStack.length > 0);
    this.canRedo.set(this.redoStack.length > 0);
  }
}
