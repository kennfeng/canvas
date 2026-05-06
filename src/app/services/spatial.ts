import { Injectable, signal } from '@angular/core';

export interface Path {
  id: string;
  data: string;
  color: string;
}

@Injectable({ providedIn: 'root' })
export class SpatialService {
  readonly paths = signal<Path[]>([]);

  addPath(path: Path) {
    this.paths.update(p => [...p, path]);
  }

  removePath(id: string) {
    this.paths.update(p => p.filter(path => path.id !== id));
  }

  // Updates the data of a specific path by ID.
  updatePath(id: string, pathData: string) {
    this.paths.update(paths =>
      paths.map(p => (p.id === id ? { ...p, data: pathData } : p))
    );
  }
}
