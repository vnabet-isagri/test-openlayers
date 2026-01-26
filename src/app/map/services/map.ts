import { Injectable, signal } from '@angular/core';
import { fromLonLat } from 'ol/proj';
import View from 'ol/View';
import { register } from 'ol/proj/proj4';
import proj4 from 'proj4';
import TileLayer from 'ol/layer/Tile';
import OLMap from 'ol/Map';
import { defaults } from 'ol/control';
import { Fill, Stroke, Style } from 'ol/style';
import Select from 'ol/interaction/Select';
import { click } from 'ol/events/condition';

/**
 * Service de gestion de la carte.
 */
@Injectable({
  providedIn: 'root',
})
export class Map {
  // Instance de la carte OpenLayers.
  readonly #map = signal<OLMap | undefined | null>(undefined);
  readonly map = this.#map.asReadonly();

  set target(target: HTMLElement) {
    this.#map()?.setTarget(target);
  }

  // Vue initiale par défaut
  // Coordonnées de Beauvais : 2.0833, 49.4333
  readonly #initialCoords = fromLonLat([2.0833, 49.4333]);
  readonly #initialView = new View({
    center: this.#initialCoords,
    zoom: 13,
  });

  constructor() {
    this.#proj4defines();
  }

  createMap(bgLayers?: TileLayer[]) {
    this.#initMap(bgLayers);
  }

  /**
   * Initialise les projections à ajouter à proj4.
   * @private
   */
  #proj4defines() {
    // Définition de la projection Lambert 93 pour la France
    proj4.defs(
      'IGNF:LAMB93',
      '+proj=lcc +lat_1=49 +lat_2=44 +lat_0=46.5 +lon_0=3 +x_0=700000 +y_0=6600000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
    );
    register(proj4);
  }

  /**
   * Initialise l'instance de la carte.
   * @private
   */
  #initMap(bgLayers?: TileLayer[]) {
    //Suppression de la map
    this.#map()?.setTarget(undefined);
    this.#map.set(null);

    // Création de la carte
    this.#map.set(
      new OLMap({
        controls: defaults().extend([]),
        view: this.#initialView,
      }),
    );

    if (bgLayers) {
      // Le premier fond de carte est visible par défaut
      bgLayers[0]?.setVisible(true);
      this.#map()?.setLayers(bgLayers);
    }
  }
}
