import { Component } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ModalDialogComponent } from './components/api';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  lastResult: string | undefined;

  constructor(private dialog: MatDialog) {}

  openModal(): void {
    const dialogRef = this.dialog.open(ModalDialogComponent, {
      width: '420px',
      disableClose: false,
      data: {
        title: 'Confirm Action',
        message: 'Are you sure you want to proceed? This is a simple modal dialog example.',
      },
    });

    dialogRef.afterClosed().subscribe((result: string) => {
      this.lastResult = result;
    });
  }
}
