import { Component, Inject, Input, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { debounceTime, filter, Subject } from 'rxjs';
import { Figure } from '../scatter/models/figure.model';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatOptionModule } from '@angular/material/core';
import { MatSelectModule } from '@angular/material/select';
import { CommonModule } from '@angular/common';
import { figureName } from '../scatter/helpers/figure-name.helper';
import { ScatterItem } from '../scatter/scatter.component';

export interface AddDialogData {
  figure: Figure;
  x: number;
  y: number;
  id: number;
  options: Figure[];
  allPoints: ScatterItem[];
}

@Component({
  selector: 'app-add-dialog',
  standalone: true,
  imports: [FormsModule,
    ReactiveFormsModule,
    DragDropModule,
    MatFormFieldModule ,
    MatOptionModule,
    MatSelectModule,
    CommonModule
  ],
  templateUrl: './add-dialog.component.html',
  styleUrl: './add-dialog.component.css'
})
export class AddDialogComponent implements OnInit {
  @Input() isPopUpOpen: boolean = false;

  pointChange$ = new Subject<Partial<AddDialogData>>();

  form: FormGroup = {} as FormGroup;

  pointDelete$ = new Subject<number>();

  figureImageName: Record<Figure, string> = {
    [Figure.Target]: 'target',
    [Figure.Start]: 'start',
    [Figure.Finish]: 'finish',
    [Figure.Service]: 'service'
  };

  figureName = figureName;

  Figure = Figure;

  reserved: boolean | null = false;

  notUpdated: boolean = true;

  constructor(
    public dialogRef: MatDialogRef<AddDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: AddDialogData
  ) { }

  ngOnInit() {
     this.form = new FormGroup({
      x: new FormControl(this.data.x),
      y: new FormControl(this.data.y),
      figure: new FormControl(this.data.figure)
    }, { validators: this.coordinatesReservedValidator(this.data.allPoints), updateOn: 'change' });

    if (this.isFigureTypeDisabled(this.data.figure)) {
      this.form.get('figure')?.disable();
    }

    this.form.valueChanges.pipe(
      debounceTime(200),
      filter(() => this.form.valid),
    ).subscribe(val => {
      Object.assign(this.data, val);
      this.pointChange$.next(this.data);
      this.notUpdated = false;
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  delete(): void {
    this.pointDelete$.next(this.data.id);
    this.close();
  }

  isFigureTypeDisabled(figure: Figure): boolean {
    return !this.data.options.some(x => x === figure);
  }

  coordinatesReservedValidator(reserved: ScatterItem[]): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const x = control.get('x')?.value;
    const y = control.get('y')?.value;

    if (x == null || y == null || this.notUpdated) return null;

    const isReserved = reserved.some(p => p.value[0] === x && p.value[1] === y);
    return isReserved ? { reserved: true } : null;
  };
}
}
