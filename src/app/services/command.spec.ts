import { expect, it, describe, vi } from 'vitest';
import { CommandService } from './command';
import { AddPathCommand } from '../commands/add-path';
import { Path } from './spatial';

describe('CommandService Logic', () => {
  it('should track undo/redo stacks correctly', async () => {
    // Mock dependencies
    const spatial = { addPath: vi.fn(), removePath: vi.fn() } as any;
    const supabase = { saveNode: vi.fn().mockResolvedValue(true), deleteNode: vi.fn().mockResolvedValue(true) } as any;

    const service = new CommandService();
    const path: Path = { id: 'test-1', data: 'M 0 0', color: 'blue' };
    const command = new AddPathCommand(spatial, supabase, path);

    // Initial state
    expect(service.canUndo()).toBe(false);

    // Execute
    await service.execute(command);
    expect(service.canUndo()).toBe(true);
    expect(spatial.addPath).toHaveBeenCalled();

    // Undo
    await service.undo();
    expect(service.canUndo()).toBe(false);
    expect(service.canRedo()).toBe(true);
    expect(spatial.removePath).toHaveBeenCalledWith('test-1');
  });
});
