import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  input,
  output,
} from '@angular/core';
import OSM from 'ol/source/OSM';
import TileLayer from 'ol/layer/Tile';
import XYZ from 'ol/source/XYZ';

// Type de source de fond de carte
export type bgSource = 'osm' | 'xyz';

/**
 * Composant de configuration d'un fond de carte.
 * Ce composant est utilisé pour déclarer les couches disponibles (OSM, XYZ)
 * et expose l'instance de la couche OpenLayers correspondante via une propriété calculée.
 */
@Component({
  selector: 'app-map-background',
  template: `<ng-content></ng-content>`,
  styles: [],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
})
export class MapBackgroundComponent {
  /** Type de source (osm ou xyz) */
  readonly source = input.required<bgSource>();
  /** URL de la source (nécessaire pour xyz) */
  readonly url = input<string>('');
  /** Attributions (copyright) à afficher sur la carte */
  readonly attributions = input<string>('');
  /** Nom convivial du fond de carte (ex: 'plan', 'satellite') */
  readonly name = input.required<string>();

  /**
   * Récupère l'élément SVG projeté s'il existe via une référence locale.
   * Utilisé par le sélecteur pour afficher une icône.
   */
  protected readonly _icon = contentChild<ElementRef<SVGElement>>('icon');
  readonly icon = computed(() => {
    // On s'assure qu'il s'agit bien d'un svg par sécurité
    if (this._icon()?.nativeElement instanceof SVGElement) {
      return this._icon()?.nativeElement;
    } else {
      return undefined;
    }
  });

  /**
   * Instance de la couche OpenLayers (TileLayer) créée dynamiquement.
   * Utilise un `computed` pour réagir aux changements des inputs.
   */
  readonly layer = computed(() => {
    let layer: TileLayer | undefined = undefined;
    switch (this.source()) {
      case 'osm':
        layer = this.#getOSMLayer();
        break;
      case 'xyz':
        layer = this.#getXYZLayer();
        break;
      default:
        layer = this.#getOSMLayer();
    }

    layer.set('id', `bg-${this.name()}`);
    return layer;
  });

  /** Identifiant unique généré pour la couche */
  readonly id = computed(() => (this.name() ? `bg-${this.name()}` : ''));

  /**
   * Afficher le calque de fond de carte.
   */
  showLayer() {
    this.layer()?.setVisible(true);
  }

  /**
   * Masquer le calque de fond de carte.
   */
  hideLayer() {
    this.layer()?.setVisible(false);
  }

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

  /** Événement émis lorsque l'utilisateur sélectionne ce fond de carte */
  readonly selected = output<MapBackgroundComponent>();

  /**
   * Émet l'événement de sélection pour informer le sélecteur parent.
   */
  protected selectLayer() {
    this.selected.emit(this);
  }
}
