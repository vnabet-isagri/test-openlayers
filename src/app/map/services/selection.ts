import { inject, Injectable } from '@angular/core';
import { Map } from './map';
import Select, { Options } from 'ol/interaction/Select';
import { click } from 'ol/events/condition';
import { Fill, Stroke, Style } from 'ol/style';

/**
 * Service de gestion de la sélection sur la carte.
 */
@Injectable({
  providedIn: 'root',
})
export class Selection {
  // Accès à l'instance de la carte OpenLayers via le service Map.
  readonly #map = inject(Map).map;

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

  // Id du layer actif pour la sélection
  #layerId: string | undefined | null;

  /**
   * Ajoute une interaction de sélection par clic sur la carte.
   */
  setInteraction(layerId: string | null = null) {
    // Si le layerId est le même et qu'il y a déjà une interaction, on ne fait rien
    if (layerId === this.#layerId && this.#interaction) return;

    // On supprime l'interaction si elle existe déjà
    if (this.#interaction) this.removeInteraction();

    this.#interaction = this.#createInteraction(layerId);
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
   * Création de l'interaction de séléction
   * @param layerId id du layer sur lequel est activée la séléction
   * @private
   */
  #createInteraction(layerId: string | null) {
    this.#layerId = layerId;

    // Options de la sélection
    const options: Options = {
      condition: click,
      style: this.#selectStyle,
    };

    // Option pour filtrer les layers actifs pour la sélection
    if (layerId) {
      options.layers = (layer) => layer.get('id') === layerId;
    }
    return new Select(options);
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
