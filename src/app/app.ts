import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  viewChild,
} from '@angular/core';
import { InteractionType, MapBackgroundComponent, MapComponent } from './map';

@Component({
  selector: 'app-root',
  imports: [MapComponent, MapBackgroundComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly mapComponent = viewChild(MapComponent);

  constructor() {
    afterNextRender(() => {
      this.mapComponent()?.addGeometries([
        {
          id: 'bb58ac18-ff83-4f91-8986-5d00791dd9b5',
          wkb: 'AQMAAAABAAAACQAAAJiXRhzeJBZBW27l2dtMWUGpL1r3dSQWQVsT2ELETFlBY0w8DRUkFkHrZ7kcpkxZQU7lIAUGJBZB1bhOFp9MWUHIWX4A/yQWQe/n9yGaTFlBBrwsgFImFkH3EUCsmExZQed74nWxJhZBM2y2prRMWUHcKSJy9yYWQTF2zWDDTFlBmJdGHN4kFkFbbuXZ20xZQQ==',
          srsId: 'IGNF:LAMB93',
          objectKindId: '7b4b0da7-a299-4436-a4eb-61654441d67f',
        },
        {
          id: '66508efc-74b7-4338-a50c-9adeb69bd128',
          wkb: 'AQMAAAABAAAADQAAABhxPDyCIxZBSb/TKHxMWUHA8x+mASIWQR8FtXFtTFlBS8/IdZogFkHOy8vSXUxZQf5bO9uNIBZBClkIg1lMWUE1mwKsXiEWQd1bvJtTTFlBbbd6nDoiFkFJVvZ8S0xZQXjV2neZIhZBtSUzEUpMWUG9t5HN4yIWQUXIMOFTTFlBKoOwilUjFkG0QKwGVExZQZ8yw5QQJBZBqxz7Mk5MWUFqbGOgTyUWQQbALqxmTFlBh1aItDImFkHMzkzsfkxZQRhxPDyCIxZBSb/TKHxMWUE=',
          srsId: 'IGNF:LAMB93',
          objectKindId: '7b4b0da7-a299-4436-a4eb-61654441d67e',
        },
        {
          id: 'ce35a33a-e588-43bd-8124-2d103854be1d',
          wkb: 'AQMAAAABAAAABQAAAFHC1oXPKBZByzobiLBMWUGEfTwPpCcWQcdMa1SITFlBTRYxb7QoFkGAdBQrg0xZQfsO7ZfyKRZBo1Qcn6lMWUFRwtaFzygWQcs6G4iwTFlB',
          srsId: 'IGNF:LAMB93',
          objectKindId: '7b4b0da7-a299-4436-a4eb-61654441d67e',
        },
        {
          id: '7f22c9ed-1739-48d4-814c-5810552f1bd7',
          wkb: 'AQMAAAABAAAABQAAAC5jZy1UHxZBIJpHs8JMWUFoYU4emx4WQcRiNcSqTFlBpjBl6OQiFkGB5KBXi0xZQesCJRiPIxZB/jD16rJMWUEuY2ctVB8WQSCaR7PCTFlB',
          srsId: 'IGNF:LAMB93',
          objectKindId: '7b4b0da7-a299-4436-a4eb-61654441d67e',
        },
      ]);

      this.mapComponent()?.centerView('7b4b0da7-a299-4436-a4eb-61654441d67e');
      this.mapComponent()?.interaction(InteractionType.SELECT).set();
    });

    effect(() => {
      console.log(this.mapComponent()?.selectedFeatures());
    });
  }
}
