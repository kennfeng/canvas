import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class CameraService {
  // Camera pos
  readonly position = signal({ x: 0, y: 0 });

  // Zoom level (0.1 to 10)
  readonly zoom = signal(1);

  readonly transformString = computed(() => {
    const p = this.position();
    const z = this.zoom();
    return `translate(${p.x}px, ${p.y}px) scale(${z})`;
  });

  // Convert mouse coordinates to world coordinates
  screenToWorld(clientX: number, clientY: number): { x: number, y: number } {
    const p = this.position();
    const z = this.zoom();
    return {
      x: (clientX - p.x) / z,
      y: (clientY - p.y) / z
    };
  }
}
