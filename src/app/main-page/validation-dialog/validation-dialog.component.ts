import { Component, Inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';

export interface ValidationDialogData {
  text: string;
}

@Component({
  selector: 'app-validation-dialog',
  standalone: true,
  imports: [FormsModule,
    ReactiveFormsModule,
    DragDropModule,
    MatFormFieldModule ,
    MatOptionModule,
    MatSelectModule,
    CommonModule
  ],
  templateUrl: './validation-dialog.component.html',
  styleUrl: './validation-dialog.component.css'
})
export class ValidationDialogComponent {

  constructor(
    public dialogRef: MatDialogRef<ValidationDialogData>,
    @Inject(MAT_DIALOG_DATA) public data: ValidationDialogData
  ) { }
}
