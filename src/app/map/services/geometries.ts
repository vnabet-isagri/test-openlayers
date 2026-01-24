import { inject, Injectable } from '@angular/core';
import { GeometryType } from '../models';
import WKB from 'ol/format/WKB';
import { Layers } from './layers';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { Feature } from 'ol';
import { Geometry } from 'ol/geom';
import { Map as MapService } from './map';

/**
 * Service de gestion des géométries OpenLayers.
 * Ce service est responsable de la conversion des données géométriques brutes (format WKB en Base64)
 * en objets graphiques OpenLayers (Features) et de leur affichage sur la carte.
 */
@Injectable({
  providedIn: 'root',
})
export class Geometries {
  /**
   * Récupère l'instance de la carte OpenLayers depuis le service MapService.
   * On accède au signal `map` pour obtenir l'objet OpenLayers natif.
   */
  readonly #map = inject(MapService).map;

  /**
   * Injection du service de gestion des couches (Layers).
   * Utilisé pour récupérer ou créer les couches vectorielles où seront affichées les géométries.
   */
  readonly #layers = inject(Layers);

  /**
   * Point d'entrée pour ajouter des géométries sur la carte.
   * @param geometries Une seule géométrie ou un tableau de géométries de type GeometryType.
   */
  add(geometries: GeometryType[] | GeometryType) {
    // Normalisation de l'entrée en tableau pour simplifier le traitement
    const geos = Array.isArray(geometries) ? geometries : [geometries];

    /**
     * Regroupement des géométries par `objectKindId`.
     * Chaque `objectKindId` correspond généralement à une couche (layer) spécifique sur la carte.
     * Cela permet d'optimiser les mises à jour en traitant les objets par "famille".
     */
    const groupedGeometries = geos.reduce(
      (acc, geo) => {
        const kindId = geo.objectKindId;
        // Initialise le tableau pour ce type d'objet s'il n'existe pas encore
        if (!acc[kindId]) {
          acc[kindId] = [];
        }
        // Ajoute la géométrie au groupe correspondant
        acc[kindId].push(geo);
        return acc;
      },
      {} as Record<string, GeometryType[]>,
    );

    /**
     * Pour chaque groupe identifié, on appelle la méthode privée d'ajout à la couche.
     * La clé `kindId` sert d'identifiant pour la couche vectorielle.
     */
    for (const kindId in groupedGeometries) {
      this.#add(kindId, groupedGeometries[kindId]);
    }
  }

  /**
   * Méthode intermédiaire qui transforme les données brutes en Features et les délègue à la couche.
   * @param kindId L'identifiant du type d'objet (nom de la couche).
   * @param geometries Liste des géométries à traiter.
   */
  #add(kindId: string, geometries: GeometryType[]) {
    // Conversion des objets de données en Features OpenLayers
    const features = this.#getFeatures(geometries);

    // Ajout effectif de ces Features dans la couche vectorielle correspondante
    this.#addToLayer(kindId, features);
  }

  /**
   * Gère l'ajout des Features dans la couche OpenLayers.
   * Si la couche n'existe pas, elle est créée dynamiquement.
   * @param id L'identifiant de la couche (kindId).
   * @param features Liste des Features OpenLayers à intégrer.
   */
  #addToLayer(id: string, features: Feature<Geometry>[]) {
    // Tentative de récupération d'une couche existante via le service Layers
    const layer = this.#layers.get<VectorLayer>(id);

    if (layer) {
      /**
       * Si la couche existe, on récupère sa source de données vectorielle
       * et on y ajoute les nouvelles Features.
       */
      layer.getSource()?.addFeatures(features);
    } else {
      /**
       * Si la couche n'existe pas, on crée une nouvelle source vectorielle initialisée avec les Features,
       * puis on demande au service Layers de créer la couche correspondante.
       */
      const source = new VectorSource({
        features: features,
      });
      this.#layers.createVectorLayer(id, source);
    }
  }

  /**
   * Cœur technique du service : convertit le format WKB (Well-Known Binary) reçu en Features OpenLayers.
   * @param geometries Les données de géométries brutes.
   * @returns Un tableau de Features OpenLayers prêtes à être affichées.
   */
  #getFeatures(geometries: GeometryType[]) {
    // Initialisation du parseur de format WKB d'OpenLayers
    const wkbFormat = new WKB();

    return (
      geometries
        .map((geometry) => {
          try {
            /**
             * Le WKB arrive souvent encodé en Base64 dans les payloads JSON.
             * On décode d'abord le Base64 en chaîne binaire brute.
             */
            const binaryString = atob(geometry.wkb);

            /**
             * Le format WKB d'OpenLayers nécessite un Uint8Array (tableau d'octets).
             * On convertit donc chaque caractère de la chaîne binaire en son code d'octet.
             */
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }

            /**
             * Transformation de l'octet-stream en objet Feature.
             * dataProjection : le système de coordonnées source (ex: EPSG:4326).
             * featureProjection : la projection actuelle de la vue de la carte pour l'affichage correct.
             */
            const feature = wkbFormat.readFeature(bytes, {
              dataProjection: geometry.srsId,
              featureProjection: this.#map()!.getView().getProjection(),
            });

            // On conserve l'identifiant métier de la géométrie sur la Feature
            feature.setId(geometry.id);
            return feature;
          } catch (e) {
            // Journalisation de l'erreur pour une géométrie spécifique afin de ne pas bloquer tout le tableau
            console.error(`Erreur sur la géométrie ${geometry.id}:`, e);
            return null;
          }
        })
        // Nettoyage des éventuels échecs de conversion (nulls)
        .filter((f) => f !== null)
    );
  }
}
