import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  ElementRef, inject,
  viewChild
} from '@angular/core';
import {register} from 'ol/proj/proj4';
import proj4 from 'proj4';
import {fromLonLat} from 'ol/proj';
import {MapBackgroundComponent} from './map-background';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import {Geometries, Layers} from './services';
import {GeometryType} from './models';

@Component({
  selector: 'app-map',
  templateUrl: './map.html',
  styleUrl: './map.css',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapComponent {

  // Service des couches de la carte
  readonly #layers = inject(Layers);
  // Service des géométries de la carte
  readonly #geometries = inject(Geometries);

  // Instance de la carte OpenLayers.
  #map?: Map;

  // Reference to the map container element
  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  // Référence sur les fonds de carte
  private readonly backgrounds = contentChildren(MapBackgroundComponent);

  // Vue initiale par défaut
  // Coordonnées de Beauvais : 2.0833, 49.4333
  readonly #initialCoords = fromLonLat([2.0833, 49.4333]);
  readonly #initialView = new View({
    center: this.#initialCoords,
    zoom: 13,
  });

  constructor() {

    // Initialisation des projections proj4
    this.#proj4defines();

    afterNextRender(() => {
      // Initialisation de la carte
      this.#initMap();
    })
  }

  /**
   * Initialise les projections à ajouter à proj4.
   * @private
   */
  #proj4defines() {
    // Définition de la projection Lambert 93 pour la France
    proj4.defs('IGNF:LAMB93', '+proj=lcc +lat_1=49 +lat_2=44 +lat_0=46.5 +lon_0=3 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
    register(proj4);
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
    bgLayers[0]?.setVisible(true);

    // Création de la carte
    this.#map = new Map({
      target: this.mapElement().nativeElement,
      layers: [...bgLayers],
      view: this.#initialView,
    });

    this.#geometries.setMap(this.#map);
    this.#layers.setMap(this.#map);
  }

  addGeometries(geometries: GeometryType[] | GeometryType) {
    this.#geometries.add(geometries);
  }

  centerView(layerId: string) {
    this.#layers.centerView(layerId);
  }
}
