import { Component, EventEmitter, Input, Output } from '@angular/core';
import { defaultUAV, UAV } from './models/uav.model';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { generateRandomColor } from './helpers/random-color.helper';
import { NgxMatColorPickerModule } from '@angular-material-components/color-picker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { UpdateAction } from './models/update-action.model';
import { UAVUpdateEventEmitter } from './models/uav-update-emitter.model';

@Component({
  selector: 'app-uav-list',
  standalone: true,
  imports: [FormsModule,
    ReactiveFormsModule,
    CommonModule,
    NgxMatColorPickerModule,
    MatFormFieldModule,
    MatInputModule
  ],
  templateUrl: './uav-list.component.html',
  styleUrl: './uav-list.component.css',
})
export class UavListComponent {
   @Input() uavs: UAV[] = [];
   @Input() viewMode: boolean = false;

   @Output() uavsUpdated = new EventEmitter<UAVUpdateEventEmitter>();

   selectedUav: UAV = {} as UAV;

   selectUav(uav: UAV, event: any): void {
    if (this.viewMode)
      return;

    const target = event.target as HTMLElement;

    // Check if the clicked element or any of its parents has the forbidden class
    if (target.closest('.uav-settings-field')) {
      // Stop here: ignore clicks inside .uav-settings-field
      return;
    }
    this.selectedUav = uav;
    this.notifyAboutUavsUpdate(this.uavs, 'select', uav);
   }

   deleteUav(uav: UAV): void {
    this.uavs = this.uavs.filter(x => x.id != uav.id);
    this.notifyAboutUavsUpdate(this.uavs, 'delete', uav);
   }

   addDefaultUav(): void {
    const newId: number = this.uavs.length > 0 ?
      (this.uavs.reduce((prev, current) => {
        return prev.id > current.id ? prev : current;
      }).id + 1) :
      1;

    const newUav: UAV =
    {
      ...defaultUAV,
      id: newId,
      color: generateRandomColor()
    };

    this.uavs.push(newUav);

    if (this.uavs.length === 1) {
      this.selectedUav = newUav;
    }

    this.notifyAboutUavsUpdate(this.uavs, 'add', newUav);
   }

   notifyAboutUavsUpdate(uavs: UAV[], action: UpdateAction = 'edit', actionUav: UAV): void {
    this.uavsUpdated.emit({ uavs, action, actionUav, activeUav: this.selectedUav } as UAVUpdateEventEmitter);
   }

   clear(): void {
    this.selectedUav = {} as UAV;
   }
}
