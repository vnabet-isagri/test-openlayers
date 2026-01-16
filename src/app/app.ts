import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {MapBackgroundComponent, MapComponent} from './map';

@Component({
  selector: 'app-root',
  imports: [MapComponent, MapBackgroundComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
}
