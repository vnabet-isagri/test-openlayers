import { ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import OSM from 'ol/source/OSM';
import TileLayer from 'ol/layer/Tile';
import XYZ from 'ol/source/XYZ';


// Type de source de fond de carte
export type bgSource = 'osm' | 'xyz';

@Component({
  selector: 'app-map-background',
  template: `{{source()}}`,
  styles: [],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapBackgroundComponent {
  // Propriétés de configuration du fond de carte
  readonly source = input.required<bgSource>();
  readonly url = input<string>('');
  readonly attributions = input<string>('');

  // Propriété calculée pour la couche de fond de carte
  // On crée le layer OpenLayers
  readonly layer = computed(() =>{
    switch (this.source()) {
      case 'osm':
        return this.#getOSMLayer();
      case 'xyz':
        return this.#getXYZLayer();
      default:
        return this.#getOSMLayer();
    }
  })

  /**
   * Génération d'une couche XYZ pour le fond de carte.
   * @private
   */
  #getXYZLayer() {
    return new TileLayer({
      source: new XYZ({
        url: this.url(),
        attributions: this.attributions(),
      }),
      visible: false,
    });
  }

  /**
   * Génération d'une couche OSM pour le fond de carte.
   * @private
   */
  #getOSMLayer() {
    return new TileLayer({
      source: new OSM(),
      visible: false,
    });
  }
}
