import { Component, Input } from '@angular/core';
import { Stage } from './models/stage.model';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-progress-footer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './progress-footer.component.html',
  styleUrl: './progress-footer.component.css'
})
export class ProgressFooterComponent {
  @Input() stages: Stage[] = [];

  getStageStateClass(stage: Stage) {
    var isCompleted: boolean = stage.completed && 
                                  this.stages.filter(x => x.id < stage.id).every(x => x.completed);

    var isCurrent: boolean = !stage.completed && 
                                  this.stages.filter(x => x.id < stage.id).every(x => x.completed);
    return {
      'progress-item': true,
      'progress-item--completed': isCompleted,
      'progress-item--current': isCurrent,
      'progress-item--default': !isCompleted && !isCurrent
    };
  }
}
