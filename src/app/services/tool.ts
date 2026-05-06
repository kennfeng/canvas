import { Injectable, signal } from '@angular/core';

export type ToolType = 'pen' | 'eraser';

@Injectable({ providedIn: 'root' })
export class ToolService {
  readonly currentTool = signal<ToolType>('pen');

  setTool(tool: ToolType) {
    this.currentTool.set(tool);
  }
}
