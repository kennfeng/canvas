import { Component, inject } from '@angular/core';
import { ToolService } from '../services/tool';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  templateUrl: './toolbar.html',
})
export class Toolbar {
  protected toolService = inject(ToolService);
}
