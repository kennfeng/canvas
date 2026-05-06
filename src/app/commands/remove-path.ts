import { Command } from '../models/command';
import { SpatialService, Path } from '../services/spatial';
import { SupabaseService } from '../services/supabase';

export class RemovePathCommand implements Command {
  constructor(
    private spatial: SpatialService,
    private supabase: SupabaseService,
    private path: Path
  ) { }

  async execute() {
    this.spatial.removePath(this.path.id);
    const deleted = await this.supabase.deleteNode(this.path.id);
    if (!deleted) {
      // Roll back local state if the network delete failed
      this.spatial.addPath(this.path);
      console.error(`RemovePathCommand: failed to delete path ${this.path.id}. Local state restored.`);
    }
  }

  async undo() {
    this.spatial.addPath(this.path);
    const saved = await this.supabase.saveNode(this.path);
    if (!saved) {
      // Remove the path if the re-save failed
      this.spatial.removePath(this.path.id);
      console.error(`RemovePathCommand: failed to restore path ${this.path.id}. Local state rolled back.`);
    }
  }
}
