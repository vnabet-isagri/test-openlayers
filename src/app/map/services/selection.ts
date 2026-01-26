import { inject, Injectable, signal } from '@angular/core';
import { Map } from './map';
import Select, { Options } from 'ol/interaction/Select';
import { click } from 'ol/events/condition';
import { Fill, Stroke, Style } from 'ol/style';
import { type Feature } from 'ol';
import { type Geometry } from 'ol/geom';

/**
 * Service de gestion de la sélection sur la carte.
 */
@Injectable({
  providedIn: 'root',
})
export class Selection {
  // Accès à l'instance de la carte OpenLayers via le service Map.
  readonly #map = inject(Map).map;

  // Liste des features sélectionnées
  #selectedFeatures = signal<string[]>([]);
  readonly selectedFeatures = this.#selectedFeatures.asReadonly();

  // Style pour la sélection
  readonly #selectStyle = new Style({
    stroke: new Stroke({
      color: 'red',
      width: 3,
    }),
    fill: new Fill({
      color: this.#createHatchPattern() || 'rgba(255, 0, 0, 0.5)',
    }),
  });

  // Interaction de selection sur la carte
  #interaction: Select | undefined | null;

  // Ids des layers actifs pour la sélection
  #layerIds: string[] | string | null = null;

  /**
   * Ajoute une interaction de sélection par clic sur la carte.
   * @param layerIds id(s) du/des layer(s) sur lequel/lesquels est activée la sélection. Null pour tous les layers.
   */
  setInteraction(layerIds: string[] | string | null = null) {
    // Si les layerIds sont les mêmes et qu'il y a déjà une interaction, on ne fait rien
    if (this.#areLayerIdsEqual(layerIds, this.#layerIds) && this.#interaction) return;

    // On supprime l'interaction si elle existe déjà
    if (this.#interaction) this.removeInteraction();

    this.#interaction = this.#createInteraction(layerIds);
    this.#map()?.addInteraction(this.#interaction);
  }

  /**
   * Suppression de l'interaction de sélection par clic sur la carte.
   */
  removeInteraction() {
    if (this.#interaction) this.#map()?.removeInteraction(this.#interaction);
    this.#interaction = null;
  }

  /**
   * Création de l'interaction de sélection
   * @param layerIds id(s) du/des layer(s) sur lequel/lesquels est activée la sélection
   * @private
   */
  #createInteraction(layerIds: string[] | string | null) {
    this.#layerIds = layerIds;

    this.#selectedFeatures.set([]);

    // Options de la sélection
    const options: Options = {
      condition: click,
      style: this.#selectStyle,
    };

    // Option pour filtrer les layers actifs pour la sélection
    if (layerIds) {
      const ids = Array.isArray(layerIds) ? layerIds : [layerIds];
      options.layers = (layer) => ids.includes(layer.get('id'));
    }
    const select = new Select(options);

    // Gestion de la sélection
    // On enregistre les features sélectionnées
    select.on('select', () => {
      const selectedFeatures = select
        .getFeatures()
        .getArray()
        .map((f: Feature<Geometry>) => f.getId())
        .filter((id) => id !== undefined)
        .map((id) => id.toString());
      this.#selectedFeatures.set(selectedFeatures);
    });

    return select;
  }

  /**
   * Compare deux configurations de layerIds pour déterminer si elles sont identiques.
   * @private
   */
  #areLayerIdsEqual(ids1: string[] | string | null, ids2: string[] | string | null): boolean {
    if (ids1 === ids2) return true;
    if (!ids1 || !ids2) return false;

    const array1 = Array.isArray(ids1) ? ids1 : [ids1];
    const array2 = Array.isArray(ids2) ? ids2 : [ids2];

    if (array1.length !== array2.length) return false;

    return array1.every((id) => array2.includes(id));
  }

  /**
   * Crée un motif de hachures dynamiquement via un Canvas pour le style de sélection.
   */
  #createHatchPattern() {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context) {
      canvas.width = 8;
      canvas.height = 8;
      context.strokeStyle = 'rgba(255, 0, 0, 0.5)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, 8);
      context.lineTo(8, 0);
      context.stroke();
      return context.createPattern(canvas, 'repeat') || undefined;
    } else {
      return undefined;
    }
  }
}
