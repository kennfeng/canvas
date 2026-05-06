import { Injectable, inject, signal } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SpatialService, Path } from './spatial';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private supabase: SupabaseClient;
  private spatial = inject(SpatialService);

  // Value is a counter so concurrent save+delete for the same ID don't cancel each other
  private localOperations = new Map<string, number>();

  // Exposed to show loading indicator
  readonly isLoading = signal(true);

  constructor() {
    this.supabase = createClient(environment.supabaseUrl, environment.supabaseAnonKey);
    this.listenToChanges();
    this.fetchInitialNodes();
  }

  async fetchInitialNodes() {
    this.isLoading.set(true);
    const { data, error } = await this.supabase.from('nodes').select('*');
    if (error) {
      console.error('Fetch error:', JSON.stringify(error));
    } else if (data) {
      data.forEach(p => {
        const exists = this.spatial.paths().some(path => path.id === p.id);
        if (!exists) this.spatial.addPath(p as Path);
      });
    }
    this.isLoading.set(false);
  }

  async saveNode(path: Path): Promise<boolean> {
    this.incrementLocalOp(path.id);
    const { error } = await this.supabase.from('nodes').upsert(path);
    if (error) {
      console.error('Save error:', JSON.stringify(error));
      this.decrementLocalOp(path.id);
      return false;
    }
    return true;
  }

  async deleteNode(id: string): Promise<boolean> {
    this.incrementLocalOp(id);
    const { error } = await this.supabase.from('nodes').delete().eq('id', id);
    if (error) {
      console.error('Delete error:', JSON.stringify(error));
      this.decrementLocalOp(id);
      return false;
    }
    return true;
  }

  private incrementLocalOp(id: string) {
    this.localOperations.set(id, (this.localOperations.get(id) ?? 0) + 1);
  }

  private decrementLocalOp(id: string) {
    const count = (this.localOperations.get(id) ?? 0) - 1;
    if (count <= 0) {
      this.localOperations.delete(id);
    } else {
      this.localOperations.set(id, count);
    }
  }

  private consumeLocalOp(id: string): boolean {
    const count = this.localOperations.get(id) ?? 0;
    if (count <= 0) return false;
    if (count === 1) {
      this.localOperations.delete(id);
    } else {
      this.localOperations.set(id, count - 1);
    }
    return true;
  }

  private listenToChanges() {
    this.supabase
      .channel('nodes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'nodes' }, payload => {

        if (payload.eventType === 'INSERT') {
          const newNode = payload.new as Path;

          // Own actions
          if (this.consumeLocalOp(newNode.id)) return;

          // Other user 
          const alreadyExists = this.spatial.paths().some(p => p.id === newNode.id);
          if (!alreadyExists) this.spatial.addPath(newNode);
        }

        if (payload.eventType === 'DELETE') {
          const oldId = (payload.old as Path).id;

          if (this.consumeLocalOp(oldId)) return;

          this.spatial.removePath(oldId);
        }

      })
      .subscribe();
  }
}
