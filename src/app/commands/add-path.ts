import { Command } from '../models/command';
import { SpatialService, Path } from '../services/spatial';
import { SupabaseService } from '../services/supabase';

export class AddPathCommand implements Command {
  constructor(
    private spatial: SpatialService,
    private supabase: SupabaseService,
    private path: Path
  ) { }

  async execute() {
    this.spatial.addPath(this.path);
    const saved = await this.supabase.saveNode(this.path);
    if (!saved) {
      // Roll back local state if the network write failed
      this.spatial.removePath(this.path.id);
      console.error(`AddPathCommand: failed to save path ${this.path.id}. Local state rolled back.`);
    }
  }

  async undo() {
    this.spatial.removePath(this.path.id);
    const deleted = await this.supabase.deleteNode(this.path.id);
    if (!deleted) {
      // Re-add the path if the delete failed
      this.spatial.addPath(this.path);
      console.error(`AddPathCommand: failed to delete path ${this.path.id}. Local state restored.`);
    }
  }
}
