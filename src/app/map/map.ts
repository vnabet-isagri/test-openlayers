import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  ElementRef, inject,
  viewChild, ViewEncapsulation
} from '@angular/core';

import {MapBackgroundComponent} from './map-background';
import {Geometries, Layers, Map} from './services';
import {GeometryType} from './models';
import TileLayer from 'ol/layer/Tile';

@Component({
  selector: 'app-map',
  templateUrl: './map.html',
  styleUrl: './map.css',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class MapComponent {

  // Service de la carte
  readonly #map = inject(Map);
  // Service des couches de la carte
  readonly #layers = inject(Layers);
  // Service des géométries de la carte
  readonly #geometries = inject(Geometries);


  // Reference to the map container element
  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  // Référence sur les fonds de carte
  private readonly backgrounds = contentChildren(MapBackgroundComponent);

  constructor() {
    afterNextRender(() => {
      // Initialisation de la carte
      this.#initMap();
    })
  }

  /**
   * Initialise l'instance de la carte.
   * @private
   */
  #initMap() {
    // Récupération des fonds de carte
    const bgLayers:TileLayer[] = [];
    this.backgrounds()?.forEach(bg => {
      bgLayers.push(bg.layer());
    });

    // Le premier fond de carte est visible par défaut
    //bgLayers[0]?.setVisible(true);
    // TODO
    const toto = this.backgrounds()[0];
    for(const bg of this.backgrounds()) {
      bg.hideLayer();
    }
    toto.showLayer();

    this.#map.createMap(bgLayers);
    this.#map.target = this.mapElement().nativeElement;

  }

  addGeometries(geometries: GeometryType[] | GeometryType) {
    this.#geometries.add(geometries);
  }

  centerView(layerId: string) {
    this.#layers.centerView(layerId);
  }
}
