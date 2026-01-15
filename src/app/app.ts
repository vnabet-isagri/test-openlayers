import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MapComponent } from './map/map';

@Component({
  selector: 'app-root',
  imports: [MapComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly title = signal('test-openlayers');
}
