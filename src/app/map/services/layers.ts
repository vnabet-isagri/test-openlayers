import { inject, Injectable, signal } from '@angular/core';
import { Layer } from 'ol/layer';
import VectorSource from 'ol/source/Vector';
import VectorLayer from 'ol/layer/Vector';
import { Fill, Stroke, Style } from 'ol/style';
import { Map as MapService } from './map';

/**
 * Service de gestion des couches de la carte OpenLayers.
 * Utilise les signaux Angular pour la réactivité.
 */
@Injectable({
  providedIn: 'root',
})
export class Layers {
  /** Accès à l'instance de la carte OpenLayers via le service Map. */
  readonly #map = inject(MapService).map;

  /** Style par défaut appliqué aux géométries (contour rouge, fond semi-transparent). */
  readonly #defaultStyle = new Style({
    stroke: new Stroke({
      color: 'red',
      width: 2,
    }),
    fill: new Fill({
      color: 'rgba(255, 0, 0, 0.3)',
    }),
  });

  /** Signal contenant la liste des couches indexées par leur identifiant. */
  readonly #layers = signal(new Map<string, Layer>());

  /** Version en lecture seule du signal des couches. */
  readonly layers = this.#layers.asReadonly();

  /**
   * Enregistre une couche dans le signal interne.
   * La couche doit avoir une propriété 'id' définie.
   * @param layer La couche OpenLayers à enregistrer.
   */
  register(layer: Layer) {
    // Mise à jour du signal en ajoutant la couche à la Map
    this.#layers.update((layers) => layers.set(layer.get('id'), layer));
  }

  /**
   * Récupère une couche enregistrée par son identifiant.
   * @param id L'identifiant unique de la couche.
   * @returns La couche correspondante ou null si non trouvée.
   */
  get<T>(id: string) {
    // Accès au signal et récupération dans la Map
    return (this.#layers().get(id) as T) || null;
  }

  /**
   * Crée une nouvelle couche vectorielle ou retourne l'existante si l'ID est déjà utilisé.
   * @param id L'identifiant à attribuer à la couche.
   * @param source Source vectorielle optionnelle (en crée une nouvelle par défaut).
   * @returns La couche vectorielle créée ou récupérée.
   */
  createVectorLayer(id: string, source?: VectorSource) {
    // Vérifier si la couche existe déjà
    let layer = this.get(id) as VectorLayer;

    if (!layer) {
      // Instanciation de la nouvelle couche vectorielle avec style par défaut
      layer = new VectorLayer({
        source: source || new VectorSource(),
        style: this.#defaultStyle,
      });

      // Attribution de l'identifiant pour la retrouver plus tard
      layer.set('id', id);

      // Enregistrement dans le service
      this.register(layer);

      // Ajout effectif à la carte OpenLayers si elle est disponible
      this.#map()?.addLayer(layer);
    }
    return layer;
  }

  /**
   * Ajuste la vue de la carte pour englober toutes les géométries d'une couche vectorielle.
   * @param id L'identifiant de la couche sur laquelle centrer.
   */
  centerView(id: string) {
    // Récupération de la couche
    const layer = this.get<Layer>(id);

    // Vérification que c'est bien une couche vectorielle
    if (layer && layer instanceof VectorLayer) {
      const source = layer.getSource();
      if (source) {
        // Calcul de l'étendue (bounding box) de la source
        const extent = source.getExtent();

        // Vérification que l'étendue est valide (pas infinie)
        if (extent && extent[0] !== Infinity) {
          // Ajustement de la vue avec une marge et un zoom maximum
          this.#map()
            ?.getView()
            .fit(extent, {
              padding: [50, 50, 50, 50],
              maxZoom: 18,
            });
        }
      }
    }
  }
}
