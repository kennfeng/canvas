import { Component, inject, HostListener, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { CameraService } from '../services/camera';
import { SpatialService, Path } from '../services/spatial';
import { CommandService } from '../services/command';
import { ToolService } from '../services/tool';
import { SupabaseService } from '../services/supabase';
import { AddPathCommand } from '../commands/add-path';
import { RemovePathCommand } from '../commands/remove-path';
import { Toolbar } from './toolbar';

@Component({
  selector: 'app-canvas',
  standalone: true,
  imports: [Toolbar],
  templateUrl: './canvas.html',
})
export class Canvas implements OnInit, OnDestroy {
  protected camera = inject(CameraService);
  protected spatial = inject(SpatialService);
  protected commands = inject(CommandService);
  protected toolService = inject(ToolService);
  protected supabase = inject(SupabaseService);
  private elementRef = inject(ElementRef);

  private isDrawing = false;
  private isPanning = false;
  private isErasing = false;
  private currentPathId = '';

  protected readonly gridPatternId = `grid-${crypto.randomUUID()}`;
  private readonly wheelHandler = this.onWheel.bind(this);

  ngOnInit() {
    this.elementRef.nativeElement.addEventListener('wheel', this.wheelHandler, { passive: false });
  }

  ngOnDestroy() {
    this.elementRef.nativeElement.removeEventListener('wheel', this.wheelHandler);
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(e: KeyboardEvent) {
    // Ctrl+Z to undo
    if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      this.commands.undo();
    }
    // Ctrl+Y for redo
    if (e.ctrlKey && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      this.commands.redo();
    }
  }

  @HostListener('mousedown', ['$event'])
  onMouseDown(e: MouseEvent) {
    if (e.button === 1) {
      this.isPanning = true;
      return;
    }

    if (e.button === 0) {
      if (this.toolService.currentTool() === 'eraser') {
        this.isErasing = true;
        this.tryErase(e);
      } else {
        this.isDrawing = true;
        this.currentPathId = crypto.randomUUID();
        const world = this.camera.screenToWorld(e.clientX, e.clientY);

        const newPath: Path = {
          id: this.currentPathId,
          data: `M ${world.x} ${world.y}`,
          color: '#3b82f6'
        };

        this.spatial.addPath(newPath);
      }
    }
  }

  @HostListener('window:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    if (this.isPanning) {
      const current = this.camera.position();
      this.camera.position.set({
        x: current.x + e.movementX,
        y: current.y + e.movementY
      });
    } else if (this.isDrawing) {
      const world = this.camera.screenToWorld(e.clientX, e.clientY);
      this.spatial.updatePath(this.currentPathId, (() => {
        const p = this.spatial.paths().find(p => p.id === this.currentPathId);
        return p ? p.data + ` L ${world.x} ${world.y}` : `M ${world.x} ${world.y}`;
      })());
    } else if (this.isErasing) {
      this.tryErase(e);
    }
  }

  @HostListener('window:mouseup')
  onMouseUp() {
    if (this.isDrawing) {
      const finalPath = this.spatial.paths().find(p => p.id === this.currentPathId);
      if (finalPath) {
        this.spatial.removePath(this.currentPathId);
        this.commands.execute(new AddPathCommand(this.spatial, this.supabase, finalPath));
      }
    }
    this.isDrawing = false;
    this.isPanning = false;
    this.isErasing = false;
  }

  private tryErase(e: MouseEvent) {
    // Find what's under the cursor
    const element = document.elementFromPoint(e.clientX, e.clientY);
    if (element instanceof SVGPathElement) {
      const pathId = element.getAttribute('data-id');
      if (pathId) {
        const path = this.spatial.paths().find(p => p.id === pathId);
        if (path) {
          this.commands.execute(new RemovePathCommand(this.spatial, this.supabase, path));
        }
      }
    }
  }

  onWheel(e: WheelEvent) {
    e.preventDefault();
    const zoomSpeed = 0.001;
    const oldZoom = this.camera.zoom();
    const newZoom = Math.min(Math.max(oldZoom + (-e.deltaY * zoomSpeed), 0.1), 10);
    const pos = this.camera.position();

    this.camera.position.set({
      x: e.clientX - (e.clientX - pos.x) * (newZoom / oldZoom),
      y: e.clientY - (e.clientY - pos.y) * (newZoom / oldZoom)
    });
    this.camera.zoom.set(newZoom);
  }
}
