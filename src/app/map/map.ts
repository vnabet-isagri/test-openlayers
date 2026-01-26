import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  ElementRef,
  inject,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';

import { MapBackgroundComponent } from './map-background';
import { MapBackgroundSelectorComponent } from './map-background-selector';
import { Geometries, Layers, Map, Selection } from './services';
import { GeometryType } from './models';
import TileLayer from 'ol/layer/Tile';

export const enum InteractionType {
  SELECT = 'select',
  ZOOM = 'zoom',
}

export interface InteractionActions<T> {
  set: (params?: T) => void;
  remove: () => void;
}

export interface SelectParams {
  layerIds?: string | string[];
}
export interface ZoomParams {
  tutu?: string;
}

/**
 * Composant principal de la carte.
 * Il orchestre l'affichage de la carte OpenLayers, la gestion des couches,
 * des géométries et du sélecteur de fond de carte.
 */
@Component({
  selector: 'app-map',
  templateUrl: './map.html',
  styleUrl: './map.css',
  imports: [MapBackgroundSelectorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class MapComponent {
  /** Service gérant l'instance principale de la carte OpenLayers */
  readonly #map = inject(Map);
  /** Service gérant les couches de la carte */
  readonly #layers = inject(Layers);
  /** Service gérant les géométries (vecteurs) affichées sur la carte */
  readonly #geometries = inject(Geometries);
  /** Service gérant les sélections */
  readonly #selection = inject(Selection);

  /** Référence à l'élément HTML servant de conteneur pour la carte */
  private readonly mapElement = viewChild.required<ElementRef<HTMLDivElement>>('mapContainer');

  /**
   * Récupère automatiquement les composants `app-map-background` projetés
   * pour les transmettre au sélecteur.
   */
  protected readonly backgrounds = contentChildren(MapBackgroundComponent);

  // Liste des features sélectionnées
  readonly selectedFeatures = this.#selection.selectedFeatures;

  constructor() {
    afterNextRender(() => {
      // Initialisation de la carte
      this.#initMap();
    });
  }

  /**
   * Initialise l'instance de la carte.
   * @private
   */
  #initMap() {
    // Récupération des fonds de carte
    const bgLayers: TileLayer[] = [];
    this.backgrounds()?.forEach((bg) => {
      bgLayers.push(bg.layer());
    });

    this.#map.createMap(bgLayers);
    this.#map.target = this.mapElement().nativeElement;
  }

  addGeometries(geometries: GeometryType[] | GeometryType) {
    this.#geometries.add(geometries);
  }

  centerView(layerId: string) {
    this.#layers.centerView(layerId);
  }

  /**
   * Gère la sélection d'un nouveau fond de carte.
   * @param selectedBg Le composant de fond de carte sélectionné
   */
  protected onBackgroundSelected(selectedBg: MapBackgroundComponent) {
    this.backgrounds().forEach((bg) => {
      if (bg === selectedBg) {
        bg.showLayer();
      } else {
        bg.hideLayer();
      }
    });
  }

  /**
   * Gère les interactions sur la carte.
   * @param type Le type d'interaction à activer
   */
  interaction(type: InteractionType.SELECT): InteractionActions<SelectParams>;
  interaction(type: InteractionType.ZOOM): InteractionActions<ZoomParams>;
  interaction(type: InteractionType): InteractionActions<unknown> | null;
  interaction(type: InteractionType) {
    switch (type) {
      case InteractionType.SELECT:
        return {
          set: (params?: SelectParams) => {
            this.#selection.setInteraction(params?.layerIds || null);
          },
          remove: () => {
            this.#selection.removeInteraction();
          },
        } satisfies InteractionActions<SelectParams>;
      case InteractionType.ZOOM:
        return {
          set: (params?: ZoomParams) => {
            console.log(params?.tutu);
          },
          remove: () => {},
        } satisfies InteractionActions<ZoomParams>;
    }

    return null;
  }
}
